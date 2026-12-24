"""Bake to OpenVDB, image sequences and flipbooks."""
import os

import bpy
import numpy as np

from . import snapshot
from .core.renderer import Renderer
from .core.solver import Solver


def write_vdb(path, solver, props):
    import openvdb as vdb

    grid = solver.grid
    # OpenVDB uses row vectors, and index i is the centre of voxel i.
    matrix = np.array(grid.to_world.transposed(), dtype=np.float64)
    matrix[3, :3] += 0.5 * matrix[:3, :3].sum(axis=0)
    transform = vdb.createLinearTransform(matrix.tolist())
    data = solver.read_scalars()
    channels = [('density', data[..., 0], props.vdb_threshold)]
    if props.vdb_temperature:
        channels.append(('temperature', data[..., 1], 1.0))
    if props.vdb_flame:
        channels.append(('flame', data[..., 3], props.vdb_threshold))
    if props.vdb_fuel:
        channels.append(('fuel', data[..., 2], props.vdb_threshold))
    grids = []
    for name, values, threshold in channels:
        # [z, y, x] -> [x, y, z]; small values become inactive background.
        values = np.ascontiguousarray(np.where(values > threshold, values, 0.0).transpose(2, 1, 0), dtype=np.float32)
        g = vdb.FloatGrid()
        g.copyFromArray(values)
        g.name = name
        g.gridClass = 'fog volume'
        g.saveFloatAsHalf = True
        g.transform = transform
        grids.append(g)
    if props.vdb_velocity:
        rot = np.array(grid.to_world.to_quaternion().to_matrix(), dtype=np.float32)
        vel = solver.read_velocity() @ rot.T
        vel[data.sum(axis=-1) <= props.vdb_threshold] = 0.0
        g = vdb.Vec3SGrid()
        g.copyFromArray(np.ascontiguousarray(vel.transpose(2, 1, 0, 3), dtype=np.float32))
        g.name = 'velocity'
        g.saveFloatAsHalf = True
        g.transform = transform
        grids.append(g)
    vdb.write(path, grids=grids)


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


def make_material(domain):
    """Principled Volume that reads the exported grids."""
    name = f"{domain.name} Fire"
    mat = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    props = domain.pyroflux.domain
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, x, y, **attrs):
        n = tree.nodes.new(kind)
        n.location = (x, y)
        for k, v in attrs.items():
            setattr(n, k, v)
        return n

    out = node('ShaderNodeOutputMaterial', 600, 0)
    vol = node('ShaderNodeVolumePrincipled', 300, 0)
    dens = node('ShaderNodeAttribute', -500, 200, attribute_name='density')
    temp = node('ShaderNodeAttribute', -700, -100, attribute_name='temperature')
    flame = node('ShaderNodeAttribute', -500, -400, attribute_name='flame')
    mul_d = node('ShaderNodeMath', -200, 200, operation='MULTIPLY')
    mul_d.inputs[1].default_value = props.density
    mul_f = node('ShaderNodeMath', -200, -400, operation='MULTIPLY')
    mul_f.inputs[1].default_value = props.flame_intensity
    remap = node('ShaderNodeMapRange', -500, -100)
    remap.inputs['From Min'].default_value, remap.inputs['From Max'].default_value = props.flame_temp
    ramp = node('ShaderNodeValToRGB', -250, -100)
    el = ramp.color_ramp.elements
    el[0].color = (*props.flame_low, 1.0)
    el[1].color = (*props.flame_high, 1.0)
    el.new(0.5).color = (*props.flame_mid, 1.0)
    vol.inputs['Color'].default_value = (*props.smoke_color, 1.0)
    # The attributes are wired explicitly, the built-in density attribute would multiply twice.
    vol.inputs['Density Attribute'].default_value = ""
    link = tree.links.new
    link(dens.outputs['Fac'], mul_d.inputs[0])
    link(mul_d.outputs[0], vol.inputs['Density'])
    link(temp.outputs['Fac'], remap.inputs['Value'])
    link(remap.outputs[0], ramp.inputs[0])
    link(ramp.outputs['Color'], vol.inputs['Emission Color'])
    link(flame.outputs['Fac'], mul_f.inputs[0])
    link(mul_f.outputs[0], vol.inputs['Emission Strength'])
    link(vol.outputs['Volume'], out.inputs['Volume'])
    return mat


def link_volume(domain, first_file, start, duration):
    """Create or update the volume object that shows the baked sequence."""
    props = domain.pyroflux.domain
    ob = props.volume
    if ob is None:
        data = bpy.data.volumes.new(f"{domain.name} Volume")
        ob = bpy.data.objects.new(data.name, data)
        collection = domain.users_collection[0] if domain.users_collection else bpy.context.scene.collection
        collection.objects.link(ob)
        props.volume = ob
    vol = ob.data
    vol.filepath = first_file
    vol.is_sequence = duration > 1
    vol.frame_start = start
    vol.frame_duration = duration
    vol.frame_offset = start - 1  # Blender counts files from 1 at `frame_start`
    vol.sequence_mode = 'CLIP'
    vol.materials.clear()
    vol.materials.append(make_material(domain))
    return ob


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

    @property
    def progress(self):
        return (self.frame - self.sim_start) / max(1, self.end - self.sim_start + 1)

    def _path(self, suffix):
        return os.path.join(self.directory, f"{self.base}_{suffix}")

    def _render(self, scene, depsgraph, domain, size):
        props = domain.pyroflux.domain
        rp = snapshot.render_params(scene, depsgraph, domain)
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
        time = (self.frame - self.sim_start) * scene.render.fps_base / scene.render.fps
        frame = snapshot.take(scene, depsgraph, domain, time, self.matrices)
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
                write_vdb(path, self.solver, props)
                self.files.append(path)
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
            link_volume(domain, first, self.start, len(self.files))
        self.solver = None
        scene.frame_set(self.original_frame)
