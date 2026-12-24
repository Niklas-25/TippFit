"""Headless tests. Run with Blender or with the bpy module (needs a Vulkan or OpenGL driver):

    blender --background --factory-startup --python tests/run_tests.py
    python tests/run_tests.py
"""
import glob
import math
import os
import sys
import tempfile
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

import pyroflux
from pyroflux import mesh_sdf, runtime, snapshot
from pyroflux.core.params import Emitter, Force, Frame, Grid, Shape, SimParams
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
            s.step(Frame(g, SimParams(), emitters=[ball(smoke=0.0, temperature=1500.0, fuel=1.0)]))
        data = s.read_scalars()
        self.assertGreater(data[..., 3].max(), 0.1)
        self.assertGreater(data[..., 1].max(), 1500.0)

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

    def test_moving_collider_pushes_air(self):
        g = grid()
        box = Shape('BOX', Matrix.Translation((0, 0, 1)), Vector((0.3, 0.3, 0.3)),
                    motion=Matrix.Translation((-0.1, 0, 0)))
        s = Solver(g)
        s.step(Frame(g, SimParams(**STILL), colliders=[box]))
        v = s.read_velocity()
        self.assertAlmostEqual(float(v[16, 16, 16, 0]), 2.4, delta=0.05)  # 0.1 m at 24 fps
        self.assertGreater(float(v[16, 16, 22, 0]), 0.1)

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


class AddonTests(unittest.TestCase):
    def setUp(self):
        bpy.ops.wm.read_factory_settings(use_empty=True)
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)

    def setup_effect(self, preset='CAMPFIRE', resolution=32):
        self.assertEqual(bpy.ops.pyroflux.quick_setup(preset=preset), {'FINISHED'})
        domain = bpy.context.object
        p = domain.pyroflux.domain
        p.resolution = resolution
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

    def test_register_twice(self):
        for _ in range(2):
            pyroflux.unregister()
            self.assertFalse(hasattr(bpy.types.Object, "pyroflux"))
            pyroflux.register()

    def test_mesh_sdf_sign_and_distance(self):
        bpy.ops.mesh.primitive_cube_add(size=2.0)
        ob = bpy.context.object
        dg = bpy.context.evaluated_depsgraph_get()
        key, sdf, center, half = mesh_sdf.mesh_sdf(ob.evaluated_get(dg), Vector((1, 1, 2)), 1)
        mid = tuple(n // 2 for n in sdf.shape)
        self.assertAlmostEqual(float(sdf[mid]), -1.0, delta=0.15)
        self.assertGreater(float(sdf[0, 0, 0]), 0.0)
        inside = (sdf < 0).mean() * np.prod([2 * h for h in half])
        self.assertAlmostEqual(inside, 16.0, delta=2.0)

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
        self.assertEqual({g.name for g in vol.grids}, {'density', 'temperature', 'flame', 'velocity'})

    def test_vdb_position_matches_scene(self):
        """The centre of the baked heat has to sit at the emitter, also in a moved and rotated domain."""
        domain, p = self.setup_effect('SMOKE', 48)
        em = next(o for o in bpy.context.scene.objects if o.pyroflux.role == 'EMITTER')
        domain.location = (3, -2, 5)
        domain.rotation_euler = (0.3, 0.5, 0.7)
        em.location = (3.2, -2.1, 5.3)
        em.pyroflux.emitter.noise = 0.0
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
        self.assertTrue(snapshot.emitter_active(em, 0.0))
        self.assertFalse(snapshot.emitter_active(em, 0.5))
        em.burst_pause, em.start = 0.35, 1.0
        self.assertFalse(snapshot.emitter_active(em, 0.9))
        self.assertTrue(snapshot.emitter_active(em, 1.5))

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
        runtime._tick()
        self.assertEqual(len(runtime.session.pending), 1, "must wait for the viewport")
        bpy.ops.pyroflux.stop()
        self.assertIsNone(runtime._tick())

    def test_benchmark(self):
        self.setup_effect()
        self.assertEqual(bpy.ops.pyroflux.benchmark(steps=5), {'FINISHED'})


if __name__ == "__main__":
    gpu.init()
    pyroflux.register()
    result = unittest.main(argv=["pyroflux"], exit=False, verbosity=2).result
    pyroflux.unregister()
    sys.stdout.flush()
    os._exit(not result.wasSuccessful())
