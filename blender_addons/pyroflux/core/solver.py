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
MAX_MIXING = 8  # diffusion steps per substep
# Triangle-voxel tests per dispatch. Keeps each one far below the 2 s limit of the Windows GPU watchdog.
MESH_BATCH = 1 << 27
MESH_WORK = 1 << 33  # total tests per mesh, larger meshes get a coarser distance field
MESH_MAX_SIDE = 128
SDF_CACHE = 512 << 20  # bytes of distance fields kept for the next frames
FLUSH_CELLS = 48_000_000  # voxel steps queued before waiting for the GPU
KILO = 1000.0  # temperature textures hold 1000 K units


def estimate_bytes(cells, sharp_velocity=False, colliders=False):
    """VRAM of a simulation: velocity 2x8, scalars 3x8, curl 8, pressure + rhs 8 (+1/7), light 1."""
    per_cell = 16 + 24 + 8 + 8 * 8 / 7 + 1
    per_cell += 8 if sharp_velocity else 0
    per_cell += 8 + 2 + 8 / 7 if colliders else 0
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
        self.tiles_size = tiles = tuple(d // 8 for d in n)
        self.tiles_raw = make_texture(tiles, 'R16F')
        self.tiles = make_texture(tiles, 'R16F')
        self.dummy = make_texture((1, 1, 1), 'RGBA16F', True)
        self.solid_vel = None
        self.has_solid = 0
        self.solid_key = None
        self.queued = 0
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

    def _mesh_field(self, shape):
        """Distance and velocity field of a mesh: (texture, centre, half extents) in the space of the triangles, or None."""
        mesh, g = shape.mesh, self.grid
        lo, hi = np.array(mesh.lo), np.array(mesh.hi)
        size = [d * g.voxel / shape.scale for d in g.dims]
        key = [mesh.key]
        if max(hi - lo) > 1.5 * max(size):
            # Only the part inside the domain, at full resolution.
            to_object = Matrix.Scale(1.0 / shape.scale, 4) @ shape.rigid.inverted() @ g.to_world
            corners = np.array([to_object @ Vector([(i >> a & 1) * g.dims[a] for a in range(3)]) for i in range(8)])
            lo, hi = np.maximum(lo, corners.min(0)), np.minimum(hi, corners.max(0))
            if (lo > hi).any():
                return None
            key.append(tuple(np.round((*lo, *hi), 5)))
        key = tuple(key)
        if key in self.sdf_cache:
            self.sdf_cache[key] = field = self.sdf_cache.pop(key)  # most recently used last
            return field
        count = len(mesh.tris)
        cell = max(mesh.voxel, float(max(hi - lo)) / MESH_MAX_SIDE)
        dims = np.ceil((hi - lo) / cell).astype(int) + 4
        excess = float(np.prod(dims)) * count / MESH_WORK
        if excess > 1.0:
            cell *= excess ** (1 / 3)
            dims = np.ceil((hi - lo) / cell).astype(int) + 4
        dims = [int(d) for d in dims]
        rows = (count + 255) // 256
        data = np.zeros((rows * 256, 4, 4), dtype=np.float32)
        data[:count, :3, :3] = mesh.tris
        if mesh.velocity is not None:
            data[:count, 3, :3] = mesh.velocity
        tris = gpu.types.GPUTexture((1024, rows), format='RGBA32F',
                                    data=gpu.types.Buffer('FLOAT', data.size, data.ravel()))
        center, half = (lo + hi) * 0.5, np.array(dims) * cell * 0.5
        acc = make_texture(dims, 'RGBA32F')
        cells = dims[0] * dims[1] * dims[2]
        batch = max(1, MESH_BATCH // cells)
        for first in range(0, count, batch):
            n = min(batch, count - first)
            kernel('mesh_accumulate')(dims, acc_img=acc, tri_tx=tris, dims=dims, lo=center - half, cell=cell,
                                      first=first, count=n)
            self._queue(cells * n // 256)
        out = make_texture(dims, 'RGBA16F', True)
        kernel('mesh_finish')(dims, out_img=out, acc_tx=acc, tri_tx=tris, dims=dims)
        self.sdf_cache[key] = field = (out, Vector(center), Vector(half), cell, dims[0] * dims[1] * dims[2] * 8)
        used = sum(f[4] for f in self.sdf_cache.values())
        while used > SDF_CACHE and len(self.sdf_cache) > 1:
            used -= self.sdf_cache.pop(next(iter(self.sdf_cache)))[4]
        return field

    def _queue(self, cells):
        """Wait for the GPU now and then: long queues would trip the Windows GPU watchdog."""
        self.queued += cells
        if self.queued > FLUSH_CELLS:
            self.finish()

    def _shape_args(self, shape, frame_dt, margin=0.0):
        """(cells, shader arguments, size of a field cell in voxels) or None when outside of the domain."""
        g = self.grid
        h = g.voxel
        rigid, ext, texture, cell, scale = shape.rigid, Vector(shape.ext), self.dummy, h, 1.0
        if shape.kind == 'MESH':
            field = self._mesh_field(shape)
            if field is None:
                return None
            scale = shape.scale
            texture, center, ext, cell = field[0], field[1] * scale, field[2] * scale, field[3] * scale
            rigid = rigid @ Matrix.Translation(center)
        to_voxel = g.to_world.inverted()
        local = Matrix.Scale(1.0 / h, 4) @ rigid.inverted() @ g.to_world
        axes = (to_voxel @ rigid).to_3x3()  # columns: shape axes, voxels per metre
        reach = [sum(abs(axes[r][c]) * ext[c] for c in range(3)) + 1.5 + margin for r in range(3)]
        box = self._box(to_voxel @ rigid.translation, reach, self.dims)
        if box is None:
            return None
        return box[1], {
            'dims': self.dims, 'origin': box[0], 'shape': SHAPES[shape.kind], 'to_local': local,
            'ext': ext / h, 'sdf_tx': texture, 'sdf_scale': scale / h,
            'motion': to_voxel @ shape.motion @ g.to_world, 'motion_scale': h / frame_dt,
        }, cell / h

    # ---------------------------------------------------------------- passes

    def _update_solids(self, colliders, frame_dt, max_speed):
        self.has_solid = int(bool(colliders))
        if not colliders:
            self.solid_key = None
            return
        if self.solid_vel is None:
            self.solid_vel = make_texture(self.dims, 'RGBA16F')
            for i, lv in enumerate(self.levels):
                lv['solid'] = make_texture(lv['dims'], 'R16F', True) if i == 0 else \
                    make_texture(tuple(d + 1 for d in lv['dims']), 'RGBA16F')
        moving = any((s.mesh is not None and s.mesh.velocity is not None) or
                     any(abs(s.motion[r][c] - (r == c)) > 1e-6 for r in range(3) for c in range(4)) for s in colliders)
        key = [tuple(v for row in self.grid.to_world for v in row)]
        key += [(s.kind, s.hollow, s.mesh.key if s.mesh else None, s.scale, tuple(s.ext),
                 tuple(v for row in s.rigid for v in row)) for s in colliders]
        if not moving and key == self.solid_key:
            return  # nothing moved since the last frame
        self.solid_key = None if moving else key
        self.solid_vel.clear(format='FLOAT', value=(0.0, 0.0, 0.0, 0.0))
        to_voxel = self.grid.to_world.inverted()
        for shape in colliders:
            size = [2.0 * e for e in shape.ext] if shape.mesh is None else (shape.mesh.hi - shape.mesh.lo) * shape.scale
            if sorted(size)[1] < self.grid.voxel:
                continue  # a wire or crumb below the resolution, one voxel would already be a thick obstacle
            job = self._shape_args(shape, frame_dt)
            if job is None:
                continue
            size, args, cell = job
            thickness = 0.0
            if not shape.hollow:
                thickness = 2.0 * min(args['ext']) if shape.kind != 'MESH' else shape.mesh.thickness * shape.scale / self.grid.voxel
            # Walls get at least one layer of voxels without gaps: 0.87 = sqrt(3) / 2.
            shell = max(0.0, 0.87 * max(1.0, cell) - 0.5 * thickness)
            kernel('solid')(size, solid_img=self.solid_vel, hollow=int(shape.hollow), max_speed=max_speed,
                            shell=shell,
                            from_local=(to_voxel @ shape.rigid).to_3x3().normalized().to_4x4(), **args)
        kernel('solid_mask')(self.dims, out_img=self.levels[0]['solid'], src_tx=self.solid_vel, dims=self.dims)
        for i, (fine, lv) in enumerate(zip(self.levels, self.levels[1:])):
            kernel('open_faces')(tuple(d + 1 for d in lv['dims']), out_img=lv['solid'], src_tx=fine['solid'],
                                 dims=lv['dims'], from_mask=int(i == 0))

    def _bc(self, sim, level=0):
        lv = self.levels[level]
        return {'dims': lv['dims'], 'closed_lo': sim.closed_lo, 'closed_hi': sim.closed_hi,
                'has_solid': self.has_solid, 'coarse': int(level > 0),
                'solid_tx': lv['solid'] if self.has_solid else self.dummy}

    def _advect(self, sim, k):
        vel, n = self.vel, self.dims
        args = {'vel_tx': vel, 'dims': n, 'solid_tx': self._bc(sim)['solid_tx'], 'has_solid': self.has_solid}
        if sim.advection == 'SHARP':
            if self.scalar_c is None:
                self.scalar_c = make_texture(n, 'RGBA16F', True)
            kernel('advect_scalar')(n, out_img=self.scalar_c, src_tx=self.scalar, tile_tx=self.tiles, k=k, **args)
            kernel('correct_scalar')(n, out_img=self.scalar_b, src_tx=self.scalar, fwd_tx=self.scalar_c,
                                     tile_tx=self.tiles, k=k, **args)
        else:
            kernel('advect_scalar')(n, out_img=self.scalar_b, src_tx=self.scalar, tile_tx=self.tiles, k=k, **args)
        self.scalar, self.scalar_b = self.scalar_b, self.scalar
        args |= {'closed_lo': sim.closed_lo, 'closed_hi': sim.closed_hi}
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
            surface = max(em.surface / self.grid.voxel, 1.0) if em.surface > 0.0 else 0.0
            if em.shape.mesh is not None and not em.shape.mesh.closed:
                surface = max(surface, 1.0)  # an open mesh has no inside
            job = self._shape_args(em.shape, frame_dt, surface +
                                   em.noise * (2.0 * surface or max(em.shape.ext) / self.grid.voxel))
            if job is None:
                continue
            kernel('emit')(
                job[0], scalar_img=self.scalar, vel_img=self.vel, **job[1],
                surface=surface, depth=max(0.5, 0.5 * em.shape.mesh.thickness * em.shape.scale / self.grid.voxel
                                           if em.shape.mesh is not None else min(em.shape.ext) / self.grid.voxel),
                amount=(em.smoke, em.temperature / KILO, em.fuel), dt=dt, mode=EMISSION[em.mode], limit=em.limit,
                velocity=rot @ em.velocity,
                inherit=em.inherit, use_velocity=int(em.use_velocity or em.inherit > 0.0),
                pressure=em.pressure, core=em.core, softness=em.softness, noise_amount=em.noise,
                noise_freq=self.grid.voxel / max(em.noise_scale, 1e-3), time=self.time,
                has_solid=self.has_solid, solid_tx=self.levels[0]['solid'] if self.has_solid else self.dummy)

    def _mix(self, sim, dt):
        amount = sim.mixing * 1e-4 * dt / self.grid.voxel ** 2
        steps = min(MAX_MIXING, max(1, math.ceil(amount / 0.12)))  # more than 1/6 per step is unstable
        for i in range(steps):
            kernel('diffuse')(self.dims, out_img=self.scalar_b, src_tx=self.scalar, tile_tx=self.tiles,
                              solid_tx=self._bc(sim)['solid_tx'], has_solid=self.has_solid, dims=self.dims,
                              vel_tx=self.vel, amount=amount / steps, k=dt / self.grid.voxel / steps,
                              radiation=sim.radiation * dt if i == steps - 1 else 0.0,
                              absorption=sim.absorption * self.grid.voxel)
            self.scalar, self.scalar_b = self.scalar_b, self.scalar

    def _forces(self, sim, forces, dt, up):
        n, h = self.dims, self.grid.voxel
        if sim.vorticity > 0.0:
            kernel('curl')(n, out_img=self.curl, vel_tx=self.vel, dims=n)
            # vel_b is free until the next advection.
            kernel('confine')(n, out_img=self.vel_b, curl_tx=self.curl, dims=n)
        kernel('forces')(
            self.faces, vel_img=self.vel, scalar_tx=self.scalar, conf_tx=self.vel_b, dims=n, up=up, dt=dt,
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
            if radius > 0.0 and f.kind not in {'LINE', 'WIND'}:
                box = self._box(center, [radius + (f.ring / h if f.kind == 'TOROIDAL' else 0.0)] * 3, self.faces)
            if box is None:
                continue
            kernel('force_object')(
                box[1], vel_img=self.vel, scalar_tx=self.scalar, dims=n, origin=box[0],
                type=FORCES[f.kind], center=center,
                axis=(rot @ f.axis).normalized(), push=f.push, twist=f.twist, repel=f.repel,
                ring=f.ring / h, radius=radius, falloff=f.falloff, noise_freq=h / max(f.noise_scale, 1e-3),
                noise_speed=f.noise_speed, seed=float(f.seed % 997),
                chaos=f.chaos, mask=f.mask, h=h, power_law=int(f.power_law),
                min_distance=f.min_distance / h, speed_limit=f.speed_limit, dt=dt, time=self.time)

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
                kernel('prolong')(lv['dims'], p_img=lv['p'], coarse_tx=self.levels[i + 1]['p'], dims=lv['dims'],
                                  has_solid=self.has_solid,
                                  weight_tx=self.levels[i + 1]['solid'] if self.has_solid else self.dummy)
                self._smooth(sim, i, sim.smooth_iterations)

    def _divergence(self, sim, expansion, keep=1.0):
        kernel('divergence')(self.dims, out_img=self.levels[0]['rhs'], vel_tx=self.vel, scalar_tx=self.scalar,
                             solid_vel_tx=self.solid_vel if self.has_solid else self.dummy,
                             h=self.grid.voxel, expansion=expansion, keep=keep, p_img=self.levels[0]['p'],
                             **self._bc(sim))

    def _project(self, sim):
        self._divergence(sim, sim.expansion, 0.98)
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
        self._update_solids(frame.colliders, frame_dt, MAX_CFL * self.grid.voxel / dt)
        for _ in range(steps):
            self._advect(sim, dt / self.grid.voxel)
            self._mix(sim, dt)  # needs the tiles, which do not know new emission yet
            self._emit(frame.emitters, dt, frame_dt)
            kernel('combust')(
                self.dims, scalar_img=self.scalar, vel_img=self.vel, solid_tx=self._bc(sim)['solid_tx'],
                has_solid=self.has_solid, dims=self.dims, dt=dt, ignition=sim.ignition / KILO,
                burn_rate=sim.burn_rate, needs_air=sim.needs_air, blue_base=sim.blue_base,
                heat=sim.heat / KILO, flame_gain=sim.flame_gain,
                burn_smoke=sim.burn_smoke, blast=sim.blast, extinction=sim.extinction / KILO, soot=sim.soot,
                keep=[max(0.0, 1.0 - f) ** dt for f in (sim.smoke_fade, sim.temperature_fade,
                                                        sim.fuel_fade, sim.flame_fade)],
                loss=(sim.smoke_loss, 0.02, sim.fuel_loss, sim.flame_loss))
            self._forces(sim, frame.forces, dt, up)
            self._project(sim)
            self.update_tiles()
            if sim.sparks > 0:
                self._sparks(sim, dt, up)
            self.time += dt
            self._queue(self.grid.cells)
        if sim.sparks <= 0:
            self.spark_pos = self.spark_vel = None
        self.frame += 1

    def finish(self):
        """Block until the GPU is done (reads back the small tile mask)."""
        self.queued = 0
        n = self.tiles_size
        return np.array(self.tiles_raw.read(), copy=False).reshape(n[2], n[1], n[0])

    def active_box(self):
        """(origin, size) in voxels of the part that holds smoke or fire, or None when empty."""
        used = np.argwhere(self.finish() > 0.0)
        if not len(used):
            return None
        lo, hi = used.min(0)[::-1] * 8, (used.max(0)[::-1] + 1) * 8
        return tuple(int(v) for v in lo), tuple(int(v) for v in hi - lo)

    def read_sparks(self):
        """[n, 7]: position in voxels, remaining heat 0..1 and velocity [m/s] of the living sparks."""
        if self.spark_pos is None:
            return np.zeros((0, 7), dtype=np.float32)
        pos = np.array(self.spark_pos.read(), copy=True, dtype=np.float32).reshape(-1, 4)
        vel = np.array(self.spark_vel.read(), copy=True, dtype=np.float32).reshape(-1, 4)
        alive = (pos[:, 3] > 0.0) & (pos[:, :3] >= 0.0).all(1) & (pos[:, :3] < self.dims).all(1)
        pos[:, 3] = np.clip(pos[:, 3] / np.maximum(vel[:, 3], 1e-3), 0.0, 1.0)
        return np.hstack((pos, vel[:, :3]))[alive]

    def read_box(self, origin, size, velocity=False, stride=1):
        """Copy a box from the GPU: [z, y, x, 4], scalars or cell centred velocity along the domain axes."""
        size = tuple(n // stride for n in size)
        tex = make_texture(size, 'RGBA16F')
        kernel('crop')(size, out_img=tex, src_tx=self.vel if velocity else self.scalar, size=size, origin=origin,
                       velocity=int(velocity), stride=stride)
        data = np.array(tex.read(), copy=True, dtype=np.float32).reshape(size[2], size[1], size[0], 4)
        if not velocity:
            data[..., 1] *= KILO
        return data

    def read_solid(self, origin, size, stride=1):
        """1 inside of obstacles: [z, y, x], None without any."""
        if not self.has_solid:
            return None
        size = tuple(n // stride for n in size)
        tex = make_texture(size, 'RGBA16F')
        kernel('crop')(size, out_img=tex, src_tx=self.levels[0]['solid'], size=size, origin=origin, velocity=0,
                       stride=stride)
        return (np.array(tex.read(), copy=False, dtype=np.float32).reshape(size[2], size[1], size[0], 4)[..., 0]
                >= 0.5).astype(np.float32)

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
