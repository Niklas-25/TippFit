"""Headless tests. Run with Blender or with the bpy module (needs a Vulkan or OpenGL driver):

    blender --background --factory-startup --python tests/run_tests.py
    python tests/run_tests.py [SolverTests | NodeTests | SceneTests | FieldTests | AddonTests | RenderTests ...]
"""
import glob
import math
import os
import sys
import tempfile
import types
import unittest
from pathlib import Path

import bpy
import gpu
import numpy as np
from mathutils import Matrix, Vector

sys.path.insert(0, str(Path(__file__).resolve().parents[2]))
try:
    import openvdb
except ImportError:  # the bpy module does not add Blender's bundled packages to sys.path
    root = Path(bpy.utils.resource_path('LOCAL'))
    sys.path += glob.glob(str(root / "python/lib/python*/site-packages"))
    import openvdb

NAMES = [a for a in sys.argv[1:] if a.split('.')[0].endswith('Tests')]

import pyroflux
from pyroflux import export, lights, material, mesh, nodes, presets, runtime, snapshot, tune
from pyroflux.core.params import Emitter, Force, Frame, Grid, RenderParams, Shape, SimParams
from pyroflux.core.solver import Solver

STILL = dict(vorticity=0.0, turbulence=0.0, buoyancy=0.0, weight=0.0, damping=0.0, expansion=0.0,
             smoke_fade=0.0, smoke_loss=0.0, temperature_fade=0.0)


def grid(res=32, size=(2, 2, 2)):
    return Grid.fit(Matrix.Translation((0, 0, size[2] / 2)), size, res)


def ball(z=1.0, r=0.3, **kw):
    kw = {'smoke': 1.0, 'temperature': 0.0, 'fuel': 0.0, 'noise': 0.0} | kw
    return Emitter(Shape('SPHERE', Matrix.Translation((0, 0, z)), Vector((r, r, r))), **kw)


def divergence_rms(s, sim):
    s._divergence(sim, 0.0)
    return float(np.sqrt((np.array(s.levels[0]['rhs'].read(), copy=True) ** 2).mean()))


class SolverTests(unittest.TestCase):
    def test_grid_is_multiple_of_16_and_on_floor(self):
        g = Grid.fit(Matrix.Translation((1, 2, 3)), (2, 3, 4), 100)
        self.assertTrue(all(d % 16 == 0 for d in g.dims))
        self.assertAlmostEqual(g.to_world.translation.z, 1.0, places=5)

    def test_projection_removes_divergence(self):
        """The solver has to remove a strong pressure source for open, closed and mixed walls."""
        for lo, hi in (((0, 0, 0), (0, 0, 0)), ((0, 0, 1), (0, 0, 0)), ((1, 1, 1), (1, 1, 0))):
            sim = SimParams(closed_lo=lo, closed_hi=hi, cycles=4, **STILL)
            g = grid()
            s = Solver(g)
            s.step(Frame(g, sim, emitters=[ball(pressure=20.0)]))
            before = float(np.abs(s.read_faces()).max())
            self.assertGreater(before, 0.5)
            s.step(Frame(g, sim))  # no source any more: the field has to be divergence free
            self.assertLess(divergence_rms(s, sim), 1e-3 * before, (lo, hi))

    def test_multigrid_converges(self):
        sim = SimParams(reuse_pressure=False, **STILL)
        g = grid(64)
        rms = []
        for cycles in (1, 3):
            s = Solver(g)
            sim.cycles = cycles
            force = [Force('POINT', Vector((0, 0, 1)), repel=30.0, radius=0.6)]
            s.step(Frame(g, sim, forces=force))
            rms.append(divergence_rms(s, sim))
        self.assertLess(rms[1], rms[0] * 0.2)

    def test_smoke_rises_and_mass_is_kept(self):
        g = grid(48, (2, 2, 4))
        sim = SimParams(**(STILL | {'buoyancy': 0.6}))
        s = Solver(g)
        s.step(Frame(g, sim, emitters=[ball(z=0.8, temperature=1000.0)]))
        z = (np.arange(g.dims[2]) + 0.5) * g.voxel
        a = s.read_scalars()[..., 0].astype(np.float64)
        for _ in range(12):
            s.step(Frame(g, sim))
        b = s.read_scalars()[..., 0].astype(np.float64)
        self.assertGreater((b.sum((1, 2)) * z).sum() / b.sum(), (a.sum((1, 2)) * z).sum() / a.sum() + 0.1)
        self.assertLess(abs(b.sum() / a.sum() - 1.0), 0.1)

    def test_rotated_domain_uses_world_up(self):
        rot = Matrix.Translation((0, 0, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
        g = Grid.fit(rot, (2, 2, 2), 32)
        s = Solver(g)
        sim = SimParams(closed_lo=(0, 0, 0), **(STILL | {'buoyancy': 1.0}))
        for _ in range(8):
            s.step(Frame(g, sim, emitters=[ball(z=1.0, temperature=1500.0)]))
        v = s.read_velocity().reshape(-1, 3).sum(0)
        world = g.to_world.to_quaternion() @ Vector(v)
        self.assertGreater(world.z, 5 * max(abs(world.x), abs(world.y)))

    def test_combustion(self):
        g = grid()
        s = Solver(g)
        s.step(Frame(g, SimParams(), emitters=[ball(smoke=0.0, temperature=300.0, fuel=1.0)]))
        self.assertEqual(s.read_scalars()[..., 3].max(), 0.0, "cold fuel must not burn")
        for _ in range(5):
            s.step(Frame(g, SimParams(radiation=0.0), emitters=[ball(smoke=0.0, temperature=1500.0, fuel=1.0)]))
        data = s.read_scalars()
        self.assertGreater(data[..., 3].max(), 0.1)
        self.assertGreater(data[..., 1].max(), 1500.0)

    def test_pure_fuel_lacks_air(self):
        """Fuel burns where it mixes with air. In the middle of the gas is less fire than at the edge."""
        g = grid(48)
        z, y, x = (np.moveaxis(np.indices(g.dims[::-1]), 0, -1) + 0.5).T * g.voxel
        r = np.sqrt((x - 1.0) ** 2 + (y - 1.0) ** 2 + (z - 1.0) ** 2).T
        found = {}
        for air in (0.0, 1.0):
            sim = SimParams(needs_air=air, blue_base=0.0, mixing=0.0, **STILL)
            s = Solver(g)
            s.step(Frame(g, sim, emitters=[ball(smoke=0.0, temperature=1500.0, fuel=2.0, r=0.5, softness=6.0)]))
            flame = s.read_scalars()[..., 3]
            found[air] = flame[r < 0.2].mean() / flame.max()
        self.assertGreater(found[0.0], 0.9)
        self.assertLess(found[1.0], 0.7)

    def test_radiation_and_mixing(self):
        g = grid()
        still = STILL | {'mixing': 0.0, 'radiation': 0.0}
        hot = [ball(smoke=0.0, temperature=2000.0, r=0.4)]
        start, results = None, {}
        for name, change in (('none', {}), ('radiation', {'radiation': 3.0}), ('mixing', {'mixing': 400.0})):
            s = Solver(g)
            s.step(Frame(g, SimParams(**still), emitters=hot))
            start = s.read_scalars()[..., 1]
            s.step(Frame(g, SimParams(**(still | change))))
            results[name] = s.read_scalars()[..., 1]
        np.testing.assert_allclose(results['none'], start, atol=2.0)
        t = start / 1000.0
        np.testing.assert_allclose(results['radiation'], 1000.0 * t / np.cbrt(1.0 + 3.0 * 3.0 / 24.0 * t ** 3), atol=3.0)
        mixed = results['mixing']
        self.assertAlmostEqual(mixed.sum() / start.sum(), 1.0, delta=0.01)
        spread = [(np.gradient(a, axis=2) ** 2).sum() for a in (start, mixed)]
        self.assertLess(spread[1], 0.8 * spread[0])

    def test_thick_flames_cool_at_the_surface(self):
        """Soot hides the inside of a fireball, so that only the surface radiates."""
        g = grid(48)
        inside, edge = [], []
        for absorption in (0.0, 20.0):
            s = Solver(g)
            s.step(Frame(g, SimParams(radiation=0.0, mixing=0.0, **STILL),
                         emitters=[ball(smoke=1.0, temperature=2000.0, fuel=0.0, r=0.5)]))
            for _ in range(4):
                s.step(Frame(g, SimParams(radiation=3.0, mixing=0.0, absorption=absorption, **STILL)))
            n = g.dims[0] // 2
            row = s.read_scalars()[int(1.0 / g.voxel), n, :, 1]
            inside.append(row[n])
            edge.append(row[n + int(0.45 / g.voxel)])
        self.assertAlmostEqual(inside[0], edge[0], delta=60.0)
        self.assertGreater(inside[1], 1800.0)
        self.assertLess(edge[1], inside[1] - 200.0)

    def test_flames_have_a_highest_temperature(self):
        """Much fuel burns longer, not hotter."""
        g = grid()
        s = Solver(g)
        for _ in range(10):
            s.step(Frame(g, SimParams(needs_air=0.0, burn_rate=20.0, heat=6000.0, radiation=0.0, **STILL),
                         emitters=[ball(smoke=0.0, temperature=1200.0, fuel=8.0)]))
        hottest = s.read_scalars()[..., 1].max()
        self.assertTrue(2000.0 < hottest < 2650.0, hottest)

    def test_every_fire_burns_fuel(self):
        """Without fuel no preset has a flame, and with fuel the reaction zone shines in all of them."""
        for name, preset in presets.PRESETS.items():
            size = preset['size']
            g = Grid.fit(Matrix.Translation((0, 0, size[2] / 2)), size, 48)
            values = {**vars(RenderParams()), **vars(SimParams()), 'use_blackbody': False, **preset['domain']}
            v = types.SimpleNamespace(**values)
            sim = SimParams(**{k: x for k, x in preset['domain'].items() if hasattr(SimParams, k)})
            em = {k: x for k, x in preset['emitter'].items() if k != 'shape' and not k.startswith('burst')}
            em['velocity'] = Vector(em.get('velocity', (0, 0, 0)))
            shape = Shape(preset['emitter']['shape'], Matrix.Translation((0, 0, preset['emitter_height'])),
                          Vector(preset['emitter_size']))
            fire = {}
            for fuel in {0.0, em['fuel']}:
                s = Solver(g)
                for i in range(8):
                    s.step(Frame(g, sim, emitters=[Emitter(shape, **{**em, 'fuel': fuel})] if i < 6 else []))
                _smoke, temperature, left, flame = np.moveaxis(s.read_scalars(), -1, 0)
                fire[fuel] = flame.max(), lights.burning(temperature, left, flame, v).max() * v.fuel_glow
            self.assertEqual(fire[0.0], (0.0, 0.0), name)
            if name != 'SMOKE':
                self.assertGreater(v.needs_air, 0.0, name)
                if name != 'TORCH':  # burns blue
                    self.assertGreater(fire[em['fuel']][0], 0.01, name)
                self.assertGreater(fire[em['fuel']][1], 0.0, name)

    def test_fuel_drives_explosions(self):
        """Burnt fuel becomes gas: a ball of fuel grows to 1 + blast * fuel times its size, without any pressure."""
        g = grid(48, (4, 4, 4))
        sizes = []
        for fuel in (0.0, 1.0, 2.0, 4.0):
            sim = SimParams(blast=5.0, needs_air=0.0, burn_rate=20.0, mixing=0.0, radiation=0.0, extinction=0.0,
                            fuel_fade=0.0, substeps=2, cycles=3, burn_smoke=0.0, **STILL)
            s = Solver(g)
            s.step(Frame(g, SimParams(burn_rate=0.0, mixing=0.0, **STILL),
                         emitters=[ball(2.0, 0.4, temperature=2000.0, fuel=fuel)]))
            for _ in range(10 if fuel else 0):
                s.step(Frame(g, sim))
            data = s.read_scalars()
            sizes.append(float((data[..., 0] > 0.5).sum()))
            self.assertLess(data[..., 2].max(), 0.1, "all of the fuel is burnt")
        for fuel, size in zip((1.0, 2.0, 4.0), sizes[1:]):
            self.assertAlmostEqual(size / sizes[0] / (1.0 + 5.0 * fuel), 1.0, delta=0.3)

    def test_hot_core_ignites_the_fuel(self):
        g = grid(48)
        s = Solver(g)
        sim = SimParams(blast=4.0, needs_air=0.2, burn_rate=14.0, mixing=20.0, substeps=2, **STILL)
        s.step(Frame(g, SimParams(burn_rate=0.0, mixing=0.0, **STILL),
                     emitters=[ball(1.0, 0.4, temperature=2000.0, fuel=3.0, core=0.5)]))
        data = s.read_scalars()
        fuel, hot = data[..., 2] > 1.0, data[..., 1] > 900.0
        self.assertGreater(fuel.sum(), 4 * hot.sum(), "most of the fuel is cold")
        self.assertGreater(hot.sum(), 0)
        for _ in range(14):
            s.step(Frame(g, sim))
        self.assertLess(s.read_scalars()[..., 2].max(), 1.0, "the flames reach it")

    def test_candle_is_blue_at_the_wick(self):
        """Fresh fuel burns blue, soot glows above it and hides the blue light."""
        preset = presets.PRESETS['CANDLE']
        g = Grid.fit(Matrix.Translation((0, 0, preset['size'][2] / 2)), preset['size'], 64)
        values = {**vars(RenderParams()), **vars(SimParams()), 'use_blackbody': False, **preset['domain']}
        v = types.SimpleNamespace(**values)
        sim = SimParams(**{k: x for k, x in preset['domain'].items() if hasattr(SimParams, k)})
        em = {k: x for k, x in preset['emitter'].items() if k != 'shape'}
        shape = Shape('SPHERE', Matrix.Translation((0, 0, preset['emitter_height'])), Vector(preset['emitter_size']))
        s = Solver(g)
        for _ in range(16):
            s.step(Frame(g, sim, emitters=[Emitter(shape, **em)]))
        _smoke, temperature, fuel, flame = np.moveaxis(s.read_scalars(), -1, 0)
        light = lights.emission(flame.ravel(), temperature.ravel(), lights.burning(temperature, fuel, flame, v).ravel(), v)
        light = light.reshape(*flame.shape, 3).sum((1, 2))  # by height
        height = (np.arange(g.dims[2]) + 0.5) * g.voxel
        blue, yellow = light[:, 2] > 1.5 * light[:, 0], light[:, 0] > 2.0 * light[:, 2]
        top = 1000.0 * height[light.sum(1) > 0.05 * light.sum(1).max()].max()
        self.assertTrue(blue[np.abs(height - 0.0075).argmin()], light[:12])
        self.assertTrue(yellow[np.abs(height - 0.02).argmin()], light[:24])
        self.assertTrue(20.0 < top < 60.0, f"{top} mm")

    def test_collider_blocks_smoke(self):
        g = grid(32, (2, 2, 3))
        wall = Shape('BOX', Matrix.Translation((0, 0, 1.6)), Vector((3, 3, 0.2)))
        sim = SimParams(buoyancy=1.0)
        s = Solver(g)
        for _ in range(50):
            s.step(Frame(g, sim, emitters=[ball(z=0.6, temperature=1500.0)], colliders=[wall]))
        d = s.read_scalars()[..., 0]
        z = (np.arange(g.dims[2]) + 0.5) * g.voxel
        self.assertGreater(d[z < 1.4].sum(), 10.0)
        self.assertEqual(d[z > 1.8].sum(), 0.0)

    def test_fast_smoke_stays_behind_walls(self):
        """A back-trace is several voxels long and must not reach through a wall."""
        g = grid(48)
        middle = Vector((0, 0, g.dims[2] * g.voxel / 2))
        walls = [Shape('BOX', Matrix.Translation(middle + Vector([s * 0.5 if i == a else 0 for i in range(3)])),
                       Vector([0.03 if i == a else 0.55 for i in range(3)])) for a in range(3) for s in (-1, 1)]
        for mode in ('FAST', 'SHARP'):
            sim = SimParams(advection=mode, vel_advection=mode, buoyancy=0.0)
            storm = [Force('NOISE', middle, push=300.0, radius=10.0, noise_scale=0.6, mask=0.0)]
            s = Solver(g)
            for i in range(12):
                s.step(Frame(g, sim, emitters=[ball(z=middle.z, r=0.3)] if i < 3 else [], colliders=walls,
                             forces=storm))
            smoke = s.read_scalars()[..., 0]
            place = np.stack(np.meshgrid(*[(np.arange(n) + 0.5) * g.voxel for n in g.dims], indexing='ij'), -1)
            place += np.array(g.to_world.translation) - np.array(middle)
            outside = (np.abs(place).max(-1) > 0.53).transpose(2, 1, 0)
            self.assertGreater(np.abs(s.read_velocity()).max() / 24.0 / g.voxel, 3.0, mode)
            self.assertGreater(smoke[~outside].sum(), 10.0, mode)
            self.assertLess(smoke[outside].sum(), 1e-3 * smoke.sum(), mode)

    def test_noise_does_not_emit_behind_walls(self):
        """Noise swells an emitter. That part must not burn on the other side of a wall."""
        g = grid(48)
        wall = Shape('BOX', Matrix.Translation((0.45, 0, 1.0)), Vector((0.05, 2.0, 2.0)))
        x = (np.arange(g.dims[0]) + 0.5) * g.voxel + g.to_world.translation.x
        found = []
        for colliders in ([], [wall]):
            s = Solver(g)
            s.step(Frame(g, SimParams(mixing=0.0, **STILL), colliders=colliders,
                         emitters=[ball(r=0.35, noise=2.0, noise_scale=0.3)]))
            smoke = s.read_scalars()[..., 0]
            found.append((smoke[..., x < 0.4].sum(), smoke[..., x > 0.5].sum()))
        self.assertGreater(found[0][1], 1.0)
        self.assertEqual(found[1][1], 0.0)
        self.assertGreater(found[1][0], 0.95 * found[0][0])

    def test_narrow_rooms_stay_stable(self):
        """Walls thinner than a coarse cell, slits and sealed cavities once made the solver diverge."""
        g = grid()
        h = g.voxel
        walls = [Shape('BOX', Matrix.Translation((x * 0.25 - 0.9, 0, 0.7)), Vector((0.5 * h, 0.7, 0.6))) for x in range(8)]
        walls += [Shape('BOX', Matrix.Translation((0, 0, z)), Vector((0.7, 0.4 * h, 0.1))) for z in (0.3, 0.6, 0.9)]
        walls += [Shape('BOX', Matrix.Translation((0.4, 0.3, 0.4)), Vector((0.3, 0.2, 0.2)), hollow=True)]
        s = Solver(g)
        for _ in range(30):
            s.step(Frame(g, SimParams(cycles=6), emitters=[ball(z=0.6, fuel=1.0, temperature=1500.0)], colliders=walls))
        speed = np.abs(s.read_velocity()).max()
        self.assertTrue(np.isfinite(speed) and speed < 8.0, speed)
        self.assertTrue(np.isfinite(s.read_scalars()).all())

    def test_small_emitters_ignite(self):
        """The soft edge must not cool an emitter of few voxels, a candle for example."""
        g = grid()
        for r in (0.4, 1.0, 2.0):
            s = Solver(g)
            for _ in range(3):
                s.step(Frame(g, SimParams(), emitters=[ball(r=r * g.voxel, temperature=1500.0, fuel=1.0)]))
            data = s.read_scalars()
            self.assertGreater(data[..., 1].max(), 1300.0, r)
            self.assertGreater(data[..., 3].max(), 0.05, r)

    def test_wind_dies_down(self):
        """Air flowing in through open sides is at rest, so a wind must not cross the domain for ever."""
        for mode in ('LINEAR', 'SHARP'):
            g = grid()
            s = Solver(g)
            sim = SimParams(vel_advection=mode, **STILL)
            blow = Force('LINE', Vector((0, 0, 1)), axis=Vector((1, 0, 0)), push=20.0)
            for _ in range(10):
                s.step(Frame(g, sim, forces=[blow]))
            start = s.read_velocity()[..., 0].mean()
            self.assertGreater(start, 0.5)
            for _ in range(60):
                s.step(Frame(g, sim))
            self.assertLess(abs(s.read_velocity()[..., 0].mean()), 0.2 * start, mode)

    def test_moving_collider_pushes_air(self):
        g = grid()
        box = Shape('BOX', Matrix.Translation((0, 0, 1)), Vector((0.3, 0.3, 0.3)),
                    motion=Matrix.Translation((-0.1, 0, 0)))
        s = Solver(g)
        s.step(Frame(g, SimParams(**STILL), colliders=[box]))
        v = s.read_velocity()
        self.assertAlmostEqual(float(v[16, 16, 16, 0]), 2.4, delta=0.05)  # 0.1 m at 24 fps
        self.assertGreater(float(v[16, 16, 22, 0]), 0.1)

    def test_moving_obstacles_do_not_heat(self):
        """Hot gas in cells that an obstacle has just covered must not make the gas next to it hotter."""
        g = grid(48)
        s = Solver(g)
        sim = SimParams(burn_rate=0.0, mixing=0.0, **STILL)
        s.step(Frame(g, sim, emitters=[ball(1.0, 0.6, temperature=2000.0, smoke=1.0)]))
        for f in range(12):
            z = 0.3 + 0.1 * f
            car = Shape('BOX', Matrix.Translation((0, 0, z)), Vector((0.3, 0.3, 0.15)),
                        motion=Matrix.Translation((0, 0, -0.1)))
            s.step(Frame(g, sim, colliders=[car]))
        data = s.read_scalars()
        self.assertGreater(data[..., 1].max(), 500.0)
        self.assertLessEqual(data[..., 1].max(), 2010.0)
        self.assertLessEqual(data[..., 0].max(), 1.01)

    def test_forces(self):
        g = grid()
        expected = {'LINE': dict(push=20.0), 'POINT': dict(repel=20.0, radius=0.7), 'TOROIDAL': dict(push=20.0, radius=0.3),
                    'NOISE': dict(push=20.0), 'WIND': dict(push=3.0)}
        for kind, kw in expected.items():
            s = Solver(g)
            for _ in range(3):
                s.step(Frame(g, SimParams(**STILL), forces=[Force(kind, Vector((0, 0, 1)), **kw)]))
            v = s.read_velocity()
            self.assertTrue(np.isfinite(v).all(), kind)
            if kind != 'POINT' and kind != 'LINE' and kind != 'WIND':
                self.assertGreater(np.abs(v).max(), 0.2, kind)
        s = Solver(g)
        for _ in range(3):
            s.step(Frame(g, SimParams(closed_lo=(0, 0, 0), **STILL), forces=[Force('LINE', push=0.0, twist=20.0)]))
        v = s.read_velocity()
        self.assertGreater(float(v[16, 16, 24, 1]), 0.5)  # counter-clockwise around +z
        self.assertLess(float(v[16, 16, 8, 1]), -0.5)

    def test_long_run_stays_finite(self):
        g = grid(32)
        sim = SimParams(vorticity=30.0, turbulence=40.0, expansion=10.0, sparks=1024, vel_advection='SHARP')
        s = Solver(g)
        for _ in range(150):
            s.step(Frame(g, sim, emitters=[ball(z=0.4, temperature=4000.0, fuel=3.0, pressure=30.0)]))
        self.assertTrue(np.isfinite(s.read_faces()).all())
        self.assertTrue(np.isfinite(s.read_scalars()).all())


class BlenderTest(unittest.TestCase):
    def setUp(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def setup_effect(self, preset='CAMPFIRE', resolution=32):
        self.assertEqual(bpy.ops.pyroflux.quick_setup(preset=preset), {'FINISHED'})
        domain = bpy.context.object
        p = domain.pyroflux.domain
        nodes.owner(domain, 'resolution').resolution = p.resolution = resolution
        p.output = self.tmp.name
        p.frame_start, p.frame_end = 5, 12
        return domain, p

    def add_camera(self, location=(0, -5, 1.2)):
        cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
        cam.location = location
        cam.rotation_euler = (math.pi / 2, 0, 0)
        bpy.context.scene.collection.objects.link(cam)
        bpy.context.scene.camera = cam
        r = bpy.context.scene.render
        r.resolution_x, r.resolution_y, r.resolution_percentage = 64, 96, 100
        return cam

    def take(self, domain, history=None, time=0.0):
        bpy.context.view_layer.update()
        return snapshot.take(bpy.context.scene, bpy.context.evaluated_depsgraph_get(), domain, time,
                             {} if history is None else history)

    def node(self, domain, kind):
        return next(n for n in domain.pyroflux.domain.node_tree.nodes if n.bl_idname == 'PyroFluxNode' + kind)


class NodeTests(BlenderTest):
    def test_nodes_replace_settings(self):
        domain, _p = self.setup_effect()
        em = self.node(domain, 'Emitter')
        em.temperature, em.fuel = 2345.0, 1.5
        self.node(domain, 'Combustion').burn_rate = 7.0
        self.node(domain, 'Simulation').resolution = 48
        frame = self.take(domain)
        self.assertEqual(len(frame.emitters), 1, "the emitter object must not act twice")
        self.assertAlmostEqual(frame.emitters[0].temperature, 2345.0)
        self.assertAlmostEqual(frame.emitters[0].fuel, 1.5)
        self.assertAlmostEqual(frame.sim.burn_rate, 7.0)
        self.assertEqual(max(frame.grid.dims), 48)
        em.mute = True
        self.assertEqual(self.take(domain).emitters, [])
        domain.pyroflux.domain.node_tree = None
        frame = self.take(domain)  # back to the values stored in the objects
        self.assertAlmostEqual(frame.emitters[0].temperature, 900.0)
        self.assertEqual(max(frame.grid.dims), 32)

    def test_node_changes_the_flame(self):
        """More fuel in the node has to give a bigger fire."""
        heat = []
        for fuel in (0.2, 1.0, 2.0):
            self.setUp()
            domain, _p = self.setup_effect()
            self.node(domain, 'Emitter').fuel = fuel
            self.node(domain, 'Simulation').resolution = 32
            frame, solver = self.take(domain), None
            solver = Solver(frame.grid)
            for _ in range(30):
                solver.step(frame)
            heat.append(solver.read_scalars()[..., 3].sum())
        self.assertGreater(heat[1], heat[0] * 2)
        self.assertGreater(heat[2], heat[1])

    def test_modulators(self):
        domain, _p = self.setup_effect()
        tree, em = domain.pyroflux.domain.node_tree, self.node(domain, 'Emitter')
        osc = tree.nodes.new('PyroFluxNodeOscillator')
        osc.center, osc.amplitude, osc.frequency = 1.0, 0.5, 1.0
        mul = tree.nodes.new('PyroFluxNodeMath')
        mul.b = 2.0
        reroute = tree.nodes.new('NodeReroute')
        tree.links.new(osc.outputs[0], nodes.find_input(mul, 'a'))
        tree.links.new(mul.outputs[0], reroute.inputs[0])
        tree.links.new(reroute.outputs[0], nodes.find_input(em, 'fuel'))
        self.assertAlmostEqual(self.take(domain, time=0.25).emitters[0].fuel, 3.0, places=4)
        self.assertAlmostEqual(self.take(domain, time=0.75).emitters[0].fuel, 1.0, places=4)
        env = tree.nodes.new('PyroFluxNodeEnvelope')
        env.peak, env.sustain, env.attack, env.decay, env.hold, env.release = 1.0, 0.5, 1.0, 1.0, 1.0, 1.0
        for time, value in ((0.0, 0.0), (0.5, 0.5), (1.5, 0.75), (2.5, 0.5), (3.5, 0.25), (5.0, 0.0)):
            self.assertAlmostEqual(env.evaluate(time), value, places=5)
        for cls in nodes._modulators:  # every modulator gives a finite number
            self.assertTrue(math.isfinite(tree.nodes.new(cls.bl_idname).evaluate(0.3)), cls.bl_label)

    def test_loop_and_wrong_links_are_harmless(self):
        domain, _p = self.setup_effect()
        tree, em = domain.pyroflux.domain.node_tree, self.node(domain, 'Emitter')
        a, b = (tree.nodes.new('PyroFluxNodeMath') for _ in range(2))
        tree.links.new(a.outputs[0], b.inputs[0])
        tree.links.new(b.outputs[0], a.inputs[0])
        tree.links.new(b.outputs[0], nodes.find_input(em, 'fuel'))
        tree.links.new(self.node(domain, 'Combustion').outputs[0], em.inputs["Shapes"])
        self.assertEqual(len(self.take(domain).emitters), 1)

    def test_keyframes_on_nodes(self):
        domain, _p = self.setup_effect()
        em = self.node(domain, 'Emitter')
        for frame, value in ((1, 0.0), (11, 2.0)):
            em.fuel = value
            em.keyframe_insert('fuel', frame=frame)
        bpy.context.scene.frame_set(11)
        self.assertAlmostEqual(self.take(domain).emitters[0].fuel, 2.0, places=4)
        bpy.context.scene.frame_set(1)
        self.assertAlmostEqual(self.take(domain).emitters[0].fuel, 0.0, places=4)

    def test_register_with_existing_tree(self):
        domain, _p = self.setup_effect()
        count = len(domain.pyroflux.domain.node_tree.links)
        name = domain.name
        for _ in range(2):
            pyroflux.unregister()
            pyroflux.register()
        self.assertEqual(len(bpy.data.objects[name].pyroflux.domain.node_tree.links), count)
        self.assertEqual(len(self.take(bpy.data.objects[name]).emitters), 1)

    def test_links_reach_the_material(self):
        """Without a running session, too."""
        domain, _p = self.setup_effect()
        mat = material.ensure_volume(domain).data.materials[0]
        tree, shading = domain.pyroflux.domain.node_tree, self.node(domain, 'Shading')
        value = tree.nodes.new('PyroFluxNodeValue')
        value.value = 7.0
        bpy.context.view_layer.update()
        tree.links.new(value.outputs[0], nodes.find_input(shading, 'density'))
        bpy.context.view_layer.update()
        self.assertAlmostEqual(mat.node_tree.nodes["PyroFlux Density"].inputs[1].default_value, 7.0)

    def test_all_node_types(self):
        domain, _p = self.setup_effect()
        tree = domain.pyroflux.domain.node_tree
        sim = self.node(domain, 'Simulation')
        for _label, classes in nodes.CATEGORIES:
            for cls in classes:
                node = tree.nodes.new(cls.bl_idname)
                self.assertTrue(node.read(0.0) or cls.bl_label == "Output", cls.bl_label)
        prim, col, force = (next(n for n in reversed(tree.nodes) if n.bl_idname == 'PyroFluxNode' + k)
                            for k in ('PrimitiveShape', 'Collider', 'Force'))
        prim.shape, prim.offset, prim.size = 'BOX', (0.0, 0.0, 1.0), (0.4, 0.4, 0.2)
        tree.links.new(prim.outputs[0], col.inputs["Shapes"])
        tree.links.new(col.outputs[0], sim.inputs["Colliders"])
        tree.links.new(force.outputs[0], sim.inputs["Forces"])
        domain.location.x += 3
        frame = self.take(domain)
        self.assertEqual((len(frame.colliders), len(frame.forces)), (1, 1))
        self.assertLess((frame.colliders[0].rigid.translation - Vector((3, 0, 1))).length, 1e-4)
        self.assertLess((frame.forces[0].location - Vector((3, 0, 0.5))).length, 1e-4)

    def test_nodes_from_existing_scene(self):
        self.setup_effect()
        bpy.ops.pyroflux.quick_setup(preset='TORCH', use_nodes=False)
        domain = bpy.context.object
        bpy.ops.pyroflux.add_force(kind='POINT')
        bpy.context.view_layer.objects.active = domain
        before = self.take(domain)
        bpy.ops.pyroflux.nodes()
        after = self.take(domain)
        self.assertIsNotNone(domain.pyroflux.domain.node_tree)
        self.assertEqual((len(before.emitters), len(before.forces)), (len(after.emitters), len(after.forces)))
        self.assertEqual(before.sim, after.sim)
        bpy.ops.pyroflux.apply_preset(preset='SMOKE')
        self.assertAlmostEqual(self.take(domain).sim.buoyancy, 0.8, places=5)


class SceneTests(BlenderTest):
    """Obstacles without any role."""

    def simulate(self, domain, frames=30):
        history, solver = {}, None
        for i in range(frames):
            frame = self.take(domain, history, i / 24)
            solver = solver or Solver(frame.grid)
            solver.step(frame)
        z = (np.arange(frame.grid.dims[2]) + 0.5) * frame.grid.voxel
        return solver, z, frame

    def smoke(self):
        domain, _p = self.setup_effect('SMOKE')
        self.node(domain, 'Simulation').resolution = 32
        self.node(domain, 'Motion').buoyancy = 1.5
        return domain

    def test_every_object_type_blocks(self):
        """A closed mesh, an open plane and a curve stop the smoke without a role."""
        for name in ('nothing', 'cube', 'plane', 'curve', 'instance'):
            self.setUp()
            domain = self.smoke()
            if name == 'cube':
                bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.2), scale=(6, 6, 0.3))
            elif name == 'plane':
                bpy.ops.mesh.primitive_plane_add(size=20, location=(0, 0, 1.2))
            elif name == 'curve':
                bpy.ops.curve.primitive_bezier_circle_add(radius=4, location=(0, 0, 1.2))
                bpy.context.object.data.dimensions = '2D'
                bpy.context.object.data.fill_mode = 'BOTH'
            elif name == 'instance':
                bpy.ops.mesh.primitive_plane_add(size=20)
                ob = bpy.context.object
                col = bpy.data.collections.new("Source")
                col.objects.link(ob)
                bpy.context.scene.collection.objects.unlink(ob)
                empty = bpy.data.objects.new("Instance", None)
                empty.instance_type, empty.instance_collection = 'COLLECTION', col
                empty.location.z = 1.2
                bpy.context.scene.collection.objects.link(empty)
            solver, z, frame = self.simulate(domain, 45)
            self.assertEqual(len(frame.colliders), int(name != 'nothing'), name)
            d = solver.read_scalars()[..., 0]
            self.assertGreater(d[z < 1.0].sum(), 5.0, name)
            if name == 'nothing':
                self.assertGreater(d[z > 1.5].max(), 0.1, "without an obstacle the smoke gets through")
            else:
                self.assertLess(d[z > 1.5].max(), 1e-3, name)

    def test_which_objects_collide(self):
        domain = self.smoke()
        bpy.ops.mesh.primitive_cube_add(size=0.5, location=(0, 0, 2.5))
        cube = bpy.context.object
        self.assertEqual(len(self.take(domain).colliders), 1)
        cube.pyroflux.role = 'IGNORE'
        self.assertEqual(len(self.take(domain).colliders), 0)
        cube.pyroflux.role = 'NONE'
        cube.hide_viewport = True
        self.assertEqual(len(self.take(domain).colliders), 0)
        cube.hide_viewport = False
        cube.location.x = 50
        self.assertEqual(len(self.take(domain).colliders), 0)
        cube.location.x = 0
        self.node(domain, 'Simulation').collide = 'ROLE'
        self.assertEqual(len(self.take(domain).colliders), 0)
        cube.pyroflux.role = 'COLLIDER'
        self.assertEqual(len(self.take(domain).colliders), 1)

    def test_room_is_hollow(self):
        """Smoke fills a closed room around the domain or the emitter, but a rock stays solid."""
        domain = self.smoke()
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 2), scale=(20, 20, 20))
        self.assertTrue(self.take(domain).colliders[0].hollow)
        bpy.context.object.scale = (0.1, 0.1, 0.12)  # 2 x 2 x 2.4 m, the operator scales the mesh itself
        bpy.context.object.location.z = 1.4
        solver, z, frame = self.simulate(domain, 110)
        self.assertTrue(frame.colliders[0].hollow)
        self.assertEqual(frame.colliders[0].around, bpy.context.object.name)
        d = solver.read_scalars()[..., 0]
        self.assertGreater(d[z < 2.4].sum(), 5.0)
        self.assertGreater(d[(z > 2.0) & (z < 2.5)].max(), 0.05, "the smoke has reached the ceiling")
        self.assertLess(d[z > 2.9].max(), 1e-3)
        bpy.context.object.location.x = 1.3
        self.assertFalse(self.take(domain).colliders[0].hollow)

    def test_wick_is_solid(self):
        """A thin object in the middle of an emitter is no room around it."""
        domain = self.smoke()
        em = next(o for o in bpy.context.scene.objects if o.pyroflux.role == 'EMITTER')
        bpy.ops.mesh.primitive_cylinder_add(radius=0.2 * em.scale.x, depth=4.0 * em.scale.z, location=em.location)
        self.assertFalse(self.take(domain).colliders[0].hollow)

    def test_mesh_field_of_heavy_and_complex_meshes(self):
        """The volume of the distance field matches the mesh, also after the simplification."""
        g = Grid.fit(Matrix.Translation((0, 0, 1)), (2, 2, 2), 48)
        for name, volume in (('sphere', 4 / 3 * math.pi * 0.5 ** 3), ('torus', 2 * math.pi ** 2 * 0.5 * 0.15 ** 2)):
            if name == 'sphere':
                bpy.ops.mesh.primitive_uv_sphere_add(segments=256, ring_count=160, radius=0.5)
            else:
                bpy.ops.mesh.primitive_torus_add(major_radius=0.5, minor_radius=0.15, minor_segments=32)
            ob = bpy.context.object.evaluated_get(bpy.context.evaluated_depsgraph_get())
            raw = mesh.read(ob)
            data, _uniform = mesh.build(raw, (1, 1, -1), g.voxel)  # a mirrored object
            self.assertTrue(data.closed)
            self.assertLessEqual(len(data.tris), mesh.MAX_TRIS)
            solver = Solver(g)
            tex, _center, half, _cell, _bytes = solver._mesh_field(Shape('MESH', mesh=data))
            sdf = np.array(tex.read(), copy=True).reshape(-1, 4)[..., 3]
            inside = float((sdf < 0).mean() * np.prod([2 * h for h in half]))
            self.assertAlmostEqual(inside / volume, 1.0, delta=0.06, msg=name)
            self.assertEqual(mesh.contains(data, Vector((0, 0, 0))), name == 'sphere')
            self.assertEqual(mesh.contains(data, Vector((0.5, 0, 0.01))), name == 'torus')

    def test_deforming_mesh_pushes_air(self):
        domain = self.smoke()
        self.node(domain, 'Emitter').mute = True
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 2.5))
        cube = bpy.context.object
        cube.shape_key_add(name="Basis")
        key = cube.shape_key_add(name="Move")
        for point in key.points:
            point.co.x += 1.0
        for frame, value in ((1, 0.0), (11, 1.0)):
            key.value = value
            key.keyframe_insert('value', frame=frame)
        history = {}
        for f in (3, 4):
            bpy.context.scene.frame_set(f)
            frame = self.take(domain, history)
        speed = np.abs(frame.colliders[0].mesh.velocity[:, 0]).max()
        self.assertGreater(speed, 1.5)
        solver = Solver(frame.grid)
        solver.step(frame)
        i = frame.grid.to_world.inverted() @ Vector((0.2, 0, 2.5))
        self.assertAlmostEqual(float(solver.read_velocity()[int(i.z), int(i.y), int(i.x), 0]), speed, delta=0.2)
        self.assertIsNone(snapshot.at_rest(frame.colliders)[0].mesh.velocity)

    def test_copies_share_one_distance_field(self):
        """A forest of copies in many sizes is read once and needs few distance fields."""
        domain, _p = self.setup_effect('SMOKE')
        self.node(domain, 'Simulation').resolution = 128
        bpy.ops.mesh.primitive_cone_add(radius1=0.15, depth=0.6, location=(0.0, 0.0, 2.0))
        first = bpy.context.object
        for i in range(40):
            ob = bpy.data.objects.new(f"Tree {i}", first.data)
            bpy.context.scene.collection.objects.link(ob)
            ob.scale = [0.75 + 0.015 * i] * 3
            ob.location = (i % 7 * 0.42 - 1.26, i // 7 * 0.42 - 1.05, 1.0)
        frame = self.take(domain)
        self.assertEqual(len(frame.colliders), 41)
        solver = Solver(frame.grid)
        solver.step(frame)
        self.assertLessEqual(len(solver.sdf_cache), 2)
        mask = np.array(solver.levels[0]['solid'].read(), copy=True)
        volume = sum(math.pi * 0.15 ** 2 * 0.6 / 3 * s.scale ** 3 for s in frame.colliders)
        self.assertAlmostEqual(mask.sum() * frame.grid.voxel ** 3 / volume, 1.0, delta=0.12)

    def test_thin_pipe_is_tight(self):
        """The wall of a closed mesh can be far thinner than its bounds."""
        domain, _p = self.setup_effect('SMOKE')
        bpy.ops.mesh.primitive_cylinder_add(radius=0.5, depth=2.0, end_fill_type='NOTHING', location=(0, 0, 1.2))
        pipe = bpy.context.object
        pipe.modifiers.new("Wall", 'SOLIDIFY').thickness = 0.01
        frame = self.take(domain)
        self.assertTrue(frame.colliders[0].mesh.closed)
        solver = Solver(frame.grid)
        solver.step(frame)
        n = frame.grid.dims
        mask = np.array(solver.levels[0]['solid'].read(), copy=True).reshape(n[2], n[1], n[0])
        row = mask[int(1.2 / frame.grid.voxel), n[1] // 2]
        self.assertTrue(row[:n[0] // 2].any() and row[n[0] // 2:].any())
        layer = mask[int(1.2 / frame.grid.voxel)] < 0.5  # flood fill from the middle must not get out
        inside = np.zeros_like(layer)
        inside[n[1] // 2, n[0] // 2] = True
        for _ in range(n[0] * 2):
            grown = inside.copy()
            grown[1:] |= inside[:-1]
            grown[:-1] |= inside[1:]
            grown[:, 1:] |= inside[:, :-1]
            grown[:, :-1] |= inside[:, 1:]
            inside = grown & layer
        self.assertFalse(inside[0].any() or inside[:, 0].any())

    def test_burning_object(self):
        """An object that is emitter and obstacle burns outside, its inside stays empty."""
        domain = self.smoke()
        bpy.ops.mesh.primitive_cube_add(size=1, location=(0, 0, 1.5))
        cube = bpy.context.object
        cube.pyroflux.role = 'EMITTER'
        cube.pyroflux.emitter.solid = True
        self.node(domain, 'Emitter').mute = True
        frame = self.take(domain)
        self.assertEqual((len(frame.emitters), len(frame.colliders)), (1, 1))
        solver = Solver(frame.grid)
        solver.step(frame)
        d = solver.read_scalars()[..., 0]
        i = frame.grid.to_world.inverted() @ Vector((0, 0, 1.5))
        self.assertEqual(d[int(i.z), int(i.y), int(i.x)], 0.0)
        self.assertGreater(d.sum(), 1.0)


class FieldTests(BlenderTest):
    """Own forces and Blender's force fields."""
    everywhere = True  # test the fields in clear air

    def flow(self, force, frames=1, **sim):
        """Velocity [z, y, x, 3] of a force in still air, before the projection hides it."""
        g = grid(32)
        s = Solver(g)
        s._project = lambda _sim: None
        for _ in range(frames):
            s.step(Frame(g, SimParams(**(STILL | sim)), forces=force, emitters=[]))
        axis = (np.arange(32) + 0.5) * g.voxel
        z, y, x = np.meshgrid(axis, axis - 1, axis - 1, indexing='ij')
        return s.read_velocity(), x, y, z

    def test_strength_is_an_acceleration(self):
        v, *_ = self.flow([Force('LINE', push=24.0)])
        self.assertAlmostEqual(float(v[16, 16, 16, 2]), 1.0, delta=0.02)
        v, *_ = self.flow([Force('LINE', push=24.0)], substeps=3)
        self.assertAlmostEqual(float(v[16, 16, 16, 2]), 1.0, delta=0.02)

    def test_directions(self):
        c = Vector((0, 0, 1))
        v, x, y, z = self.flow([Force('POINT', c, repel=-24.0)])
        self.assertLess((v[..., 0] * x + v[..., 1] * y + v[..., 2] * (z - 1)).max(), 1e-3, "attracts everywhere")
        v, x, y, z = self.flow([Force('LINE', c, push=0.0, twist=24.0)])
        self.assertGreater((x * v[..., 1] - y * v[..., 0]).min(), -1e-3, "turns counter-clockwise everywhere")
        self.assertLess(np.abs(v[..., 2]).max(), 1e-3)
        v, x, y, z = self.flow([Force('TOROIDAL', c, ring=0.5, push=24.0, radius=0.4)])
        r = np.hypot(x, y)
        near = np.abs(z - 1) < 0.1
        self.assertGreater(v[..., 2][near & (r < 0.45) & (r > 0.2)].mean() * -1 *
                           v[..., 2][near & (r > 0.55) & (r < 0.8)].mean(), 0.01, "rolls around the ring")
        v, *_ = self.flow([Force('WIND', c, axis=Vector((1, 0, 0)), push=3.0)], frames=48,
                         closed_lo=(1, 1, 1), closed_hi=(1, 1, 1))  # no calm air from outside
        self.assertAlmostEqual(float(v[16, 16, 16, 0]), 3.0, delta=0.05)
        v, *_ = self.flow([Force('WIND', c, push=3.0), Force('DRAG', c, push=50.0)], frames=20)
        self.assertLess(np.abs(v).max(), 0.6)

    def test_falloff_chaos_mask(self):
        c = Vector((0, 0, 1))
        v, x, y, z = self.flow([Force('POINT', c, repel=24.0, radius=0.5)])
        far = np.sqrt(x ** 2 + y ** 2 + (z - 1) ** 2) > 0.6
        self.assertEqual(np.abs(v[far]).max(), 0.0)
        self.assertGreater(np.abs(v).max(), 0.3)
        v, *_ = self.flow([Force('LINE', push=24.0, chaos=1.0, noise_scale=0.3)])
        self.assertGreater(v[..., 2].std(), 0.1)
        v, *_ = self.flow([Force('LINE', push=24.0, mask=1.0)])
        self.assertEqual(np.abs(v).max(), 0.0, "no smoke, no force")

    def test_rotated_domain(self):
        g = Grid.fit(Matrix.Translation((0, 0, 1)) @ Matrix.Rotation(math.pi / 2, 4, 'Y'), (2, 2, 2), 32)
        s = Solver(g)
        s._project = lambda _sim: None
        s.step(Frame(g, SimParams(**STILL), forces=[Force('LINE', push=24.0)]))
        v = g.to_world.to_quaternion() @ Vector(s.read_velocity()[16, 16, 16])
        self.assertLess((v - Vector((0, 0, 1))).length, 0.03)

    def field(self, kind, **values):
        self.setUp()
        domain, _p = self.setup_effect('SMOKE')
        ob = bpy.data.objects.new("Field", None)
        bpy.context.scene.collection.objects.link(ob)
        ob.location = (0, 0, 1)
        bpy.context.view_layer.objects.active = ob
        ob.select_set(True)
        if ob.field is None or ob.field.type == 'NONE':
            bpy.ops.object.forcefield_toggle()
        ob.field.type = kind
        for name, value in values.items():
            setattr(ob.field, name, value)
        forces = self.take(domain).forces
        if self.everywhere:
            for force in forces:
                force.mask = 0.0
        return domain, ob, forces

    def test_blender_fields(self):
        c = (16, 16)
        _d, _o, forces = self.field('WIND', strength=24.0)
        v, *_ = self.flow(forces)
        self.assertAlmostEqual(float(v[16, 16, 16, 2]), 1.0, delta=0.05)
        self.assertEqual(forces[0].mask, 0.0 if self.everywhere else 1.0)
        _d, _o, forces = self.field('FORCE', strength=-24.0)
        v, x, y, z = self.flow(forces)
        self.assertLess(v[(16, *c)][0] * x[(16, *c)], 1e-3)
        self.assertLess((v[..., 0] * x).max(), 1e-3)
        _d, _o, forces = self.field('VORTEX', strength=24.0)
        v, x, y, z = self.flow(forces)
        self.assertGreater((x * v[..., 1] - y * v[..., 0]).mean(), 0.3)
        _d, _o, forces = self.field('TURBULENCE', strength=24.0, size=0.5)
        v, *_ = self.flow(forces)
        self.assertGreater(v.std(), 0.05)
        _d, _o, forces = self.field('DRAG', linear_drag=20.0)
        v, *_ = self.flow([Force('LINE', push=24.0)] + forces, frames=10)
        self.assertLess(float(v[16, 16, 16, 2]), 2.5)
        _d, _o, forces = self.field('HARMONIC', strength=24.0)
        v, x, y, z = self.flow(forces)
        self.assertLess((v[..., 0] * x).max(), 1e-3)

    def push_smoke(self, forces, frames=24):
        """A ball of smoke at (0.4, 0, 1) under the influence of forces: centre, velocity, solver, density."""
        g = grid(32)
        s = Solver(g)
        start = Emitter(Shape('SPHERE', Matrix.Translation((0.4, 0, 1)), Vector((0.25,) * 3)), smoke=1.0,
                        temperature=0.0, fuel=0.0, noise=0.0)
        s.step(Frame(g, SimParams(**STILL), emitters=[start]))
        for _ in range(frames):
            s.step(Frame(g, SimParams(closed_lo=(0, 0, 0), **STILL), forces=forces))
        d = s.read_scalars()[..., 0].astype(np.float64)
        axis = (np.arange(32) + 0.5) * g.voxel
        center = [(d.sum((0, 1)) * (axis - 1)).sum(), (d.sum((0, 2)) * (axis - 1)).sum(), (d.sum((1, 2)) * axis).sum()]
        return Vector(center) / d.sum(), s.read_velocity(), d

    def test_fields_move_the_smoke(self):
        """With the pressure solver: every field has to have a visible effect in the right direction."""
        self.everywhere = False
        rest, *_ = self.push_smoke([])
        self.assertLess((rest - Vector((0.4, 0, 1))).length, 0.03)
        for kind, values, check in (
                ('WIND', dict(strength=3.0), lambda c: c.z - 1.0),
                ('FORCE', dict(strength=-3.0), lambda c: 0.4 - c.x),
                ('FORCE', dict(strength=3.0), lambda c: c.x - 0.4),
                ('HARMONIC', dict(strength=6.0, harmonic_damping=0.0), lambda c: 0.4 - c.x),
                ('CHARGE', dict(strength=3.0), lambda c: c.x - 0.4),
                ('VORTEX', dict(strength=3.0), lambda c: c.y)):
            _d, _o, forces = self.field(kind, **values)
            center, *_ = self.push_smoke(forces, 16)
            self.assertGreater(check(center), 0.08, (kind, values, center))
        for force in (Force('POINT', Vector((0, 0, 1)), repel=-3.0, mask=1.0),
                      Force('TOROIDAL', Vector((0, 0, 1)), ring=0.4, push=6.0, mask=1.0),
                      Force('WIND', axis=Vector((0, 1, 0)), push=1.0)):
            center, *_ = self.push_smoke([force], 16)
            # The torus rolls the smoke around the ring, so its centre moves less.
            self.assertGreater((center - rest).length, 0.04 if force.kind == 'TOROIDAL' else 0.08, (force.kind, center))

    def test_speed_limit(self):
        for frames in (24, 96):
            v, *_ = self.flow([Force('LINE', push=10.0, speed_limit=2.0)], frames=frames)
            self.assertAlmostEqual(float(v[16, 16, 16, 2]), 2.0, delta=0.15)

    def test_blender_field_falloff_and_scale(self):
        """(1 + d - min) ^ -power up to the maximum distance, as in Blender."""
        domain, ob, forces = self.field('WIND', strength=24.0, falloff_power=2.0, use_max_distance=True,
                                        distance_max=0.8, use_min_distance=True, distance_min=0.2)
        v, x, y, z = self.flow(forces)
        d = np.sqrt(x ** 2 + y ** 2 + (z - 1) ** 2)
        want = np.where(d > 0.8, 0.0, (1 + np.maximum(d - 0.2, 0)) ** -2.0)
        smooth = np.abs(d - 0.8) > 0.1
        self.assertLess(np.abs(v[..., 2] - want)[smooth].max(), 0.05)
        self.node(domain, 'Simulation').field_strength = 0.0
        self.assertEqual(self.take(domain).forces, [])
        self.node(domain, 'Simulation').field_strength = 0.5
        self.assertAlmostEqual(self.take(domain).forces[0].push, 12.0)
        ob.pyroflux.role = 'IGNORE'
        self.assertEqual(self.take(domain).forces, [])


class LightTests(BlenderTest):
    """The fire as a light source, see lights.py."""

    def fire(self, frames=12):
        domain, _p = self.setup_effect('CAMPFIRE')
        self.node(domain, 'Simulation').resolution = 48
        self.node(domain, 'Sparks').sparks = 0
        self.node(domain, 'Shading').light_from = 'LAMPS'
        bpy.ops.pyroflux.start()
        self.run_live(frames)
        return domain

    def run_live(self, frames):
        for _ in range(frames):
            runtime.session.next_time = runtime.session.export_due = 0.0
            runtime._tick()
            self.assertEqual(runtime.last_error, "")
            runtime.session.simulate()
        runtime._tick()

    def wall(self, samples):
        """Mean colour of a wall that only the fire lights. The fire itself is out of the picture."""
        scene = bpy.context.scene
        scene.render.engine = 'CYCLES'
        scene.cycles.samples, scene.cycles.use_denoising = samples, False
        scene.cycles.sample_clamp_indirect = 0.0
        scene.render.resolution_x = scene.render.resolution_y = 24
        scene.render.resolution_percentage = 100
        settings = scene.render.image_settings
        settings.file_format, settings.color_depth = 'OPEN_EXR', '32'
        path = os.path.join(self.tmp.name, "wall.exr")
        bpy.ops.render.render()
        bpy.data.images['Render Result'].save_render(path)
        img = bpy.data.images.load(path, check_existing=False)
        px = np.array(img.pixels[:]).reshape(-1, 4)[:, :3]
        bpy.data.images.remove(img)
        return px.mean(0)

    def test_blackbody_matches_blender(self):
        lamp = bpy.data.lights.new("Test", 'POINT')
        lamp.use_temperature = True
        for kelvin in (850, 1000, 1300, 1700, 2500, 4000, 9000):
            lamp.temperature = kelvin
            np.testing.assert_allclose(lights.blackbody(np.array([float(kelvin)]))[0],
                                       np.maximum(lamp.temperature_color[:], 0.0), atol=2e-3)

    def test_light_that_leaves_the_smoke(self):
        """Uniform balls of smoke have an exact solution."""
        z, y, x = np.mgrid[:40, :40, :40] - 19.5
        ball_ = x * x + y * y + z * z < 15.0 ** 2
        data = ball_.astype(np.float32)
        for depth in (0.2, 1.0, 4.0):  # along the radius
            free, _thick, _step = lights.escaping(data * (depth / 15.0))
            exact = 0.75 / depth * (1 - 0.5 / depth ** 2 + (1 / depth + 0.5 / depth ** 2) * math.exp(-2 * depth))
            self.assertAlmostEqual(free[ball_].mean() / exact, 1.0, delta=0.03)

    def test_lamps_stay_on_their_side_of_a_wall(self):
        """A lamp in one room must not carry the light of the flames in the next one."""
        settings = snapshot.settings(self.setup_effect('CAMPFIRE')[0])
        settings.density = settings.flame_opacity = settings.fuel_glow = 0.0
        for half, length in ((2, 40), (4, 40), (4, 160)):  # long fires are grouped in larger cells
            data = np.zeros((40, length, 60, 5), dtype=np.float32)
            data[..., 1] = 1500.0
            data[..., 30:32, 4] = 1.0
            data[10:30, 5:-5, 22:30, 3] = 1.0  # a big fire
            data[20 - half:20 + half, 20 - half:length - 20 + half, 32:36, 3] = 1.0  # a small one behind the wall
            shares = []
            for count in (100, 8, 16):  # 100: plenty for both sides
                centres = None
                for _ in range(3):
                    centres, _radii, light = lights.group(data, settings, count, centres)
                shares.append(light[centres[:, 0] > 31.0].sum() / light.sum())
            self.assertGreater(shares[0], 0.01)
            np.testing.assert_allclose(shares[1:], shares[0], rtol=0.05, err_msg=f"{half} {length}")

    def test_same_light_as_the_volume(self):
        """The lamps replace the light of the glowing volume. A path tracer without lamps is the reference."""
        for blackbody, density in ((False, 0.0), (True, 0.0), (False, 150.0)):  # 150: only an eighth gets out
            self.setUp()
            domain = self.fire()
            color = self.node(domain, 'FireColor')
            color.use_blackbody, color.blackbody_scale = blackbody, 1.5
            self.node(domain, 'Shading').density = density
            self.run_live(1)
            runtime.stop()
            # Sheets of flame are brighter from one side than from another, the lamps have the average.
            for angle in range(0, 360, 90):
                turn = Matrix.Rotation(math.radians(angle), 4, 'Z')
                bpy.ops.mesh.primitive_plane_add(size=2.0)
                bpy.context.object.matrix_world = turn @ Matrix.Translation((0, 1.6, 1.0)) @ Matrix.Rotation(math.pi / 2, 4, 'X')
            for ob in bpy.data.objects:
                if ob.type == 'LIGHT' and not ob.get(lights.TAG):
                    ob.hide_render = True
            bpy.context.scene.world = None
            camera = self.add_camera((0, 1.0, 3.5))
            shading = self.node(domain, 'Shading')
            sums = []
            for shading.light_from, samples in (('LAMPS', 60), ('FLAME', 300)):
                sums.append(0.0)
                for angle in range(0, 360, 90):
                    camera.matrix_world = Matrix.Rotation(math.radians(angle), 4, 'Z') @ Matrix.Translation((0, 1.0, 3.5)) \
                        @ Matrix.Rotation(math.radians(20), 4, 'X')
                    sums[-1] += self.wall(samples)
            lamps, volume = sums
            self.assertGreater(volume[0], 1e-3)
            np.testing.assert_allclose(lamps[:2], volume[:2], rtol=0.12, err_msg=f"{blackbody} {density}")

    def test_live_lamps_follow_the_settings(self):
        domain = self.fire()
        props, shading = domain.pyroflux.domain, self.node(domain, 'Shading')
        found = lights.objects(domain)
        self.assertEqual(len(found), shading.fire_lamps)
        self.assertGreater(sum(ob.data.energy for ob in found), 0.0)
        self.assertEqual(len(snapshot.lights(bpy.context.scene, bpy.context.evaluated_depsgraph_get())), 1,
                         "the preview must not light the smoke twice")
        gate = props.volume.data.materials[0].node_tree.nodes["PyroFlux Lamps"].inputs[1]
        self.assertEqual(gate.default_value, -1.0)
        before = found[0].data.exposure
        shading.flame_intensity *= 4.0
        self.assertAlmostEqual(found[0].data.exposure, before + 2.0, places=4)
        shading.light_from = 'FLAME'
        self.assertTrue(all(ob.hide_render for ob in found))
        self.assertEqual(gate.default_value, 0.0)
        shading.light_from, shading.fire_lamps = 'LAMPS', 5
        runtime.session.paused = True
        self.run_live(2)
        self.assertEqual(sum(ob.data.energy > 0.0 for ob in lights.objects(domain)), 5, "also while paused")

    def test_lamps_do_not_jump(self):
        """A steady flame keeps its groups, otherwise the shadows would flicker."""
        domain = self.fire(20)
        paths = []
        for _ in range(6):
            self.run_live(1)
            paths.append([ob.location.copy() for ob in lights.objects(domain) if ob.data.energy > 0.0])
        steps = [min((a - b).length for b in old) for old, new in zip(paths, paths[1:]) for a in new]
        speed = np.linalg.norm(runtime.session.solver.read_velocity(), axis=-1).max() / 24.0  # of the flames, per frame
        self.assertLess(np.median(steps), 0.4 * speed)

    def test_bake(self):
        """Baked lamps are plain keyframes. Older bakes and new colours get theirs from the volumes."""
        domain, _p = self.setup_effect('CAMPFIRE')
        self.node(domain, 'Simulation').resolution = 32
        self.node(domain, 'Shading').light_from = 'LAMPS'
        # Lamps make up for the smoke around them, so without it the power does not depend on their place.
        self.node(domain, 'Shading').density = self.node(domain, 'Shading').flame_opacity = 0.0
        props, scene = domain.pyroflux.domain, bpy.context.scene
        props.output, props.frame_start, props.frame_end = self.tmp.name, 3, 12
        self.assertEqual(bpy.ops.pyroflux.bake(kind='VDB'), {'FINISHED'})

        def power(frame):
            scene.frame_set(frame)
            return [(ob.data.energy, *ob.data.color, *ob.location) for ob in lights.objects(domain)]

        baked = {f: np.array(power(f)) for f in (3, 7, 12)}
        self.assertGreater(baked[12][:, 0].sum(), 0.0)
        self.assertGreater(np.abs(baked[12] - baked[7]).max(), 1e-3)
        self.assertFalse(lights.outdated(domain))
        self.assertEqual(bpy.ops.pyroflux.bake_light(), {'FINISHED'})
        for f, expected in baked.items():
            total, before = ((p[:, :1] * p[:, 1:4]).sum(0) for p in (np.array(power(f)), expected))
            np.testing.assert_allclose(total, before, rtol=0.03)
        self.node(domain, 'FireColor').flame_mid = (0.0, 0.0, 1.0)
        self.assertTrue(lights.outdated(domain))
        bpy.ops.pyroflux.bake_light()
        self.assertGreater(np.array(power(12))[:, 3].mean(), 0.5, "blue light")
        # A live simulation takes the lamps over and returns them.
        action = props.lamp_action
        bpy.ops.pyroflux.start()
        self.run_live(3)
        self.assertIsNone(lights.objects(domain)[0].animation_data.action)
        bpy.ops.pyroflux.stop()
        self.assertEqual(lights.objects(domain)[0].data.animation_data.action, action)

    def test_smoke_has_no_lamps(self):
        domain, _p = self.setup_effect('SMOKE')
        self.node(domain, 'Simulation').resolution = 32
        bpy.ops.pyroflux.start()
        self.run_live(4)
        self.assertIsNone(domain.pyroflux.domain.lamps)

    def test_material_of_an_older_version(self):
        domain = self.fire(3)
        mat = domain.pyroflux.domain.volume.data.materials[0]
        nodes_ = mat.node_tree.nodes
        for name in ("Rays", "Lamps", "Visible Light"):
            nodes_.remove(nodes_["PyroFlux " + name])
        mat.node_tree.links.new(nodes_["PyroFlux Intensity"].outputs[0], nodes_["PyroFlux Volume"].inputs['Emission Strength'])
        mat["pyroflux"] = True
        material.ensure_volume(domain)
        self.assertEqual(nodes_["PyroFlux Lamps"].inputs[1].default_value, -1.0)

    def test_material_without_fuel(self):
        """Files of version 0.3 get the blue light and the opacity of the flame."""
        domain = self.fire(3)
        mat = domain.pyroflux.domain.volume.data.materials[0]
        added = material._add_fuel
        material._add_fuel = lambda _tree: None
        try:
            mat.node_tree.nodes.clear()
            material._build(mat)
        finally:
            material._add_fuel = added
        mat["pyroflux"] = 2
        path = os.path.join(self.tmp.name, "old.blend")
        bpy.ops.wm.save_as_mainfile(filepath=path)
        bpy.ops.wm.open_mainfile(filepath=path)
        domain = next(ob for ob in bpy.data.objects if ob.pyroflux.role == 'DOMAIN')
        mat = domain.pyroflux.domain.volume.data.materials[0]
        self.assertEqual(mat["pyroflux"], material.VERSION)
        nodes_, v = mat.node_tree.nodes, snapshot.settings(domain)
        volume = nodes_["PyroFlux Volume"]
        self.assertEqual(volume.inputs['Emission Color'].links[0].from_node.name, "PyroFlux Light")
        self.assertEqual(volume.inputs['Density'].links[0].from_node.name, "PyroFlux Extinction")
        self.assertAlmostEqual(nodes_["PyroFlux Flame Opacity"].inputs[1].default_value, v.flame_opacity, places=3)
        self.assertAlmostEqual(nodes_["PyroFlux Fuel Glow"].inputs[1].default_value, v.fuel_glow, places=5)

    def test_flame_or_lamps(self):
        """Cycles traces the flame itself. A Light Path node in the material would slow every ray down."""
        domain, _p = self.setup_effect('CAMPFIRE')
        shading, scene = self.node(domain, 'Shading'), bpy.context.scene
        bpy.ops.pyroflux.start()
        self.run_live(6)
        tree = domain.pyroflux.domain.volume.data.materials[0].node_tree

        def paths():
            return sum(n.type == 'LIGHT_PATH' for n in tree.nodes)

        self.assertFalse(snapshot.settings(domain).use_lamps)
        self.assertEqual((paths(), len(lights.objects(domain))), (0, 0))
        shading.light_from = 'LAMPS'
        self.run_live(2)
        self.assertEqual(paths(), 1)
        self.assertGreater(sum(not ob.hide_render for ob in lights.objects(domain)), 0)
        shading.light_from = 'AUTO'
        self.run_live(2)
        self.assertEqual(paths(), 0)
        self.assertTrue(all(ob.hide_render for ob in lights.objects(domain)))
        shading.light_strength = 2.0
        self.assertTrue(snapshot.settings(domain).use_lamps)
        shading.light_strength = 1.0
        scene.render.engine = 'BLENDER_EEVEE'
        self.assertTrue(snapshot.settings(domain).use_lamps)
        scene.render.engine = 'CYCLES'
        domain.scale *= 0.1
        bpy.context.view_layer.update()
        self.assertTrue(snapshot.settings(domain).use_lamps, "too small for rays")

    def test_cycles_devices(self):
        """No graphics card here, so nothing may break and the panel has to say it."""
        scene = bpy.context.scene
        tune.renderer_settings(scene)
        self.assertEqual((scene.cycles.samples, scene.cycles.volume_bounces), (256, 1))
        scene.cycles.samples = 777
        tune.renderer_settings(scene)
        self.assertEqual(scene.cycles.samples, 777, "chosen by the user")
        scene.cycles.samples = 4096
        texts = tune.slow_settings(scene)
        self.assertTrue(any("4096" in t for t in texts))
        if not tune.cycles_devices()[0]:
            self.assertTrue(any("graphics card" in t for t in texts))

    def test_cycles_setup(self):
        scene = bpy.context.scene
        scene.render.engine, scene.cycles.volume_bounces = 'BLENDER_EEVEE', 0
        self.setup_effect('CAMPFIRE')
        self.assertEqual((scene.render.engine, scene.cycles.volume_bounces), ('CYCLES', 1))


class RenderTests(BlenderTest):
    """The running simulation in the render engines."""

    def render(self, engine):
        scene = bpy.context.scene
        scene.render.engine = engine
        if engine == 'CYCLES':
            scene.cycles.samples, scene.cycles.use_denoising = 8, False
        path = os.path.join(self.tmp.name, "out.png")
        self.assertEqual(bpy.ops.pyroflux.render(), {'FINISHED'})
        bpy.data.images['Render Result'].save_render(path)
        img = bpy.data.images.load(path, check_existing=False)
        px = np.array(img.pixels[:]).reshape(96, 64, 4)
        bpy.data.images.remove(img)
        return px[..., :3]

    def running(self):
        domain, _p = self.setup_effect('CAMPFIRE')
        self.node(domain, 'Simulation').resolution = 32
        self.add_camera((0, -6, 1.2))
        bpy.ops.pyroflux.start()
        for _ in range(12):
            runtime.session.next_time = 0.0
            runtime._tick()
            self.assertEqual(runtime.last_error, "")
            runtime.session.simulate()
        runtime._tick()
        return domain

    def check_engine(self, engine):
        domain = self.running()
        shading, color = self.node(domain, 'Shading'), self.node(domain, 'FireColor')
        shading.flame_intensity *= 0.3  # the view transform turns a bright core white
        fire = self.render(engine)
        self.assertEqual(runtime.last_error, "")
        self.assertGreater(fire.max(), 0.3)
        self.assertGreater(fire[..., 0].sum(), 1.5 * fire[..., 2].sum(), "an orange flame")
        color.flame_low = color.flame_mid = color.flame_high = (0.02, 0.1, 1.0)
        blue = self.render(engine)
        self.assertGreater(blue[..., 2].sum(), 1.5 * blue[..., 0].sum(), "the node colours the render")
        shading.flame_intensity = shading.density = 0.0
        self.assertLess(self.render(engine).max(), 0.05)

    def test_cycles(self):
        self.check_engine('CYCLES')

    def test_eevee(self):
        self.check_engine('BLENDER_EEVEE')

    def test_workbench(self):
        domain = self.running()
        with_volume = self.render('BLENDER_WORKBENCH')
        volume = domain.pyroflux.domain.volume
        self.assertLess(volume.data.display.density, 1e-3, "hidden again for the Solid view")
        volume.hide_render = True
        self.assertGreater(np.abs(with_volume - self.render('BLENDER_WORKBENCH')).max(), 0.05)

    def test_volume_follows_the_simulation(self):
        domain = self.running()
        vol = domain.pyroflux.domain.volume.data
        first = vol.filepath
        self.assertTrue(os.path.exists(first))
        session = runtime.session
        session.next_time = session.export_due = 0.0
        runtime._tick()
        session.simulate()
        runtime._tick()
        self.assertNotEqual(vol.filepath, first)
        self.assertLessEqual(len(session.files), 2)
        grid_ = openvdb.read(vol.filepath, 'flame')
        self.assertGreater(grid_.activeVoxelCount(), 50)
        full = session.solver.read_scalars()[..., 3]
        sparks = session.solver.read_sparks()
        self.assertGreater(len(sparks), 0)
        self.assertAlmostEqual(grid_.evalMinMax()[1], float(full.max()), delta=0.05)
        streaks = domain.pyroflux.domain.spark_object
        self.assertEqual(len(streaks.data.edges), len(sparks))
        shown = streaks.evaluated_get(bpy.context.evaluated_depsgraph_get())
        self.assertEqual(len(shown.data.polygons), 5 * len(sparks))
        bpy.ops.pyroflux.stop()
        self.assertTrue(os.path.exists(vol.filepath), "the last state stays visible")

    def test_bake_returns_after_live_session(self):
        domain, p = self.setup_effect()
        self.node(domain, 'Simulation').resolution = 32
        bpy.ops.pyroflux.bake(kind='VDB')
        vol = p.volume.data
        baked = vol.filepath
        self.assertTrue(vol.is_sequence)
        bpy.ops.pyroflux.start()
        runtime._tick()
        runtime.session.simulate()
        runtime._tick()
        self.assertFalse(vol.is_sequence)
        bpy.ops.pyroflux.stop()
        self.assertEqual((vol.filepath, vol.is_sequence), (baked, True))

    def test_user_changes_in_the_material_survive(self):
        domain = self.running()
        mat = domain.pyroflux.domain.volume.data.materials[0]
        extra = mat.node_tree.nodes.new('ShaderNodeValue')
        extra.name = "Mine"
        mat.node_tree.nodes.remove(mat.node_tree.nodes["PyroFlux Density"])
        self.node(domain, 'Shading').density = 3.0
        runtime._tick()
        self.assertEqual(runtime.last_error, "")
        self.assertIn("Mine", mat.node_tree.nodes)


class AddonTests(BlenderTest):
    def test_register_twice(self):
        for _ in range(2):
            pyroflux.unregister()
            self.assertFalse(hasattr(bpy.types.Object, "pyroflux"))
            pyroflux.register()

    def test_bake_vdb(self):
        domain, p = self.setup_effect()
        p.vdb_velocity = True
        bpy.context.scene.frame_set(3)
        self.assertEqual(bpy.ops.pyroflux.bake(kind='VDB'), {'FINISHED'})
        self.assertEqual(bpy.context.scene.frame_current, 3)
        files = sorted(os.listdir(self.tmp.name))
        self.assertEqual(len(files), 8)
        vol = p.volume.data
        bpy.context.scene.frame_set(7)
        vol = p.volume.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        self.assertTrue(vol.grids.load(), vol.grids.error_message)
        self.assertTrue(vol.grids.frame_filepath.endswith("0007.vdb"), vol.grids.frame_filepath)
        self.assertEqual({v.name for v in vol.grids}, {'density', 'temperature', 'flame', 'burning', 'velocity'})

    def test_flames_continue_into_obstacles(self):
        """No steps on the surface of thick obstacles, and nothing passes through thin walls."""
        solid, fire = np.zeros((2, 8, 12, 24), dtype=np.float32)
        solid[:, :, 6:12] = 1.0  # thick
        solid[:, :, 16] = 1.0  # a single layer
        solid[:, :, 20:22] = 1.0  # two layers
        fire[:, :, :6] = 1.0
        fire[:, :, 12:16] = 3.0
        fire[:, :, 17:20] = 5.0
        export.fill_obstacles([fire], solid)
        row = fire[4, 6]
        np.testing.assert_array_equal(row, [1] * 8 + [0] * 2 + [3] * 6 + [0] + [5] * 4 + [0] * 3)
        self.assertEqual(np.ptp(fire, axis=(0, 1)).max(), 0.0)

    def test_vdb_position_matches_scene(self):
        """The centre of the baked heat has to sit at the emitter, also in a moved and rotated domain."""
        domain, p = self.setup_effect('SMOKE', 48)
        em = next(o for o in bpy.context.scene.objects if o.pyroflux.role == 'EMITTER')
        domain.location = (3, -2, 5)
        domain.rotation_euler = (0.3, 0.5, 0.7)
        em.location = (3.2, -2.1, 5.3)
        self.node(domain, 'Emitter').noise = 0.0
        bpy.context.scene.frame_start = 1
        p.frame_start = p.frame_end = 1
        bpy.ops.pyroflux.bake(kind='VDB')
        g = openvdb.read(os.path.join(self.tmp.name, os.listdir(self.tmp.name)[0]), 'density')
        total, center = 0.0, Vector()
        for it in g.citerOnValues():
            lo, hi = it.min, it.max
            for i in range(lo[0], hi[0] + 1):
                for j in range(lo[1], hi[1] + 1):
                    for k in range(lo[2], hi[2] + 1):
                        center += Vector(g.transform.indexToWorld((i, j, k))) * it.value
                        total += it.value
        self.assertLess((center / total - em.location).length, 0.06)

    def test_bake_images(self):
        domain, p = self.setup_effect()
        p.output = self.tmp.name
        bpy.context.scene.camera = None
        with self.assertRaises(RuntimeError):
            bpy.ops.pyroflux.bake(kind='SEQUENCE')
        self.add_camera()
        p.frame_step = 3
        bpy.ops.pyroflux.bake(kind='SEQUENCE')
        files = sorted(f for f in os.listdir(self.tmp.name) if f.endswith('.png'))
        self.assertEqual([f[-8:-4] for f in files], ['0005', '0008', '0011'])
        img = bpy.data.images.load(os.path.join(self.tmp.name, files[-1]))
        px = np.array(img.pixels[:]).reshape(96, 64, 4)
        self.assertGreater(px[..., 3].max(), 0.5)
        self.assertEqual(px[-5:, :5, 3].max(), 0.0)
        rows = px[..., 3].sum(1)
        self.assertGreater(rows[:48].sum(), rows[48:].sum(), "the fire has to be in the lower half")
        p.image_format = 'OPEN_EXR'
        p.flipbook_columns, p.flipbook_rows, p.flipbook_size = 2, 2, 128
        bpy.ops.pyroflux.bake(kind='FLIPBOOK')
        img = bpy.data.images.load(glob.glob(self.tmp.name + "/*flipbook*.exr")[0])
        self.assertEqual(tuple(img.size), (128, 192))

    def test_unsaved_relative_path_is_refused(self):
        _domain, p = self.setup_effect()
        p.output = "//pyroflux/"
        with self.assertRaisesRegex(RuntimeError, "Save the .blend"):
            bpy.ops.pyroflux.bake(kind='VDB')

    def test_mesh_roles_and_animation(self):
        _domain, p = self.setup_effect()
        bpy.ops.mesh.primitive_monkey_add(size=0.4, location=(0, 0, 0.5))
        monkey = bpy.context.object
        self.assertEqual(bpy.ops.pyroflux.set_role(role='EMITTER'), {'FINISHED'})
        em = monkey.pyroflux.emitter
        em.inherit = 1.0
        em.fuel = 0.0
        em.keyframe_insert('fuel', frame=1)
        em.fuel = 2.0
        em.keyframe_insert('fuel', frame=11)
        monkey.keyframe_insert('location', frame=1)
        monkey.location.x = 0.5
        monkey.keyframe_insert('location', frame=11)
        scene, values, matrices = bpy.context.scene, [], {}
        for f in (1, 2, 11):
            scene.frame_set(f)
            fr = snapshot.take(scene, bpy.context.evaluated_depsgraph_get(), _domain, 0.0, matrices)
            shape = next(e for e in fr.emitters if e.shape.kind == 'MESH')
            values.append((shape.fuel, shape.shape.motion.translation.x))
        self.assertEqual(values[0], (0.0, 0.0))
        self.assertAlmostEqual(values[2][0], 2.0, places=4)
        self.assertLess(values[1][1], 0.0)

    def test_bursts(self):
        _domain, _p = self.setup_effect('EXPLOSION')
        em = next(o for o in bpy.context.scene.objects if o.pyroflux.role == 'EMITTER').pyroflux.emitter
        self.assertEqual(em.pressure, 0.0, "the fuel does all of the work")

        def active(*times):
            history, result = {}, []
            for t in times:
                result.append(snapshot.emitter_active(em, t, 1, history, history))
            return result

        self.assertEqual(active(0.0, 0.5), [True, False])
        em.burst_pause, em.start = 0.35, 1.0
        self.assertEqual(active(0.0, 0.9, 1.5), [False, False, True])

    def test_keyframed_emission(self):
        """`Emit` starts and ends the fire, also of emitters that belong to a node. Bursts wait for it."""
        for preset, uses_nodes, expected in (('CAMPFIRE', True, (5, 6, 7, 8)), ('CAMPFIRE', False, (5, 6, 7, 8)),
                                             ('EXPLOSION', True, (5, 6, 7))):  # a burst of 0.12 s
            self.setUp()
            domain, _p = self.setup_effect(preset)
            holder = self.node(domain, 'Emitter')
            if not uses_nodes:
                domain.pyroflux.domain.node_tree = None
                holder = next(o for o in bpy.context.scene.objects if o.pyroflux.role == 'EMITTER')
            for frame, value in ((1, False), (5, True), (9, False)):
                if uses_nodes:
                    holder.emit = value
                    holder.keyframe_insert('emit', frame=frame)
                else:
                    holder.pyroflux.emitter.emit = value
                    holder.keyframe_insert('pyroflux.emitter.emit', frame=frame)
            burning, history = [], {}
            for frame in range(1, 13):
                bpy.context.scene.frame_set(frame)
                if self.take(domain, history, (frame - 1) / 24).emitters:
                    burning.append(frame)
            self.assertEqual(tuple(burning), expected, f"{preset} {uses_nodes}")

    def test_start_frame(self):
        """Nothing before the start frame, in bakes, images, lamps and on the timeline."""
        domain, p = self.setup_effect()
        self.node(domain, 'Shading').light_from = 'LAMPS'
        p.start_frame, p.frame_start, p.frame_end = 4, 1, 9
        scene = bpy.context.scene
        self.assertEqual(bpy.ops.pyroflux.bake(kind='VDB'), {'FINISHED'})
        self.assertEqual((p.baked_start, p.baked_frames), (4, 6))
        self.assertEqual(len(glob.glob(os.path.join(self.tmp.name, "*.vdb"))), 6)
        total = {}
        for frame in (1, 3, 9, 10):
            scene.frame_set(frame)
            total[frame] = sum(ob.data.energy for ob in lights.objects(domain))
        self.assertEqual((total[1], total[3], total[10]), (0.0, 0.0, 0.0))
        self.assertGreater(total[9], 0.0)
        self.add_camera()
        p.image_format = 'OPEN_EXR'
        self.assertEqual(bpy.ops.pyroflux.bake(kind='SEQUENCE'), {'FINISHED'})
        light = []
        for frame in (3, 9):
            img = bpy.data.images.load(glob.glob(os.path.join(self.tmp.name, f"*{frame:04d}.exr"))[0])
            light.append(np.array(img.pixels[:]).reshape(-1, 4)[:, :3].sum())
        self.assertEqual(light[0], 0.0)
        self.assertGreater(light[1], 1.0)
        p.playback = 'TIMELINE'
        bpy.ops.pyroflux.start()
        steps = []
        for frame in (1, 2, 3, 4, 5, 6, 2, 3, 5):
            scene.frame_set(frame)
            runtime._tick()
            runtime.session.simulate()
            runtime._tick()
            self.assertEqual(runtime.last_error, "")
            solver = runtime.session.solver
            steps.append(solver.frame if solver is not None else 0)
            self.assertEqual(bool(p.volume.data.filepath), frame >= 4, frame)
        self.assertEqual(steps, [0, 0, 0, 1, 2, 3, 0, 0, 2])

    def test_timeline_session(self):
        domain, p = self.setup_effect()
        p.playback = 'TIMELINE'
        bpy.ops.pyroflux.start()
        scene = bpy.context.scene
        for f in range(2, 6):
            scene.frame_set(f)
        self.assertEqual(runtime.last_error, "")
        self.assertEqual(len(runtime.session.pending), 5)
        runtime.session.simulate()
        self.assertEqual(runtime.session.solver.frame, 5)
        scene.frame_set(1)
        runtime.session.simulate()
        self.assertEqual(runtime.session.solver.frame, 1)
        bpy.data.objects.remove(domain)
        scene.frame_set(2)
        self.assertIsNone(runtime.session)

    def test_live_tick(self):
        self.setup_effect()
        bpy.ops.pyroflux.start()
        self.assertIsNotNone(runtime._tick(), runtime.last_error)
        self.assertEqual(len(runtime.session.pending), 1)
        runtime.session.next_time = 0.0
        runtime._tick()
        self.assertEqual(len(runtime.session.pending), 1, "must wait for the viewport")
        bpy.ops.pyroflux.stop()
        self.assertIsNone(runtime._tick())

    def test_static_obstacles_are_reused(self):
        domain, _p = self.setup_effect()
        bpy.ops.mesh.primitive_cube_add(size=0.3, location=(0, 0, 1.5))
        cube = bpy.context.object
        bpy.ops.pyroflux.start()
        session, scene, dg = runtime.session, bpy.context.scene, bpy.context.evaluated_depsgraph_get
        for _ in range(3):
            session.request(scene, dg(), domain)
        self.assertIs(session.pending[2].colliders[0].mesh, session.pending[1].colliders[0].mesh)
        cube.location.x = 0.2
        bpy.context.view_layer.update()
        session.request(scene, dg(), domain)
        self.assertAlmostEqual(session.pending[3].colliders[0].motion.translation.x, -0.2, places=5)
        session.request(scene, dg(), domain)
        self.assertEqual(session.pending[4].colliders[0].motion.translation.x, 0.0)
        self.assertAlmostEqual(session.pending[4].colliders[0].rigid.translation.x, 0.2, places=5)

    def test_gpu_memory(self):
        """The memory of the card comes from the driver, because some cards are sold with 8 and 16 GiB."""
        run = tune.subprocess.run
        answer = types.SimpleNamespace(stdout="NVIDIA GeForce RTX 5060 Ti, 16311\n")
        fake = types.SimpleNamespace(platform=types.SimpleNamespace(
            renderer_get=lambda: "NVIDIA GeForce RTX 5060 Ti/PCIe/SSE2", vendor_get=lambda: "NVIDIA Corporation"))
        real = tune.gpu
        try:
            tune.gpu = fake
            tune.subprocess.run = lambda *_a, **_k: answer
            _name, size, measured = tune.gpu_memory()
            self.assertTrue(measured)
            self.assertAlmostEqual(size / tune.GIB, 15.9, delta=0.1)

            def missing(*_a, **_k):
                raise FileNotFoundError
            tune.subprocess.run = missing
            self.assertEqual(tune.gpu_memory()[1:], (8 * tune.GIB, False))
        finally:
            tune.gpu, tune.subprocess.run = real, run

    def test_tune(self):
        domain, _p = self.setup_effect()
        sim = self.node(domain, 'Simulation')
        domain.pyroflux.domain.target_fps = 5
        self.assertEqual(bpy.ops.pyroflux.tune(), {'FINISHED'})
        self.assertTrue(48 <= sim.resolution <= tune.MAX_RESOLUTION and sim.resolution % 16 == 0)
        self.assertGreater(tune.gpu_memory()[1], 0)

    def test_benchmark(self):
        self.setup_effect()
        self.assertEqual(bpy.ops.pyroflux.benchmark(steps=5), {'FINISHED'})


if __name__ == "__main__":
    gpu.init()
    pyroflux.register()
    result = unittest.main(argv=["pyroflux", *NAMES], exit=False, verbosity=2).result
    pyroflux.unregister()
    sys.stdout.flush()
    os._exit(not result.wasSuccessful())
