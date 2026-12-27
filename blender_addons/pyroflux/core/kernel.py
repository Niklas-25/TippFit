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
_SIDES = {'closed_lo': 'IVEC3', 'closed_hi': 'IVEC3'}
_BC = {'dims': 'IVEC3', 'has_solid': 'INT', 'coarse': 'INT'} | _SIDES
_SHAPE = {'dims': 'IVEC3', 'origin': 'IVEC3', 'shape': 'INT', 'to_local': 'MAT4', 'ext': 'VEC3',
          'sdf_scale': 'FLOAT', 'motion': 'MAT4', 'motion_scale': 'FLOAT'}
FLAME = {'flame_low': 'VEC3', 'flame_mid': 'VEC3', 'flame_high': 'VEC3', 'temp_lo': 'FLOAT',
         'temp_hi': 'FLOAT', 'flame_intensity': 'FLOAT', 'use_blackbody': 'INT', 'blackbody_scale': 'FLOAT',
         'glow_contrast': 'FLOAT', 'flame_opacity': 'FLOAT', 'fuel_glow': 'FLOAT', 'fuel_color': 'VEC3', 'ignition': 'FLOAT', 'needs_air': 'FLOAT'}
_3D, _H4, _R32 = 'FLOAT_3D', 'RGBA16F', 'R32F'
_TRACE = {'dims': 'IVEC3', 'k': 'FLOAT', 'has_solid': 'INT'}

SPECS = {
    'advect_vel': (['common', 'vel_sample', 'walls', 'inflow', 'advect_vel'], {'out_img': (_H4, _3D, W)},
                   {'vel_tx': _3D, 'src_tx': _3D, 'solid_tx': _3D}, _TRACE | _SIDES),
    'correct_vel': (['common', 'vel_sample', 'walls', 'inflow', 'correct_vel'], {'out_img': (_H4, _3D, W)},
                    {'vel_tx': _3D, 'src_tx': _3D, 'fwd_tx': _3D, 'solid_tx': _3D}, _TRACE | _SIDES),
    'advect_scalar': (['common', 'vel_sample', 'walls', 'advect_scalar'], {'out_img': (_H4, _3D, W)},
                      {'vel_tx': _3D, 'src_tx': _3D, 'tile_tx': _3D, 'solid_tx': _3D},
                      _TRACE),
    'correct_scalar': (['common', 'vel_sample', 'walls', 'correct_scalar'], {'out_img': (_H4, _3D, W)},
                       {'vel_tx': _3D, 'src_tx': _3D, 'fwd_tx': _3D, 'tile_tx': _3D,
                        'solid_tx': _3D}, _TRACE),
    'emit': (['common', 'shape', 'emit'],
             {'scalar_img': (_H4, _3D, RW), 'vel_img': (_H4, _3D, RW)}, {'sdf_tx': _3D, 'solid_tx': _3D},
             _SHAPE | {'amount': 'VEC3', 'velocity': 'VEC3', 'inherit': 'FLOAT', 'use_velocity': 'INT', 'core': 'FLOAT',
                       'pressure': 'FLOAT', 'softness': 'FLOAT', 'depth': 'FLOAT', 'noise_amount': 'FLOAT',
                       'noise_freq': 'FLOAT', 'time': 'FLOAT', 'dt': 'FLOAT', 'mode': 'INT', 'limit': 'FLOAT',
                       'surface': 'FLOAT', 'has_solid': 'INT'}),
    'solid': (['common', 'shape', 'solid'], {'solid_img': (_H4, _3D, W)}, {'sdf_tx': _3D},
              _SHAPE | {'from_local': 'MAT4', 'shell': 'FLOAT', 'hollow': 'INT', 'max_speed': 'FLOAT'}),
    'mesh_accumulate': (['mesh_accumulate'], {'acc_img': ('RGBA32F', _3D, RW)}, {'tri_tx': 'FLOAT_2D'},
                        {'dims': 'IVEC3', 'lo': 'VEC3', 'cell': 'FLOAT', 'first': 'INT', 'count': 'INT'}, (4, 4, 4)),
    'mesh_finish': (['mesh_finish'], {'out_img': (_H4, _3D, W)}, {'acc_tx': _3D, 'tri_tx': 'FLOAT_2D'},
                    {'dims': 'IVEC3'}, (4, 4, 4)),
    'crop': (['crop'], {'out_img': (_H4, _3D, W)}, {'src_tx': _3D},
             {'size': 'IVEC3', 'origin': 'IVEC3', 'velocity': 'INT', 'stride': 'INT'}),
    'solid_mask': (['solid_mask'], {'out_img': ('R16F', _3D, W)}, {'src_tx': _3D},
                   {'dims': 'IVEC3'}),
    'open_faces': (['common', 'open_faces'], {'out_img': (_H4, _3D, W)}, {'src_tx': _3D},
                   {'dims': 'IVEC3', 'from_mask': 'INT'}),
    'combust': (['burning', 'combust'], {'scalar_img': (_H4, _3D, RW), 'vel_img': (_H4, _3D, RW)}, {'solid_tx': _3D},
                {'dims': 'IVEC3', 'has_solid': 'INT', 'dt': 'FLOAT', 'ignition': 'FLOAT',
                 'burn_rate': 'FLOAT', 'needs_air': 'FLOAT', 'blue_base': 'FLOAT', 'heat': 'FLOAT', 'flame_gain': 'FLOAT', 'burn_smoke': 'FLOAT', 'blast': 'FLOAT',
                 'extinction': 'FLOAT', 'soot': 'FLOAT', 'keep': 'VEC4', 'loss': 'VEC4'}),
    'diffuse': (['common', 'diffuse'], {'out_img': (_H4, _3D, W)}, {'src_tx': _3D, 'tile_tx': _3D, 'solid_tx': _3D,
                'vel_tx': _3D}, {'dims': 'IVEC3', 'has_solid': 'INT', 'amount': 'FLOAT', 'k': 'FLOAT', 'radiation': 'FLOAT',
                'absorption': 'FLOAT'}),
    'curl': (['vel_sample', 'curl'], {'out_img': (_H4, _3D, W)}, {'vel_tx': _3D}, {'dims': 'IVEC3'}),
    'confine': (['common', 'confine'], {'out_img': (_H4, _3D, W)}, {'curl_tx': _3D}, {'dims': 'IVEC3'}),
    'forces': (['common', 'forces'], {'vel_img': (_H4, _3D, RW)}, {'scalar_tx': _3D, 'conf_tx': _3D},
               {'dims': 'IVEC3', 'up': 'VEC3', 'dt': 'FLOAT', 'buoyancy': 'FLOAT', 'weight': 'FLOAT',
                'vorticity': 'FLOAT', 'turbulence': 'FLOAT', 'turb_freq': 'FLOAT',
                'turb_speed': 'FLOAT', 'damping': 'FLOAT', 'shredding': 'FLOAT', 'shred_temp': 'FLOAT', 'max_speed': 'FLOAT', 'time': 'FLOAT'}),
    'force_object': (['common', 'force_object'], {'vel_img': (_H4, _3D, RW)}, {'scalar_tx': _3D},
                     {'dims': 'IVEC3', 'origin': 'IVEC3', 'type': 'INT', 'center': 'VEC3',
                      'axis': 'VEC3', 'push': 'FLOAT', 'twist': 'FLOAT', 'repel': 'FLOAT', 'ring': 'FLOAT',
                      'radius': 'FLOAT', 'falloff': 'FLOAT', 'noise_freq': 'FLOAT', 'noise_speed': 'FLOAT',
                      'seed': 'FLOAT', 'chaos': 'FLOAT', 'mask': 'FLOAT', 'h': 'FLOAT', 'power_law': 'INT',
                      'min_distance': 'FLOAT', 'speed_limit': 'FLOAT', 'dt': 'FLOAT', 'time': 'FLOAT'}),
    'divergence': (['common', 'boundary', 'divergence'], {'out_img': (_R32, _3D, W), 'p_img': (_R32, _3D, RW)},
                   {'vel_tx': _3D, 'scalar_tx': _3D, 'solid_tx': _3D, 'solid_vel_tx': _3D},
                   _BC | {'h': 'FLOAT', 'expansion': 'FLOAT', 'keep': 'FLOAT'}),
    'smooth': (['common', 'boundary', 'smooth'], {'p_img': (_R32, _3D, RW)},
               {'rhs_tx': _3D, 'solid_tx': _3D}, _BC | {'color': 'INT'}),
    'restrict': (['common', 'boundary', 'restrict'], {'out_img': (_R32, _3D, W)},
                 {'p_tx': _3D, 'rhs_tx': _3D, 'solid_tx': _3D}, _BC, (4, 4, 4)),
    'prolong': (['common', 'prolong'], {'p_img': (_R32, _3D, RW)}, {'coarse_tx': _3D, 'weight_tx': _3D},
                {'dims': 'IVEC3', 'has_solid': 'INT'}),
    'project': (['common', 'boundary', 'project'], {'vel_img': (_H4, _3D, RW)},
                {'p_tx': _3D, 'solid_tx': _3D, 'solid_vel_tx': _3D}, _BC),
    'tiles': (['tiles'], {'out_img': ('R16F', _3D, W)}, {'scalar_tx': _3D}, {'dims': 'IVEC3'}, (4, 4, 4)),
    'tiles_dilate': (['tiles_dilate'], {'out_img': ('R16F', _3D, W)}, {'src_tx': _3D},
                     {'dims': 'IVEC3'}, (4, 4, 4)),
    'light': (['common', 'burning', 'flame_color', 'light'], {'out_img': (_H4, _3D, W)},
              {'scalar_tx': _3D, 'tile_tx': _3D},
              FLAME | {'dims': 'IVEC3', 'h': 'FLOAT', 'density': 'FLOAT', 'shadow': 'FLOAT',
                       'shadow_steps': 'INT', 'fire_light': 'FLOAT', 'light_count': 'INT',
                       'light_pos': ('VEC4', 4), 'light_col': ('VEC4', 4)}, (4, 4, 4)),
    'raymarch': (['burning', 'flame_color', 'raymarch'],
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
