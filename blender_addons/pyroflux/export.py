"""Bake to OpenVDB, image sequences and flipbooks."""
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

from . import lights, material, snapshot
from .core.renderer import Renderer
from .core.solver import Solver

SPARK_GAIN = 5.0


def write_vdb(path, solver, temperature=True, flame=True, fuel=False, velocity=False, threshold=0.002, stride=1,
              spark_temperature=0.0):
    """Write the part of the domain that holds smoke or fire. `stride` 2 halves the resolution.

    With a `spark_temperature` [K] the sparks become small flames, so that all renderers show them.
    Returns the data [z, y, x, channel] and the matrix from its voxels to the world."""
    import openvdb as vdb

    grid = solver.grid
    # OpenVDB uses row vectors, and index i is the centre of voxel i.
    matrix = np.array(grid.to_world.transposed(), dtype=np.float64)
    matrix[:3, :3] *= stride
    matrix[3, :3] += 0.5 * matrix[:3, :3].sum(axis=0)
    transform = vdb.createLinearTransform(matrix.tolist())
    origin, size = solver.active_box() or ((0, 0, 0), (0, 0, 0))
    sparks = solver.read_sparks() if spark_temperature > 0.0 else ()
    if len(sparks):  # they fly further than the smoke
        cells = sparks[:, :3].astype(int)
        lo, hi = cells.min(0) // 8 * 8, (cells.max(0) // 8 + 1) * 8
        if size[0]:
            lo, hi = np.minimum(lo, origin), np.maximum(hi, np.add(origin, size))
        origin, size = tuple(int(v) for v in lo), tuple(int(v) for v in hi - lo)
    size = tuple(s or 8 for s in size)
    corner = tuple(o // stride for o in origin)
    data = solver.read_box(origin, size, stride=stride)
    if len(sparks):
        x, y, z = ((cells - origin) // stride).T
        # A spark is smaller than its voxel: brighter and hotter, so that it survives the interpolation.
        np.maximum.at(data[..., 3], (z, y, x), SPARK_GAIN * sparks[:, 3])
        np.maximum.at(data[..., 1], (z, y, x), 2.0 * spark_temperature)
    names = [('density', 0, threshold)]
    if flame:
        names.append(('flame', 3, threshold))
    if temperature:
        names.append(('temperature', 1, 1.0))
    if fuel:
        names.append(('fuel', 2, threshold))
    grids = []
    for name, channel, limit in names:
        # [z, y, x] -> [x, y, z]; small values become inactive background.
        values = data[..., channel]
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
        self.sim_start = min(scene.frame_start, props.frame_start)
        self.start = props.frame_start
        self.end = props.frame_end
        self.stride = 1 if kind == 'VDB' else props.frame_step  # volume sequences need every frame
        if kind == 'FLIPBOOK':
            tiles = props.flipbook_columns * props.flipbook_rows
            self.end = min(self.end, self.start + (tiles - 1) * self.stride)
        if self.end < self.start:
            raise ValueError("The end frame is before the start frame")
        self.frame = self.sim_start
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

    @property
    def progress(self):
        return (self.frame - self.sim_start) / max(1, self.end - self.sim_start + 1)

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
        frame = snapshot.take(scene, depsgraph, domain, self.time, self.matrices)
        if self.solver is None:
            self.solver = Solver(frame.grid)
        elif self.solver.dims != frame.grid.dims:
            raise RuntimeError("The size of the domain must not change while baking")
        self.solver.grid = frame.grid
        self.solver.step(frame)
        index = self.frame - self.start
        if index >= 0 and index % self.stride == 0:
            ext = '.png' if props.image_format == 'PNG' else '.exr'
            r = scene.render
            full = (max(1, r.resolution_x * r.resolution_percentage // 100),
                    max(1, r.resolution_y * r.resolution_percentage // 100))
            if self.kind == 'VDB':
                path = self._path(f"{self.frame:04d}.vdb")
                sparks = snapshot.settings(domain, self.time).flame_temp[1] if props.vdb_sparks else 0.0
                data, to_world = write_vdb(
                    path, self.solver, props.vdb_temperature, props.vdb_flame, props.vdb_fuel, props.vdb_velocity,
                    props.vdb_threshold, spark_temperature=sparks)
                self.files.append(path)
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
            props.lamp_key = lights.color_key(snapshot.settings(domain))
            material.show_bake(domain)
        self.solver = None
        scene.frame_set(self.original_frame)
