"""Preset values. Keys match the property names in props.py."""

PRESETS = {
    'CAMPFIRE': {
        'label': "Campfire", 'description': "Small, lively fire with sparks", 'icon': 'LIGHT_HEMI',
        'size': (1.6, 1.6, 2.4),
        'domain': {'vorticity': 8.0, 'turbulence': 6.0, 'turbulence_scale': 0.35, 'buoyancy': 0.55,
                   'burn_rate': 3.0, 'flame_fade': 0.85, 'temperature_fade': 0.75, 'soot': 0.15,
                   'burn_smoke': 0.02, 'expansion': 0.6, 'shredding': 2.0, 'sparks': 2048,
                   'flame_intensity': 22.0, 'density': 8.0},
        'emitter': {'shape': 'SPHERE', 'smoke': 0.0, 'temperature': 1300.0, 'fuel': 0.55, 'noise': 0.55,
                    'noise_scale': 0.15},
        'emitter_size': (0.3, 0.3, 0.1), 'emitter_height': 0.12,
    },
    'TORCH': {
        'label': "Torch", 'description': "Directed gas flame", 'icon': 'LIGHT_SPOT',
        'size': (1.2, 1.2, 2.4),
        'domain': {'vorticity': 3.0, 'turbulence': 45.0, 'turbulence_scale': 0.18, 'turbulence_speed': 4.0,
                   'buoyancy': 0.6, 'burn_rate': 6.0, 'heat': 1600.0, 'flame_fade': 0.97,
                   'temperature_fade': 0.93, 'soot': 0.02, 'burn_smoke': 0.0, 'expansion': 1.5, 'substeps': 2,
                   'flame_intensity': 45.0, 'density': 6.0},
        'emitter': {'shape': 'CYLINDER', 'smoke': 0.0, 'temperature': 1500.0, 'fuel': 0.9,
                    'use_velocity': True, 'velocity': (0.0, 0.0, 4.0), 'noise': 0.5, 'noise_scale': 0.06},
        'emitter_size': (0.08, 0.08, 0.08), 'emitter_height': 0.12,
    },
    'EXPLOSION': {
        'label': "Explosion", 'description': "Single burst with a rolling fireball", 'icon': 'LIGHT_POINT',
        'size': (6.0, 6.0, 6.0),
        'domain': {'vorticity': 14.0, 'turbulence': 25.0, 'turbulence_scale': 0.6, 'turbulence_speed': 2.0,
                   'buoyancy': 0.5, 'burn_rate': 3.0, 'flame_fade': 0.85, 'temperature_fade': 0.65,
                   'extinction': 950.0, 'soot': 1.5, 'burn_smoke': 0.35, 'expansion': 1.2, 'substeps': 2,
                   'damping': 0.6, 'reuse_pressure': False, 'cycles': 3, 'sparks': 4096, 'spark_speed': 4.0,
                   'spark_life': 1.2, 'flame_intensity': 9.0, 'flame_temp': (900.0, 3000.0), 'density': 7.0,
                   'smoke_color': (0.3, 0.28, 0.27), 'smoke_fade': 0.05, 'fire_light': 1.0},
        'emitter': {'shape': 'SPHERE', 'smoke': 0.4, 'temperature': 2000.0, 'fuel': 1.8, 'pressure': 8.0,
                    'noise': 0.9, 'noise_scale': 0.35, 'burst_duration': 0.12, 'burst_pause': 1000.0},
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


KEEP = {'resolution', 'playback', 'collide', 'render_sync', 'render_scale', 'target_fps', 'viewport_scale', 'frame_start', 'frame_end', 'frame_step',
        'flipbook_columns', 'flipbook_rows', 'image_format', 'render_pass', 'output', 'enabled'}
