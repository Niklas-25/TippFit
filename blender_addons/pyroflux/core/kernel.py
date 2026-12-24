"""Thin wrapper around Blender's gpu module for compute kernels."""
from functools import lru_cache
from pathlib import Path

import gpu

GLSL_DIR = Path(__file__).parent / "glsl"
_kernels = {}


@lru_cache(maxsize=None)
def source(name):
    return (GLSL_DIR / f"{name}.glsl").read_text(encoding="utf-8")


def make_texture(size, fmt, linear=False):
    tex = gpu.types.GPUTexture(size, format=fmt)
    tex.filter_mode(linear)
    tex.extend_mode('EXTEND')
    tex.clear(format='FLOAT', value=(0.0,) * (4 if fmt.startswith('RGBA') else 1))
    return tex


class Kernel:
    """images: name -> (format, type, qualifiers), samplers: name -> type, constants: name -> type"""

    def __init__(self, sources, images, samplers, constants, local=(8, 8, 8)):
        info = gpu.types.GPUShaderCreateInfo()
        for slot, (name, (fmt, kind, qualifiers)) in enumerate(images.items()):
            info.image(slot, fmt, kind, name, qualifiers=qualifiers)
        for slot, (name, kind) in enumerate(samplers.items()):
            info.sampler(slot, kind, name)
        self.ints = set()
        for name, kind in constants.items():
            if isinstance(kind, tuple):
                info.push_constant(kind[0], name, kind[1])
                kind = kind[0]
            else:
                info.push_constant(kind, name)
            if kind.startswith('I'):
                self.ints.add(name)
        info.local_group_size(*local)
        info.compute_source("\n".join(source(s) for s in sources))
        self.shader = gpu.shader.create_from_info(info)
        self.images, self.samplers, self.constants, self.local = images, samplers, constants, local

    def __call__(self, cells, **args):
        sh = self.shader
        sh.bind()
        for name, value in args.items():
            if name in self.images:
                sh.image(name, value)
            elif name in self.samplers:
                sh.uniform_sampler(name, value)
            elif name in self.ints:
                sh.uniform_int(name, value)
            else:
                sh.uniform_float(name, value)
        groups = [max(1, (c + n - 1) // n) for c, n in zip((*cells, 1), self.local)]
        gpu.compute.dispatch(sh, *groups)


R, W, RW = {'READ'}, {'WRITE'}, {'READ', 'WRITE'}
_BC = {'dims': 'IVEC3', 'closed_lo': 'IVEC3', 'closed_hi': 'IVEC3', 'has_solid': 'INT'}
_SHAPE = {'dims': 'IVEC3', 'origin': 'IVEC3', 'shape': 'INT', 'to_local': 'MAT4', 'ext': 'VEC3',
          'sdf_scale': 'FLOAT', 'motion': 'MAT4', 'motion_scale': 'FLOAT'}
FLAME = {'flame_low': 'VEC3', 'flame_mid': 'VEC3', 'flame_high': 'VEC3', 'temp_lo': 'FLOAT',
         'temp_hi': 'FLOAT', 'flame_intensity': 'FLOAT', 'use_blackbody': 'INT', 'blackbody_scale': 'FLOAT'}
_3D, _H4, _R32 = 'FLOAT_3D', 'RGBA16F', 'R32F'
_TRACE = {'dims': 'IVEC3', 'k': 'FLOAT'}

SPECS = {
    'advect_vel': (['common', 'vel_sample', 'advect_vel'], {'out_img': (_H4, _3D, W)},
                   {'vel_tx': _3D, 'src_tx': _3D}, _TRACE),
    'correct_vel': (['common', 'vel_sample', 'correct_vel'], {'out_img': (_H4, _3D, W)},
                    {'vel_tx': _3D, 'src_tx': _3D, 'fwd_tx': _3D}, _TRACE),
    'advect_scalar': (['common', 'vel_sample', 'advect_scalar'], {'out_img': (_H4, _3D, W)},
                      {'vel_tx': _3D, 'src_tx': _3D, 'tile_tx': _3D}, _TRACE),
    'correct_scalar': (['common', 'vel_sample', 'correct_scalar'], {'out_img': (_H4, _3D, W)},
                       {'vel_tx': _3D, 'src_tx': _3D, 'fwd_tx': _3D, 'tile_tx': _3D}, _TRACE),
    'emit': (['common', 'shape', 'emit'],
             {'scalar_img': (_H4, _3D, RW), 'vel_img': (_H4, _3D, RW)}, {'sdf_tx': _3D},
             _SHAPE | {'amount': 'VEC3', 'velocity': 'VEC3', 'inherit': 'FLOAT', 'use_velocity': 'INT',
                       'pressure': 'FLOAT', 'softness': 'FLOAT', 'noise_amount': 'FLOAT',
                       'noise_freq': 'FLOAT', 'time': 'FLOAT', 'dt': 'FLOAT', 'mode': 'INT', 'limit': 'FLOAT'}),
    'solid': (['common', 'shape', 'solid'], {'solid_img': (_H4, _3D, W)}, {'sdf_tx': _3D}, _SHAPE),
    'solid_mask': (['solid_mask'], {'out_img': ('R16F', _3D, W)}, {'src_tx': _3D},
                   {'dims': 'IVEC3', 'ratio': 'INT'}),
    'combust': (['combust'], {'scalar_img': (_H4, _3D, RW)}, {'solid_tx': _3D},
                {'dims': 'IVEC3', 'has_solid': 'INT', 'dt': 'FLOAT', 'ignition': 'FLOAT',
                 'burn_rate': 'FLOAT', 'heat': 'FLOAT', 'flame_gain': 'FLOAT', 'burn_smoke': 'FLOAT',
                 'extinction': 'FLOAT', 'soot': 'FLOAT', 'keep': 'VEC4', 'loss': 'VEC4'}),
    'curl': (['vel_sample', 'curl'], {'out_img': (_H4, _3D, W)}, {'vel_tx': _3D}, {'dims': 'IVEC3'}),
    'forces': (['common', 'forces'], {'vel_img': (_H4, _3D, RW)}, {'scalar_tx': _3D, 'curl_tx': _3D},
               {'dims': 'IVEC3', 'up': 'VEC3', 'dt': 'FLOAT', 'buoyancy': 'FLOAT', 'weight': 'FLOAT',
                'vorticity': 'FLOAT', 'turbulence': 'FLOAT', 'turb_freq': 'FLOAT',
                'turb_speed': 'FLOAT', 'damping': 'FLOAT', 'shredding': 'FLOAT', 'shred_temp': 'FLOAT', 'max_speed': 'FLOAT', 'time': 'FLOAT'}),
    'force_object': (['common', 'force_object'], {'vel_img': (_H4, _3D, RW)}, {},
                     {'dims': 'IVEC3', 'origin': 'IVEC3', 'type': 'INT', 'center': 'VEC3',
                      'axis': 'VEC3', 'push': 'FLOAT', 'twist': 'FLOAT', 'repel': 'FLOAT', 'ring': 'FLOAT',
                      'radius': 'FLOAT', 'falloff': 'FLOAT', 'noise_freq': 'FLOAT', 'noise_speed': 'FLOAT',
                      'seed': 'FLOAT', 'dt': 'FLOAT', 'time': 'FLOAT'}),
    'divergence': (['common', 'boundary', 'divergence'], {'out_img': (_R32, _3D, W)},
                   {'vel_tx': _3D, 'scalar_tx': _3D, 'solid_tx': _3D, 'solid_vel_tx': _3D},
                   _BC | {'h': 'FLOAT', 'expansion': 'FLOAT'}),
    'smooth': (['common', 'boundary', 'smooth'], {'p_img': (_R32, _3D, RW)},
               {'rhs_tx': _3D, 'solid_tx': _3D}, _BC | {'color': 'INT'}),
    'restrict': (['common', 'boundary', 'restrict'], {'out_img': (_R32, _3D, W)},
                 {'p_tx': _3D, 'rhs_tx': _3D, 'solid_tx': _3D}, _BC, (4, 4, 4)),
    'prolong': (['prolong'], {'p_img': (_R32, _3D, RW)}, {'coarse_tx': _3D}, {'dims': 'IVEC3'}),
    'project': (['common', 'boundary', 'project'], {'vel_img': (_H4, _3D, RW)},
                {'p_tx': _3D, 'solid_tx': _3D, 'solid_vel_tx': _3D}, _BC),
    'tiles': (['tiles'], {'out_img': ('R16F', _3D, W)}, {'scalar_tx': _3D}, {'dims': 'IVEC3'}, (4, 4, 4)),
    'tiles_dilate': (['tiles_dilate'], {'out_img': ('R16F', _3D, W)}, {'src_tx': _3D},
                     {'dims': 'IVEC3'}, (4, 4, 4)),
    'light': (['common', 'flame_color', 'light'], {'out_img': (_H4, _3D, W)},
              {'scalar_tx': _3D, 'tile_tx': _3D},
              FLAME | {'dims': 'IVEC3', 'h': 'FLOAT', 'density': 'FLOAT', 'shadow': 'FLOAT',
                       'shadow_steps': 'INT', 'fire_light': 'FLOAT', 'light_count': 'INT',
                       'light_pos': ('VEC4', 4), 'light_col': ('VEC4', 4)}, (4, 4, 4)),
    'raymarch': (['flame_color', 'raymarch'],
                 {'color_img': (_H4, 'FLOAT_2D', W), 'depth_img': (_R32, 'FLOAT_2D', W)},
                 {'scalar_tx': _3D, 'light_tx': _3D, 'tile_tx': _3D},
                 FLAME | {'ndc_to_voxel': 'MAT4', 'voxel_to_ndc': 'MAT4', 'dims': 'IVEC3',
                          'size': 'IVEC2', 'h': 'FLOAT', 'density': 'FLOAT', 'step_size': 'FLOAT',
                          'smoke_color': 'VEC3', 'ambient': 'VEC3', 'unlit': 'INT'}, (8, 8, 1)),
    'sparks': (['common', 'vel_sample', 'sparks'],
               {'pos_img': ('RGBA32F', 'FLOAT_2D', RW), 'spark_vel_img': ('RGBA32F', 'FLOAT_2D', RW)},
               {'scalar_tx': _3D, 'vel_tx': _3D},
               {'dims': 'IVEC3', 'up': 'VEC3', 'dt': 'FLOAT', 'h': 'FLOAT', 'frame': 'INT',
                'birth': 'FLOAT', 'life': 'FLOAT', 'speed': 'FLOAT', 'drag': 'FLOAT',
                'gravity': 'FLOAT'}, (8, 8, 1)),
}


def kernel(name):
    """Compile on first use. Needs an active GPU context."""
    if name not in _kernels:
        _kernels[name] = Kernel(*SPECS[name])
    return _kernels[name]


def clear_cache():
    _kernels.clear()
