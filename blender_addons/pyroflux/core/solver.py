"""Combustion and smoke solver running entirely in compute shaders."""
import math

import gpu
import numpy as np
from mathutils import Matrix, Vector

from .kernel import kernel, make_texture
from .params import EMISSION, FORCES, SHAPES, Frame, Grid

# A back-trace must stay inside the one-tile margin of the active-tile mask (8 voxels).
MAX_CFL = 7.0
SPARK_WIDTH = 256
KILO = 1000.0  # temperature textures hold 1000 K units


def estimate_bytes(cells, sharp_velocity=False, colliders=False):
    """VRAM of a simulation: velocity 2x8, scalars 3x8, curl 8, pressure + rhs 8 (+1/7), light 1."""
    per_cell = 16 + 24 + 8 + 8 * 8 / 7 + 1
    per_cell += 8 if sharp_velocity else 0
    per_cell += 8 + 2 * 8 / 7 if colliders else 0
    return int(cells * per_cell)


class Solver:
    def __init__(self, grid: Grid):
        self.grid = grid
        n = grid.dims
        self.dims = n
        faces = tuple(d + 1 for d in n)
        self.faces = faces
        self.vel = make_texture(faces, 'RGBA16F', True)
        self.vel_b = make_texture(faces, 'RGBA16F', True)
        self.vel_c = None
        self.scalar = make_texture(n, 'RGBA16F', True)
        self.scalar_b = make_texture(n, 'RGBA16F', True)
        self.scalar_c = None
        self.curl = make_texture(n, 'RGBA16F')
        tiles = tuple(d // 8 for d in n)
        self.tiles_raw = make_texture(tiles, 'R16F')
        self.tiles = make_texture(tiles, 'R16F')
        self.dummy = make_texture((1, 1, 1), 'R16F', True)
        self.solid_vel = None
        self.has_solid = 0
        self.levels = []
        level = n
        while True:
            self.levels.append({'dims': level, 'p': make_texture(level, 'R32F'),
                                'rhs': make_texture(level, 'R32F'), 'solid': None})
            if min(level) <= 2 or any(d % 2 for d in level):
                break
            level = tuple(d // 2 for d in level)
        self.spark_pos = self.spark_vel = None
        self.sdf_cache = {}
        self.time = 0.0
        self.frame = 0

    # ---------------------------------------------------------------- helpers

    def _box(self, center, reach, size):
        """Voxel range [lo, hi) of a box, clipped to `size`. None when it is empty."""
        lo = [max(0, math.floor(c - r)) for c, r in zip(center, reach)]
        hi = [min(n, math.ceil(c + r) + 1) for c, r, n in zip(center, reach, size)]
        if any(a >= b for a, b in zip(lo, hi)):
            return None
        return lo, [b - a for a, b in zip(lo, hi)]

    def _sdf_texture(self, shape):
        if shape.kind != 'MESH' or shape.sdf is None:
            return self.dummy
        tex = self.sdf_cache.get(shape.sdf_key)
        if tex is None:
            if len(self.sdf_cache) > 32:
                self.sdf_cache.clear()
            data = np.ascontiguousarray(shape.sdf, dtype=np.float32)
            size = data.shape[::-1]
            # R16F keeps linear filtering available on every backend.
            tex = gpu.types.GPUTexture(size, format='R16F',
                                       data=gpu.types.Buffer('FLOAT', data.size, data.ravel()))
            tex.filter_mode(True)
            tex.extend_mode('EXTEND')
            self.sdf_cache[shape.sdf_key] = tex
        return tex

    def _shape_args(self, shape, frame_dt, margin=0.0):
        g = self.grid
        h = g.voxel
        to_voxel = g.to_world.inverted()
        local = Matrix.Scale(1.0 / h, 4) @ shape.rigid.inverted() @ g.to_world
        ext = Vector(shape.ext) / h
        axes = (to_voxel @ shape.rigid).to_3x3()  # columns: shape axes, voxels per metre
        reach = [sum(abs(axes[r][c]) * shape.ext[c] for c in range(3)) + 1.5 + margin * max(ext)
                 for r in range(3)]
        box = self._box(to_voxel @ shape.rigid.translation, reach, self.dims)
        if box is None:
            return None
        return box[1], {
            'dims': self.dims, 'origin': box[0], 'shape': SHAPES[shape.kind], 'to_local': local,
            'ext': ext, 'sdf_tx': self._sdf_texture(shape), 'sdf_scale': 1.0 / h,
            'motion': to_voxel @ shape.motion @ g.to_world, 'motion_scale': h / frame_dt,
        }

    # ---------------------------------------------------------------- passes

    def _update_solids(self, colliders, frame_dt):
        self.has_solid = int(bool(colliders))
        if not colliders:
            return
        if self.solid_vel is None:
            self.solid_vel = make_texture(self.dims, 'RGBA16F')
            for lv in self.levels:
                lv['solid'] = make_texture(lv['dims'], 'R16F')
        self.solid_vel.clear(format='FLOAT', value=(0.0, 0.0, 0.0, 0.0))
        for shape in colliders:
            job = self._shape_args(shape, frame_dt)
            if job:
                kernel('solid')(job[0], solid_img=self.solid_vel, **job[1])
        src, ratio = self.solid_vel, 1
        for lv in self.levels:
            kernel('solid_mask')(lv['dims'], out_img=lv['solid'], src_tx=src, dims=lv['dims'], ratio=ratio)
            src, ratio = lv['solid'], 2

    def _bc(self, sim, level=0):
        lv = self.levels[level]
        return {'dims': lv['dims'], 'closed_lo': sim.closed_lo, 'closed_hi': sim.closed_hi,
                'has_solid': self.has_solid, 'solid_tx': lv['solid'] if self.has_solid else self.dummy}

    def _advect(self, sim, k):
        vel, n = self.vel, self.dims
        args = {'vel_tx': vel, 'dims': n}
        if sim.advection == 'SHARP':
            if self.scalar_c is None:
                self.scalar_c = make_texture(n, 'RGBA16F', True)
            kernel('advect_scalar')(n, out_img=self.scalar_c, src_tx=self.scalar, tile_tx=self.tiles, k=k, **args)
            kernel('correct_scalar')(n, out_img=self.scalar_b, src_tx=self.scalar, fwd_tx=self.scalar_c,
                                     tile_tx=self.tiles, k=k, **args)
        else:
            kernel('advect_scalar')(n, out_img=self.scalar_b, src_tx=self.scalar, tile_tx=self.tiles, k=k, **args)
        self.scalar, self.scalar_b = self.scalar_b, self.scalar
        if sim.vel_advection == 'SHARP':
            if self.vel_c is None:
                self.vel_c = make_texture(self.faces, 'RGBA16F', True)
            kernel('advect_vel')(self.faces, out_img=self.vel_c, src_tx=vel, k=k, **args)
            kernel('correct_vel')(self.faces, out_img=self.vel_b, src_tx=vel, fwd_tx=self.vel_c, k=k, **args)
        else:
            kernel('advect_vel')(self.faces, out_img=self.vel_b, src_tx=vel, k=k, **args)
        self.vel, self.vel_b = self.vel_b, self.vel

    def _emit(self, emitters, dt, frame_dt):
        rot = self.grid.to_world.to_quaternion().inverted()
        for em in emitters:
            job = self._shape_args(em.shape, frame_dt, em.noise)
            if job is None:
                continue
            kernel('emit')(
                job[0], scalar_img=self.scalar, vel_img=self.vel, **job[1],
                amount=(em.smoke, em.temperature / KILO, em.fuel), dt=dt, mode=EMISSION[em.mode], limit=em.limit,
                velocity=rot @ em.velocity,
                inherit=em.inherit, use_velocity=int(em.use_velocity or em.inherit > 0.0),
                pressure=em.pressure, softness=em.softness, noise_amount=em.noise,
                noise_freq=self.grid.voxel / max(em.noise_scale, 1e-3), time=self.time)

    def _forces(self, sim, forces, dt, up):
        n, h = self.dims, self.grid.voxel
        if sim.vorticity > 0.0:
            kernel('curl')(n, out_img=self.curl, vel_tx=self.vel, dims=n)
        kernel('forces')(
            self.faces, vel_img=self.vel, scalar_tx=self.scalar, curl_tx=self.curl, dims=n, up=up, dt=dt,
            buoyancy=sim.buoyancy * sim.gravity, weight=sim.weight * sim.gravity,
            shredding=sim.shredding, shred_temp=sim.shred_temp / KILO, vorticity=sim.vorticity,
            turbulence=sim.turbulence, turb_freq=h / max(sim.turbulence_scale, 1e-3),
            turb_speed=sim.turbulence_speed, damping=sim.damping, max_speed=MAX_CFL * h / dt,
            time=self.time)
        to_voxel = self.grid.to_world.inverted()
        rot = self.grid.to_world.to_quaternion().inverted()
        for f in forces:
            center = to_voxel @ f.location
            radius = f.radius / h
            box = ([0, 0, 0], self.faces)
            if radius > 0.0 and f.kind != 'LINE':
                box = self._box(center, [radius + (f.ring / h if f.kind == 'TOROIDAL' else 0.0)] * 3, self.faces)
            if box is None:
                continue
            kernel('force_object')(
                box[1], vel_img=self.vel, dims=n, origin=box[0], type=FORCES[f.kind], center=center,
                axis=(rot @ f.axis).normalized(), push=f.push, twist=f.twist, repel=f.repel,
                ring=f.ring / h, radius=radius, falloff=f.falloff, noise_freq=h / max(f.noise_scale, 1e-3),
                noise_speed=f.noise_speed, seed=float(f.seed % 997), dt=dt, time=self.time)

    def _smooth(self, sim, level, iterations):
        lv = self.levels[level]
        half = ((lv['dims'][0] + 1) // 2, *lv['dims'][1:])
        bc = self._bc(sim, level)
        run = kernel('smooth')
        for _ in range(iterations):
            for color in (0, 1):
                run(half, p_img=lv['p'], rhs_tx=lv['rhs'], color=color, **bc)

    def _solve_pressure(self, sim):
        last = len(self.levels) - 1
        enclosed = all(sim.closed_lo) and all(sim.closed_hi)
        if enclosed or not sim.reuse_pressure:  # enclosed: only defined up to a constant, avoid drift
            self.levels[0]['p'].clear(format='FLOAT', value=(0.0,))
        for _ in range(sim.cycles):
            for i in range(last):
                self._smooth(sim, i, sim.smooth_iterations)
                lv, co = self.levels[i], self.levels[i + 1]
                kernel('restrict')(co['dims'], out_img=co['rhs'], p_tx=lv['p'], rhs_tx=lv['rhs'],
                                   **self._bc(sim, i))
                co['p'].clear(format='FLOAT', value=(0.0,))
            self._smooth(sim, last, 12)
            for i in reversed(range(last)):
                lv = self.levels[i]
                kernel('prolong')(lv['dims'], p_img=lv['p'], coarse_tx=self.levels[i + 1]['p'], dims=lv['dims'])
                self._smooth(sim, i, sim.smooth_iterations)

    def _divergence(self, sim, expansion):
        kernel('divergence')(self.dims, out_img=self.levels[0]['rhs'], vel_tx=self.vel, scalar_tx=self.scalar,
                             solid_vel_tx=self.solid_vel if self.has_solid else self.dummy,
                             h=self.grid.voxel, expansion=expansion, **self._bc(sim))

    def _project(self, sim):
        self._divergence(sim, sim.expansion)
        self._solve_pressure(sim)
        kernel('project')(self.faces, vel_img=self.vel, p_tx=self.levels[0]['p'],
                          solid_vel_tx=self.solid_vel if self.has_solid else self.dummy, **self._bc(sim))

    def update_tiles(self):
        n = self.dims
        t = tuple(d // 8 for d in n)
        kernel('tiles')(t, out_img=self.tiles_raw, scalar_tx=self.scalar, dims=n)
        kernel('tiles_dilate')(t, out_img=self.tiles, src_tx=self.tiles_raw, dims=n)

    def _sparks(self, sim, dt, up):
        rows = max(1, math.ceil(sim.sparks / SPARK_WIDTH))
        if self.spark_pos is None or self.spark_pos.height != rows:
            self.spark_pos = make_texture((SPARK_WIDTH, rows), 'RGBA32F')
            self.spark_vel = make_texture((SPARK_WIDTH, rows), 'RGBA32F')
        kernel('sparks')((SPARK_WIDTH, rows), pos_img=self.spark_pos, spark_vel_img=self.spark_vel,
                         scalar_tx=self.scalar, vel_tx=self.vel, dims=self.dims, up=up, dt=dt,
                         h=self.grid.voxel, frame=self.frame, birth=min(1.0, sim.spark_rate * dt),
                         life=sim.spark_life, speed=sim.spark_speed, drag=sim.spark_drag,
                         gravity=sim.spark_gravity)

    # ---------------------------------------------------------------- public

    def step(self, frame: Frame):
        """Advance the simulation by one frame."""
        sim = frame.sim
        frame_dt = 1.0 / max(frame.fps, 1e-3)
        steps = max(1, sim.substeps)
        dt = frame_dt * sim.time_scale / steps
        if dt <= 0.0:
            return
        up = self.grid.to_world.to_quaternion().inverted() @ Vector((0, 0, 1))
        self._update_solids(frame.colliders, frame_dt)
        for _ in range(steps):
            self._advect(sim, dt / self.grid.voxel)
            self._emit(frame.emitters, dt, frame_dt)
            kernel('combust')(
                self.dims, scalar_img=self.scalar, solid_tx=self._bc(sim)['solid_tx'],
                has_solid=self.has_solid, dims=self.dims, dt=dt, ignition=sim.ignition / KILO,
                burn_rate=sim.burn_rate, heat=sim.heat / KILO, flame_gain=sim.flame_gain,
                burn_smoke=sim.burn_smoke, extinction=sim.extinction / KILO, soot=sim.soot,
                keep=[max(0.0, 1.0 - f) ** dt for f in (sim.smoke_fade, sim.temperature_fade,
                                                        sim.fuel_fade, sim.flame_fade)],
                loss=(sim.smoke_loss, 0.02, sim.fuel_loss, sim.flame_loss))
            self._forces(sim, frame.forces, dt, up)
            self._project(sim)
            self.update_tiles()
            if sim.sparks > 0:
                self._sparks(sim, dt, up)
            self.time += dt
        if sim.sparks <= 0:
            self.spark_pos = self.spark_vel = None
        self.frame += 1

    def finish(self):
        """Block until the GPU is done (reads back the small tile mask)."""
        return np.array(self.tiles.read(), copy=False)

    def read_scalars(self):
        """[z, y, x, (smoke, temperature [K], fuel, flame)] as float32."""
        n = self.dims
        data = np.array(self.scalar.read(), copy=True, dtype=np.float32).reshape(n[2], n[1], n[0], 4)
        data[..., 1] *= KILO
        return data

    def read_faces(self):
        f = self.faces
        return np.array(self.vel.read(), copy=False).reshape(f[2], f[1], f[0], 4)

    def read_velocity(self):
        """Cell centred velocity [z, y, x, 3] in m/s along the domain axes."""
        v = self.read_faces()
        return np.stack([
            0.5 * (v[:-1, :-1, :-1, 0] + v[:-1, :-1, 1:, 0]),
            0.5 * (v[:-1, :-1, :-1, 1] + v[:-1, 1:, :-1, 1]),
            0.5 * (v[:-1, :-1, :-1, 2] + v[1:, :-1, :-1, 2])], axis=-1)
