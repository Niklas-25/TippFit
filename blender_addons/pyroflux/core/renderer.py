"""Volume rendering of a Solver: compute raymarching plus drawing helpers."""
import gpu
import numpy as np
from gpu_extras.batch import batch_for_shader

from .kernel import kernel, make_texture

_shaders = {}

COMPOSITE_VERT = "void main() { uv = pos * 0.5 + 0.5; gl_Position = vec4(pos, 0.0, 1.0); }"
COMPOSITE_FRAG = """
void main()
{
  vec4 c = textureLod(color_tx, uv, 0.0);
  if (c.a <= 0.0 && max(c.r, max(c.g, c.b)) <= 0.0) { discard; }
  c.rgb *= exposure;
  if (tonemap != 0) { c.rgb = 1.0 - exp(-c.rgb); }
  gl_FragDepth = textureLod(depth_tx, uv, 0.0).x;
  frag = c;
}"""
SPARK_VERT = """
void main()
{
  int i = int(index);
  vec4 p = texelFetch(pos_tx, ivec2(i % 256, i / 256), 0);
  float l = texelFetch(vel_tx, ivec2(i % 256, i / 256), 0).w;
  heat = clamp(p.w / max(l, 1e-3), 0.0, 1.0);
  gl_Position = (p.w > 0.0) ? voxel_to_ndc * vec4(p.xyz, 1.0) : vec4(2.0, 2.0, 2.0, 1.0);
  gl_PointSize = point_size;
}"""
SPARK_FRAG = """
void main()
{
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float a = clamp(1.0 - d, 0.0, 1.0);
  frag = vec4(mix(low, high, heat) * a * heat * brightness, 0.0);
}"""


def _shader(name):
    if name in _shaders:
        return _shaders[name]
    info = gpu.types.GPUShaderCreateInfo()
    iface = gpu.types.GPUStageInterfaceInfo("pyroflux_" + name)
    if name == 'composite':
        info.vertex_in(0, 'VEC2', 'pos')
        iface.smooth('VEC2', 'uv')
        info.sampler(0, 'FLOAT_2D', 'color_tx')
        info.sampler(1, 'FLOAT_2D', 'depth_tx')
        info.push_constant('FLOAT', 'exposure')
        info.push_constant('INT', 'tonemap')
        info.depth_write('ANY')
        vert, frag = COMPOSITE_VERT, COMPOSITE_FRAG
    else:
        info.vertex_in(0, 'FLOAT', 'index')
        iface.smooth('FLOAT', 'heat')
        info.sampler(0, 'FLOAT_2D', 'pos_tx')
        info.sampler(1, 'FLOAT_2D', 'vel_tx')
        for n, t in (('voxel_to_ndc', 'MAT4'), ('low', 'VEC3'), ('high', 'VEC3'),
                     ('point_size', 'FLOAT'), ('brightness', 'FLOAT')):
            info.push_constant(t, n)
        vert, frag = SPARK_VERT, SPARK_FRAG
    info.vertex_out(iface)
    info.fragment_out(0, 'VEC4', 'frag')
    info.vertex_source(vert)
    info.fragment_source(frag)
    _shaders[name] = gpu.shader.create_from_info(info)
    return _shaders[name]


def clear_cache():
    _shaders.clear()


class Renderer:
    def __init__(self):
        self.light = None
        self.color = self.depth = None
        self.size = None
        self.spark_batch = None

    def _flame(self, rp):
        return {'flame_low': rp.flame_low, 'flame_mid': rp.flame_mid, 'flame_high': rp.flame_high,
                'temp_lo': rp.flame_temp[0] / 1000.0, 'temp_hi': rp.flame_temp[1] / 1000.0,
                'flame_intensity': rp.flame_intensity, 'use_blackbody': int(rp.use_blackbody),
                'blackbody_scale': rp.blackbody_scale, 'glow_contrast': rp.glow_contrast, 'flame_opacity': rp.flame_opacity,
                'fuel_glow': rp.fuel_glow, 'fuel_color': rp.fuel_color, 'ignition': rp.ignition / 1000.0,
                'needs_air': rp.needs_air}

    def update_light(self, solver, rp):
        n = solver.dims
        half = tuple(d // 2 for d in n)
        if self.light is None or (self.light.width, self.light.height) != half[:2] or self.light_dims != half:
            self.light = make_texture(half, 'RGBA16F', True)
            self.light_dims = half
        to_voxel = solver.grid.to_world.inverted()
        rot = solver.grid.to_world.to_quaternion().inverted()
        pos, col = [], []
        for li in rp.lights[:4]:
            v = to_voxel @ li.vector if li.local else (rot @ li.vector).normalized()
            pos += [*v, float(li.local)]
            col += [*li.color, 0.0]
        pad = [0.0] * (16 - len(pos))
        args = self._flame(rp)
        k = kernel('light')
        k.shader.bind()
        for name, data in (('light_pos', pos + pad), ('light_col', col + pad)):
            k.shader.uniform_vector_float(k.shader.uniform_from_name(name),
                                          np.array(data, dtype=np.float32), 4, 4)
        k(half, out_img=self.light, scalar_tx=solver.scalar, tile_tx=solver.tiles, dims=n,
          h=solver.grid.voxel, density=rp.density, shadow=rp.shadow, shadow_steps=rp.shadow_steps,
          fire_light=rp.fire_light, light_count=min(4, len(rp.lights)), **args)

    def march(self, solver, rp, view_projection, size):
        """Raymarch into self.color / self.depth."""
        if self.light is None:
            self.update_light(solver, rp)
        size = tuple(max(1, int(s)) for s in size)
        if self.size != size:
            self.color = make_texture(size, 'RGBA16F', True)
            self.depth = make_texture(size, 'R32F')
            self.size = size
        to_ndc = view_projection @ solver.grid.to_world
        kernel('raymarch')(
            size, color_img=self.color, depth_img=self.depth, scalar_tx=solver.scalar, light_tx=self.light,
            tile_tx=solver.tiles, ndc_to_voxel=to_ndc.inverted_safe(), voxel_to_ndc=to_ndc, dims=solver.dims,
            size=size, h=solver.grid.voxel, density=rp.density, step_size=max(0.25, rp.step_size),
            smoke_color=rp.smoke_color, ambient=rp.ambient, unlit=int(rp.unlit), **self._flame(rp))

    def draw(self, solver, rp, view_projection, tonemap=True, only_sparks=False):
        """Composite into the bound framebuffer (premultiplied alpha)."""
        gpu.state.blend_set('ALPHA_PREMULT')
        if not only_sparks:
            sh = _shader('composite')
            batch = batch_for_shader(sh, 'TRIS', {"pos": ((-1, -1), (3, -1), (-1, 3))})
            sh.bind()
            sh.uniform_sampler('color_tx', self.color)
            sh.uniform_sampler('depth_tx', self.depth)
            sh.uniform_float('exposure', rp.exposure)
            sh.uniform_int('tonemap', int(tonemap))
            batch.draw(sh)
        if solver.spark_pos is not None:
            sh = _shader('sparks')
            count = solver.spark_pos.width * solver.spark_pos.height
            if self.spark_batch is None or self.spark_batch[0] != count:
                index = np.arange(count, dtype=np.float32).reshape(-1, 1)
                self.spark_batch = (count, batch_for_shader(sh, 'POINTS', {"index": index}))
            sh.bind()
            sh.uniform_sampler('pos_tx', solver.spark_pos)
            sh.uniform_sampler('vel_tx', solver.spark_vel)
            sh.uniform_float('voxel_to_ndc', view_projection @ solver.grid.to_world)
            sh.uniform_float('low', rp.flame_low)
            sh.uniform_float('high', rp.flame_high)
            sh.uniform_float('point_size', rp.spark_size)
            sh.uniform_float('brightness', 1.0 if tonemap else 4.0)
            gpu.state.program_point_size_set(True)
            self.spark_batch[1].draw(sh)
            gpu.state.program_point_size_set(False)
        gpu.state.blend_set('NONE')

    def render(self, solver, rp, view_projection, size, tonemap=False):
        """Offscreen render. Returns premultiplied linear RGBA [height, width, 4], bottom row first."""
        self.update_light(solver, rp)
        self.march(solver, rp, view_projection, size)
        off = gpu.types.GPUOffScreen(*self.size, format='RGBA16F')
        try:
            with off.bind():
                fb = gpu.state.active_framebuffer_get()
                fb.clear(color=(0.0, 0.0, 0.0, 0.0), depth=1.0)
                self.draw(solver, rp, view_projection, tonemap)
            data = np.array(off.texture_color.read(), copy=True, dtype=np.float32)
        finally:
            off.free()
        return data.reshape(self.size[1], self.size[0], 4)
