"""Preset values. Keys match the property names in props.py."""

PRESETS = {
    'CAMPFIRE': {
        'label': "Campfire", 'description': "Small, lively fire with sparks", 'icon': 'LIGHT_HEMI',
        'size': (1.6, 1.6, 2.4),
        'domain': {'vorticity': 9.0, 'turbulence': 10.0, 'turbulence_scale': 0.3, 'buoyancy': 0.9,
                   'burn_rate': 5.0, 'needs_air': 0.95, 'mixing': 4.0, 'heat': 4300.0, 'radiation': 0.6,
                   'flame_fade': 0.6, 'temperature_fade': 0.5, 'soot': 0.15, 'burn_smoke': 0.02, 'expansion': 0.6,
                   'shredding': 4.0, 'substeps': 2, 'vel_advection': 'SHARP', 'sparks': 2048,
                   'flame_intensity': 250.0, 'density': 8.0},
        'emitter': {'shape': 'SPHERE', 'smoke': 0.0, 'temperature': 900.0, 'fuel': 0.9, 'noise': 1.2,
                    'noise_scale': 0.16},
        'emitter_size': (0.3, 0.3, 0.1), 'emitter_height': 0.12,
    },
    'CANDLE': {
        'label': "Candle", 'description': "Calm flame in life size, blue around the wick", 'icon': 'LIGHT_SUN',
        'size': (0.05, 0.05, 0.1),
        'domain': {'vorticity': 0.0, 'turbulence': 0.15, 'turbulence_scale': 0.04, 'buoyancy': 0.8, 'burn_rate': 45.0,
                   'needs_air': 1.0, 'mixing': 1.0, 'blue_base': 1.0, 'ignition': 450.0, 'heat': 3800.0,
                   'radiation': 0.03, 'expansion': 2.0, 'extinction': 300.0, 'soot': 0.0, 'burn_smoke': 0.0,
                   'flame_fade': 0.9, 'temperature_fade': 0.9, 'smoke_fade': 0.9, 'damping': 0.0, 'substeps': 6,
                   'sparks': 0, 'fire_lamps': 16, 'flame_temp': (1000.0, 1900.0), 'glow_contrast': 2.0,
                   'flame_opacity': 60.0, 'fuel_glow': 0.035, 'flame_intensity': 6000.0},
        'emitter': {'shape': 'SPHERE', 'smoke': 0.0, 'temperature': 1000.0, 'fuel': 1.0, 'noise': 0.0},
        'emitter_size': (0.005, 0.005, 0.004), 'emitter_height': 0.01,
    },
    'TORCH': {
        'label': "Gas Torch", 'description': "Directed blue flame. More Flame Gain turns it yellow", 'icon': 'LIGHT_SPOT',
        'size': (1.2, 1.2, 2.4),
        'domain': {'vorticity': 3.0, 'turbulence': 22.0, 'turbulence_scale': 0.18, 'turbulence_speed': 4.0,
                   'buoyancy': 0.6, 'burn_rate': 9.0, 'needs_air': 0.3, 'mixing': 4.0, 'blue_base': 1.0,
                   'flame_gain': 0.05, 'heat': 3300.0, 'radiation': 0.4, 'flame_fade': 0.9, 'temperature_fade': 0.8,
                   'soot': 0.02, 'burn_smoke': 0.0, 'expansion': 1.5, 'substeps': 2, 'fuel_glow': 0.12,
                   'flame_intensity': 150.0, 'density': 6.0},
        'emitter': {'shape': 'CYLINDER', 'smoke': 0.0, 'temperature': 1500.0, 'fuel': 0.9,
                    'use_velocity': True, 'velocity': (0.0, 0.0, 5.0), 'noise': 0.2, 'noise_scale': 0.06},
        'emitter_size': (0.08, 0.08, 0.08), 'emitter_height': 0.12,
    },
    'EXPLOSION': {
        'label': "Explosion", 'description': "A cloud of fuel blows up. Its size follows the Fuel of the emitter", 'icon': 'LIGHT_POINT',
        'size': (6.0, 6.0, 6.0),
        'domain': {'vorticity': 18.0, 'turbulence': 50.0, 'turbulence_scale': 0.22, 'turbulence_speed': 2.0,
                   'buoyancy': 0.5, 'burn_rate': 14.0, 'needs_air': 0.5, 'mixing': 40.0, 'blue_base': 0.0,
                   'flame_gain': 1.1, 'heat': 3400.0, 'radiation': 3.2, 'absorption': 8.0, 'flame_fade': 0.25,
                   'temperature_fade': 0.15, 'extinction': 900.0, 'soot': 1.4, 'burn_smoke': 0.45,
                   'blast': 4.0, 'expansion': 0.0, 'substeps': 2, 'vel_advection': 'SHARP',
                   'damping': 0.6, 'reuse_pressure': False, 'cycles': 3, 'sparks': 2048, 'spark_speed': 4.0,
                   'spark_life': 1.2, 'spark_width': 0.008, 'flame_intensity': 130.0,
                   'flame_temp': (950.0, 2500.0), 'flame_opacity': 8.0, 'glow_contrast': 2.6, 'fuel_glow': 0.0015,
                   'density': 10.0, 'smoke_color': (0.14, 0.13, 0.12), 'smoke_fade': 0.05, 'fire_light': 1.0},
        'emitter': {'shape': 'SPHERE', 'smoke': 0.7, 'temperature': 2200.0, 'fuel': 5.0, 'core': 0.8,
                    'noise': 1.8, 'noise_scale': 0.35, 'burst_duration': 0.12, 'burst_pause': 1000.0},
        'emitter_size': (0.7, 0.7, 0.5), 'emitter_height': 0.7,
    },
    'SMOKE': {
        'label': "Smoke Plume", 'description': "Dense rising smoke without fire", 'icon': 'OUTLINER_OB_VOLUME',
        'size': (3.0, 3.0, 5.0),
        'domain': {'vorticity': 7.0, 'turbulence': 3.0, 'turbulence_scale': 0.7, 'buoyancy': 0.8,
                   'temperature_fade': 0.35, 'smoke_fade': 0.05, 'density': 9.0, 'sparks': 0},
        'emitter': {'shape': 'SPHERE', 'smoke': 0.9, 'temperature': 450.0, 'fuel': 0.0, 'noise': 0.5,
                    'noise_scale': 0.3},
        'emitter_size': (0.4, 0.4, 0.25), 'emitter_height': 0.3,
    },
}


def apply(group, values):
    """Reset a property group to its defaults, then set `values`. Pointers and paths are kept."""
    for prop in group.bl_rna.properties:
        if prop.identifier in {'rna_type', 'name'} or prop.is_readonly or prop.type in {'POINTER', 'STRING'} or prop.is_hidden:
            continue
        if prop.identifier not in KEEP:
            group.property_unset(prop.identifier)
    for key, value in values.items():
        setattr(group, key, value)


KEEP = {'resolution', 'playback', 'collide', 'render_sync', 'render_scale', 'target_fps', 'viewport_scale', 'start_frame', 'frame_start', 'frame_end', 'frame_step',
        'flipbook_columns', 'flipbook_rows', 'image_format', 'render_pass', 'output', 'enabled', 'emit'}
