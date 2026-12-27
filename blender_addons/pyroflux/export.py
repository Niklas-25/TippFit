"""Bake to OpenVDB, image sequences and flipbooks."""
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

from . import lights, material, snapshot, sparks
from .core.renderer import Renderer
from .core.solver import Solver


def fill_obstacles(channels, solid):
    """Continue smoke and fire two voxels into obstacles [z, y, x], which are empty inside.

    Otherwise a flame in front of a log ends in steps, because the renderers blend it with the empty voxels. Thin walls
    only take over what is on the same side of them."""
    blocked = np.pad(solid > 0.0, 1, constant_values=True)
    for _ in range(2):
        cells, sources = [], []
        for axis in range(3):
            for sign in (-1, 1):
                free, behind = (np.roll(blocked, s, axis)[1:-1, 1:-1, 1:-1] for s in (sign, -sign))
                found = np.nonzero(blocked[1:-1, 1:-1, 1:-1] & ~free & behind)
                cells.append(np.ravel_multi_index(found, solid.shape))
                shifted = list(found)
                shifted[axis] = found[axis] - sign
                sources.append(np.ravel_multi_index(shifted, solid.shape))
        cells, sources = np.concatenate(cells), np.concatenate(sources)
        if not len(cells):
            return
        unique, index, count = np.unique(cells, return_inverse=True, return_counts=True)
        for values in channels:
            flat = values.reshape(-1)
            flat[unique] = np.bincount(index, flat[sources]) / count
        z, y, x = np.unravel_index(unique, solid.shape)
        blocked[z + 1, y + 1, x + 1] = False


def write_vdb(path, solver, temperature=True, flame=True, fuel=False, velocity=False, threshold=0.002, stride=1,
              burning=None):
    """Write the part of the domain that holds smoke or fire. `stride` 2 halves the resolution.

    `burning`: settings with the ignition temperature and the need for air, adds the fuel that burns right now.
    Returns the data [z, y, x, (smoke, temperature, burning fuel, flame, obstacles)] and the matrix from its voxels to
    the world. The last channel is missing without obstacles."""
    import openvdb as vdb

    grid = solver.grid
    # OpenVDB uses row vectors, and index i is the centre of voxel i.
    matrix = np.array(grid.to_world.transposed(), dtype=np.float64)
    matrix[:3, :3] *= stride
    matrix[3, :3] += 0.5 * matrix[:3, :3].sum(axis=0)
    transform = vdb.createLinearTransform(matrix.tolist())
    origin, size = solver.active_box() or ((0, 0, 0), (0, 0, 0))
    size = tuple(s or 8 for s in size)
    corner = tuple(o // stride for o in origin)
    data = solver.read_box(origin, size, stride=stride)
    unburnt = data[..., 2].copy() if fuel else None
    data[..., 2] = lights.burning(data[..., 1], data[..., 2], data[..., 3], burning) if burning is not None else 0.0
    solid = solver.read_solid(origin, size, stride)
    walls = solid is not None and solid.any()
    shown = data.copy() if walls else data
    if walls:
        fill_obstacles([*np.moveaxis(shown, -1, 0), *([unburnt] if fuel else ())], solid)
    names = [('density', shown[..., 0], threshold)]
    if flame:
        names.append(('flame', shown[..., 3], threshold))
        if burning is not None:
            names.append(('burning', shown[..., 2], threshold))
    if temperature:
        names.append(('temperature', shown[..., 1], 1.0))
    if fuel:
        names.append(('fuel', unburnt, threshold))
    if walls and flame:  # keeps the lamps out of the walls
        names.append(('solid', solid, 0.5))
    grids = []
    for name, values, limit in names:
        # [z, y, x] -> [x, y, z]; small values become inactive background.
        values = np.ascontiguousarray(np.where(values > limit, values, 0.0).transpose(2, 1, 0), dtype=np.float32)
        g = vdb.FloatGrid()
        g.copyFromArray(values, ijk=corner)
        g.name = name
        g.gridClass = 'fog volume'
        g.saveFloatAsHalf = True
        g.transform = transform
        grids.append(g)
    if velocity:
        rot = np.array(grid.to_world.to_quaternion().to_matrix(), dtype=np.float32)
        vel = solver.read_box(origin, size, velocity=True)[..., :3] @ rot.T
        vel[data.sum(axis=-1) <= threshold] = 0.0
        g = vdb.Vec3SGrid()
        g.copyFromArray(np.ascontiguousarray(vel.transpose(2, 1, 0, 3), dtype=np.float32), ijk=corner)
        g.name = 'velocity'
        g.saveFloatAsHalf = True
        g.transform = transform
        grids.append(g)
    vdb.write(path, grids=grids)
    if solid is not None:
        data = np.concatenate((data, solid[..., None]), axis=-1)
    return data, grid.to_world @ Matrix.Translation(Vector(corner) * stride) @ Matrix.Scale(stride, 4)


def write_image(path, rgba, file_format):
    """`rgba`: premultiplied linear for EXR, tonemapped premultiplied linear for PNG. Bottom row first."""
    h, w = rgba.shape[:2]
    is_float = file_format == 'OPEN_EXR'
    if not is_float:
        rgba = np.clip(rgba, 0.0, 1.0)
        # Flames add light without alpha. Straight alpha needs alpha >= colour to keep them.
        alpha = np.maximum(rgba[..., 3], rgba[..., :3].max(axis=-1))
        rgb = rgba[..., :3] / np.maximum(alpha, 1e-6)[..., None]
        rgb = np.where(rgb <= 0.0031308, rgb * 12.92, 1.055 * np.power(np.maximum(rgb, 1e-9), 1 / 2.4) - 0.055)
        rgba = np.dstack([rgb, alpha])
    image = bpy.data.images.new("PyroFlux Export", w, h, alpha=True, float_buffer=is_float)
    try:
        if is_float:
            image.alpha_mode = 'PREMUL'
        image.pixels.foreach_set(np.ascontiguousarray(rgba, dtype=np.float32).ravel())
        image.file_format = file_format
        image.save(filepath=path)
    finally:
        bpy.data.images.remove(image)


class Bake:
    """Simulates the scene frame by frame. `step()` handles one frame and returns False when done."""

    def __init__(self, scene, domain, kind):
        props = domain.pyroflux.domain
        self.kind = kind
        self.uid = domain.session_uid
        self.original_frame = scene.frame_current
        self.sim_start = max(min(scene.frame_start, props.frame_start), props.start_frame)
        self.start = props.frame_start
        self.end = props.frame_end
        if kind == 'VDB':  # nothing is stored before the start, images are empty there
            self.start = max(self.start, self.sim_start)
        self.stride = 1 if kind == 'VDB' else props.frame_step  # volume sequences need every frame
        if kind == 'FLIPBOOK':
            tiles = props.flipbook_columns * props.flipbook_rows
            self.end = min(self.end, self.start + (tiles - 1) * self.stride)
        if self.end < self.start:
            raise ValueError("The end frame is before the start frame")
        self.first = self.frame = min(self.sim_start, self.start)
        self.directory = bpy.path.abspath(props.output)
        if props.output.startswith("//") and not bpy.data.filepath:
            raise ValueError("Save the .blend file first, or choose an absolute output folder")
        os.makedirs(self.directory, exist_ok=True)
        if kind != 'VDB' and scene.camera is None:
            raise ValueError("Images need an active scene camera")
        self.base = bpy.path.clean_name(domain.name)
        self.solver = None
        self.renderer = Renderer()
        self.matrices = {}
        self.atlas = None
        self.files = []
        self.lamps = []  # light of the fire, one list per file
        self.sparks = []

    @property
    def progress(self):
        return (self.frame - self.first) / max(1, self.end - self.first + 1)

    def _path(self, suffix):
        return os.path.join(self.directory, f"{self.base}_{suffix}")

    def _render(self, scene, depsgraph, domain, size):
        props = domain.pyroflux.domain
        rp = snapshot.render_params(scene, depsgraph, domain, self.time)
        rp.step_size = min(rp.step_size, 0.4)  # final quality, hides the sampling pattern
        if props.render_pass == 'SMOKE':
            rp.flame_intensity = 0.0
        elif props.render_pass == 'EMISSIVE':
            rp.lights, rp.ambient, rp.fire_light = [], (0.0, 0.0, 0.0), 0.0
        cam = scene.camera.evaluated_get(depsgraph)
        r = scene.render
        proj = cam.calc_matrix_camera(depsgraph, x=size[0], y=size[1], scale_x=r.pixel_aspect_x,
                                      scale_y=r.pixel_aspect_y)
        # to_4x4 of a normalized matrix: camera scale must not affect the view.
        view = cam.matrix_world.normalized().inverted()
        return self.renderer.render(self.solver, rp, proj @ view, size, tonemap=props.image_format == 'PNG')

    def step(self, scene, get_depsgraph):
        if self.frame > self.end:
            return False
        scene.frame_set(self.frame)
        depsgraph = get_depsgraph()
        domain = next((o for o in scene.objects if o.session_uid == self.uid), None)
        if domain is None:
            raise RuntimeError("The domain was removed while baking")
        props = domain.pyroflux.domain
        self.time = (self.frame - self.sim_start) * scene.render.fps_base / scene.render.fps
        if self.frame <= self.sim_start:
            self.matrices.clear()  # what moved or burned before does not count
        frame = snapshot.take(scene, depsgraph, domain, self.time, self.matrices)
        if self.solver is None:
            self.solver = Solver(frame.grid)
        elif self.solver.dims != frame.grid.dims:
            raise RuntimeError("The size of the domain must not change while baking")
        self.solver.grid = frame.grid
        if self.frame >= self.sim_start:
            self.solver.step(frame)
        index = self.frame - self.start
        if index >= 0 and index % self.stride == 0:
            ext = '.png' if props.image_format == 'PNG' else '.exr'
            r = scene.render
            full = (max(1, r.resolution_x * r.resolution_percentage // 100),
                    max(1, r.resolution_y * r.resolution_percentage // 100))
            if self.kind == 'VDB':
                path = self._path(f"{self.frame:04d}.vdb")
                v = snapshot.settings(domain, self.time)
                data, to_world = write_vdb(
                    path, self.solver, props.vdb_temperature, props.vdb_flame, props.vdb_fuel, props.vdb_velocity,
                    props.vdb_threshold, burning=v)
                self.files.append(path)
                self.sparks.append(sparks.read(self.solver, v.spark_trail * scene.render.fps_base / scene.render.fps)
                                   if props.vdb_sparks else np.zeros((0, 7), dtype=np.float32))
                old = next((s for s in reversed(self.lamps) if s), ())
                self.lamps.append(lights.lamps(data, to_world, snapshot.settings(domain), old) if props.vdb_flame else [])
            elif self.kind == 'SEQUENCE':
                path = self._path(f"{self.frame:04d}{ext}")
                write_image(path, self._render(scene, depsgraph, domain, full), props.image_format)
                self.files.append(path)
            else:
                cols, rows = props.flipbook_columns, props.flipbook_rows
                w = max(1, props.flipbook_size // cols)
                h = max(1, round(w * full[1] / full[0]))
                if self.atlas is None:
                    self.atlas = np.zeros((h * rows, w * cols, 4), dtype=np.float32)
                tile = index // self.stride
                x, y = tile % cols, rows - 1 - tile // cols  # first frame top left
                self.atlas[y * h:(y + 1) * h, x * w:(x + 1) * w] = self._render(scene, depsgraph, domain, (w, h))
        self.frame += 1
        return self.frame <= self.end

    def finish(self, scene, completed):
        """Write collected results and restore the scene."""
        domain = next((o for o in scene.objects if o.session_uid == self.uid), None)
        if completed and domain is not None:
            props = domain.pyroflux.domain
            if self.kind == 'FLIPBOOK':
                ext = '.png' if props.image_format == 'PNG' else '.exr'
                path = self._path(f"flipbook_{props.flipbook_columns}x{props.flipbook_rows}{ext}")
                write_image(path, self.atlas, props.image_format)
                self.files.append(path)
        if self.kind == 'VDB' and self.files and domain is not None:
            first = self.files[0]
            if domain.pyroflux.domain.output.startswith("//"):
                first = bpy.path.relpath(first)
            props = domain.pyroflux.domain
            props.baked_file, props.baked_start, props.baked_frames = first, self.start, len(self.files)
            lights.bake(domain, self.lamps, self.start)
            sparks.bake(domain, self.sparks, self.start)
            v = snapshot.settings(domain)
            props.lamp_key = lights.color_key(v) if v.use_lamps else ""
            material.show_bake(domain)
        self.solver = None
        scene.frame_set(self.original_frame)
