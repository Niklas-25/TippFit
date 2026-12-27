"""Blender properties. Names match core.params, so values are copied by name (see snapshot.fill).

The node classes in nodes.py reuse these definitions."""
import bpy
from bpy.props import (BoolProperty, BoolVectorProperty, EnumProperty, FloatProperty,
                       FloatVectorProperty, IntProperty, PointerProperty, StringProperty)

from .core.params import RenderParams, SimParams

_S, _R = SimParams(), RenderParams()


def _f(name, default, lo=0.0, hi=1e4, soft=None, desc="", **kw):
    return FloatProperty(name=name, default=default, min=lo, max=hi, soft_max=soft if soft is not None else hi,
                         description=desc, **kw)


def _fade(name, default):
    return _f(name, default, hi=1.0, desc="Fraction lost per second", subtype='FACTOR')


def sync_materials(_self=None, _context=None):
    """Shading changed: update the volume materials, so all renderers follow at once."""
    from . import material
    material.sync_all()


def _look(name, default, **kw):
    return _f(name, default, update=sync_materials, **kw)


def _color(name, default, **kw):
    return FloatVectorProperty(name=name, default=default, min=0.0, max=1.0, subtype='COLOR',
                               update=sync_materials, **kw)


def _is_tree(_self, tree):
    return tree.bl_idname == 'PyroFluxNodeTree'


def _is_volume(_self, ob):
    return ob.type == 'VOLUME'


class PYROFLUX_PG_domain(bpy.types.PropertyGroup):
    node_tree: PointerProperty(name="Node Tree", type=bpy.types.NodeTree, poll=_is_tree, update=sync_materials,
                               description="Connected nodes replace the settings of the domain")
    # Domain
    resolution: IntProperty(name="Resolution", default=96, min=16, max=1024, soft_max=512, step=16,
                            description="Voxels along the longest side of the domain")
    playback: EnumProperty(name="Playback", default='LIVE', items=(
        ('LIVE', "Live", "Simulate continuously, independent of the timeline"),
        ('TIMELINE', "Timeline", "Simulate along with the timeline, restart at the first frame")))
    start_frame: IntProperty(name="Start Frame", default=0, min=0, options=set(),
                             description="The simulation starts at this frame, there is nothing before. For Timeline and "
                                         "bakes. 0 starts with the scene. Keyframe Emit of an emitter to light it later")
    collide: EnumProperty(name="Collisions", default='ALL', items=(
        ('ALL', "All Objects", "Every visible surface in the domain is an obstacle. "
         "Set the role of single objects to Ignore to leave them out"),
        ('ROLE', "Colliders Only", "Only objects with the role Collider")))
    field_strength: _f("Blender Fields", 1.0, lo=-100.0, hi=100.0, soft=2.0,
                       desc="Influence of Blender's own force fields. 0 ignores them")
    time_scale: _f("Time Scale", _S.time_scale, hi=4.0)
    substeps: IntProperty(name="Substeps", default=_S.substeps, min=1, max=8,
                          description="Raise for fast motion. A voxel can travel 7 voxels per substep")
    advection: EnumProperty(name="Smoke Advection", default=_S.advection, items=(
        ('FAST', "Linear", "Fast, soft"), ('SHARP', "MacCormack", "Keeps small details")))
    vel_advection: EnumProperty(name="Velocity Advection", default=_S.vel_advection, items=(
        ('FAST', "Linear", "Fast, loses small vortices"), ('SHARP', "MacCormack", "Keeps vortices alive longer")))
    cycles: IntProperty(name="Multigrid Cycles", default=_S.cycles, min=1, max=10,
                        description="V-cycles of the pressure solver")
    smooth_iterations: IntProperty(name="Smoothing", default=_S.smooth_iterations, min=1, max=10,
                                   description="Red-black Gauss-Seidel iterations per multigrid level")
    reuse_pressure: BoolProperty(name="Reuse Solution", default=_S.reuse_pressure,
                                 description="Start from the last pressure. Turn off for explosions")
    closed_lo: BoolVectorProperty(name="Closed -X -Y -Z", size=3, default=[bool(v) for v in _S.closed_lo])
    closed_hi: BoolVectorProperty(name="Closed +X +Y +Z", size=3, default=[bool(v) for v in _S.closed_hi])
    # Forces
    gravity: _f("Gravity", _S.gravity, lo=-100.0, soft=20.0)
    buoyancy: _f("Buoyancy", _S.buoyancy, lo=-10.0, soft=3.0, desc="Lift, as a fraction of gravity per 1000 K")
    weight: _f("Smoke Weight", _S.weight, lo=-10.0, soft=2.0, desc="Fraction of gravity per unit of smoke")
    vorticity: _f("Vorticity", _S.vorticity, soft=30.0, desc="Amplifies small vortices. High values in thin jets can cause grid patterns")
    turbulence: _f("Turbulence", _S.turbulence, soft=30.0, desc="Noise force inside smoke and fire [m/s²]")
    turbulence_scale: _f("Turbulence Scale", _S.turbulence_scale, lo=0.01, soft=5.0, subtype='DISTANCE')
    turbulence_speed: _f("Turbulence Speed", _S.turbulence_speed, soft=5.0)
    shredding: _f("Shredding", _S.shredding, soft=20.0, desc="Tears flames into tongues [m/s²]")
    shred_temp: _f("Shredding Threshold", _S.shred_temp, soft=4000.0, desc="[K]")
    damping: _f("Damping", _S.damping, soft=5.0)
    # Combustion
    ignition: _f("Ignition Temperature", _S.ignition, soft=3000.0, desc="[K]")
    needs_air: _f("Needs Air", _S.needs_air, hi=1.0, subtype='FACTOR', desc="1 burns only where fuel mixes with air, in thin sheets with a dark core. 0 brings its own air, like in explosives")
    mixing: _f("Mixing", _S.mixing, soft=50.0, desc="How fast heat, fuel and flame mix with the air [cm²/s]. About 0.5 for candles, more for large fires")
    blue_base: _f("Blue Base", _S.blue_base, hi=1.0, subtype='FACTOR', desc="Delays the glowing soot, so that fresh fuel burns blue at first")
    absorption: _f("Self Absorption", _S.absorption, soft=20.0, desc="[1/m] Thick flames keep their heat inside, only the surface cools and turns dark. 0: every part cools alike")
    radiation: _f("Radiation", _S.radiation, soft=3.0, desc="Cooling by the glow, much faster for hot flames. Gives tips an orange and red colour")
    burn_rate: _f("Burn Rate", _S.burn_rate, soft=20.0, desc="How fast fuel is used up [1/s]")
    heat: _f("Heat Gain", _S.heat, soft=5000.0, desc="Temperature gained per unit of fuel [K]")
    flame_gain: _f("Flame Gain", _S.flame_gain, soft=5.0)
    burn_smoke: _f("Generated Smoke", _S.burn_smoke, soft=2.0, desc="Smoke per unit of burnt fuel")
    extinction: _f("Extinction Temperature", _S.extinction, soft=3000.0, desc="Flame below turns to smoke [K]")
    soot: _f("Extinction Smoke", _S.soot, soft=3.0, desc="Smoke per unit of extinguished flame")
    blast: _f("Blast", _S.blast, soft=30.0, desc="Gas from burnt fuel, which drives explosions. The fire ball grows to 1 + Blast × Fuel times the space the fuel took")
    expansion: _f("Expansion", _S.expansion, lo=-50.0, soft=6.0, desc="Pressure released by the combustion. High values fill the domain with fire")
    # Dissipation
    smoke_fade: _fade("Smoke", _S.smoke_fade)
    temperature_fade: _fade("Temperature", _S.temperature_fade)
    fuel_fade: _fade("Fuel", _S.fuel_fade)
    flame_fade: _fade("Flame", _S.flame_fade)
    smoke_loss: _f("Smoke Loss", _S.smoke_loss, soft=1.0, desc="Amount subtracted per second")
    fuel_loss: _f("Fuel Loss", _S.fuel_loss, soft=1.0, desc="Amount subtracted per second")
    flame_loss: _f("Flame Loss", _S.flame_loss, soft=1.0, desc="Amount subtracted per second")
    # Sparks
    sparks: IntProperty(name="Count", default=_S.sparks, min=0, max=1 << 20, soft_max=65536)
    spark_rate: _f("Birth Rate", _S.spark_rate, soft=10.0)
    spark_life: _f("Lifetime", _S.spark_life, lo=0.05, soft=10.0, subtype='TIME_ABSOLUTE')
    spark_speed: _f("Speed", _S.spark_speed, soft=10.0)
    spark_drag: _f("Drag", _S.spark_drag, soft=20.0)
    spark_gravity: _f("Gravity", _S.spark_gravity, lo=-50.0, soft=10.0)
    # Shading
    density: _look("Smoke Density", _R.density, soft=100.0)
    smoke_color: _color("Smoke Color", _R.smoke_color)
    ambient: _color("Ambient", _R.ambient)
    shadow: _f("Shadow", _R.shadow, soft=3.0)
    shadow_steps: IntProperty(name="Shadow Steps", default=_R.shadow_steps, min=4, max=128)
    unlit: BoolProperty(name="Unlit", description="Skip lighting for more speed", default=False)
    use_blackbody: BoolProperty(name="Blackbody", default=False, description="Physical flame colour",
                                update=sync_materials)
    blackbody_scale: _look("Blackbody Scale", _R.blackbody_scale, lo=0.1, soft=4.0)
    flame_low: _color("Cool", _R.flame_low)
    flame_mid: _color("Middle", _R.flame_mid)
    flame_high: _color("Hot", _R.flame_high)
    flame_opacity: _look("Flame Opacity", _R.flame_opacity, soft=200.0, desc="Glowing soot hides what is behind it, this gives flames depth and sharp sheets [1/m]. Small flames need more")
    glow_contrast: _look("Glow Contrast", _R.glow_contrast, soft=6.0, desc="How much brighter hot soot glows than cool soot")
    fuel_glow: _look("Fuel Glow", _R.fuel_glow, soft=0.1, desc="Light of the burning fuel itself, blue around a wick. Hidden where soot glows")
    fuel_color: _color("Fuel", _R.fuel_color)
    flame_temp: FloatVectorProperty(name="Temperature Range", size=2, default=_R.flame_temp, min=0.0, max=1e4,
                                    description="Temperatures mapped to the first and last colour [K]",
                                    update=sync_materials)
    flame_intensity: _look("Flame Intensity", _R.flame_intensity, soft=1000.0)
    fire_light: _f("Smoke Glow", _R.fire_light, soft=10.0, desc="How strongly fire lights the smoke in the preview")
    light_from: EnumProperty(name="Light From", default='AUTO', update=sync_materials, items=(
        ('AUTO', "Automatic", "The flame itself. Lamps for flames below half a metre, which rays would rarely find, "
                              "for EEVEE and for another Light Strength than 1"),
        ('FLAME', "Flame", "Cycles traces the light of the glowing volume. Exact and fast"),
        ('LAMPS', "Lamps", "Lamps with the power, colour and place of the simulated flames. Less noise from tiny "
                           "flames, but slow to render")))
    fire_lamps: IntProperty(name="Light Detail", default=192, min=1, max=512, soft_max=256,
                            description="Lamps the flame is split into, for Light From Lamps. More follow its shape more closely")
    light_strength: _look("Light Strength", 1.0, soft=4.0,
                          desc="1 is as bright as the visible flame, other values are artistic and need lamps")
    exposure: _f("Exposure", _R.exposure, soft=8.0, desc="Brightness of the preview in Solid view and of image exports")
    step_size: _f("Step Size", _R.step_size, lo=0.25, hi=8.0, desc="Raymarching step [voxels]")
    spark_size: _f("Preview Size", _R.spark_size, lo=1.0, hi=64.0, soft=12.0, desc="Size of the sparks in Solid view [px]")
    spark_width: FloatProperty(name="Width", default=0.002, min=0.0, soft_max=0.05, precision=4, subtype='DISTANCE',
                               description="Thickness of the glowing streaks in the renderers", update=sync_materials)
    spark_trail: _f("Trail", 0.5, soft=2.0, desc="Length of the streaks, as the exposure time in frames")
    viewport_scale: _f("Viewport Resolution", 0.6, lo=0.1, hi=1.0, subtype='FACTOR')
    render_sync: BoolProperty(
        name="Feed Renderers", default=True,
        description="Hand the running simulation to EEVEE, Cycles and Workbench as a real volume object")
    render_scale: EnumProperty(name="Detail", default='FULL', items=(
        ('FULL', "Full", "Every voxel"), ('HALF', "Half", "An eighth of the data, for fluent Rendered views")))
    target_fps: IntProperty(name="Target Rate", default=30, min=5, max=240,
                            description="Frames per second Auto-Tune aims for")
    # Output
    output: StringProperty(name="Output", subtype='DIR_PATH', default="//pyroflux/",
                           options={'ANIMATABLE', 'PATH_SUPPORTS_BLEND_RELATIVE'})
    frame_start: IntProperty(name="Start", default=1, min=0)
    frame_end: IntProperty(name="End", default=100, min=0)
    frame_step: IntProperty(name="Step", default=1, min=1, description="Write every n-th frame")
    vdb_temperature: BoolProperty(name="Temperature", default=True)
    vdb_flame: BoolProperty(name="Flame", default=True)
    vdb_fuel: BoolProperty(name="Fuel", default=False)
    vdb_sparks: BoolProperty(name="Sparks", default=True, description="Keep the sparks in the file as glowing streaks")
    vdb_velocity: BoolProperty(name="Velocity", default=False, description="Needed for motion blur in Cycles")
    vdb_threshold: _f("Threshold", 0.002, hi=1.0, desc="Voxels below are not stored")
    image_format: EnumProperty(name="Format", default='PNG', items=(
        ('PNG', "PNG", "8 bit, display colours, straight alpha"),
        ('OPEN_EXR', "OpenEXR", "Scene linear, premultiplied alpha")))
    render_pass: EnumProperty(name="Pass", default='COMBINED', items=(
        ('COMBINED', "Combined", ""), ('SMOKE', "Smoke", "Smoke lit by lamps only"),
        ('EMISSIVE', "Emissive", "Flames only")))
    flipbook_columns: IntProperty(name="Columns", default=8, min=1, max=64)
    flipbook_rows: IntProperty(name="Rows", default=8, min=1, max=64)
    flipbook_size: IntProperty(name="Flipbook Size", default=2048, min=64, max=16384,
                               description="Width of the whole flipbook [px]")
    volume: PointerProperty(name="Volume", type=bpy.types.Object, poll=_is_volume,
                            description="Shows the simulation in all renderers")
    lamps: PointerProperty(name="Lamps", type=bpy.types.Collection, description="Lamps that follow the fire")
    lamp_action: PointerProperty(type=bpy.types.Action, options={'HIDDEN'})
    lamp_key: StringProperty(options={'HIDDEN'})
    spark_object: PointerProperty(type=bpy.types.Object, options={'HIDDEN'})
    spark_bake: PointerProperty(type=bpy.types.Mesh, options={'HIDDEN'})
    baked_file: StringProperty(options={'HIDDEN'})
    baked_start: IntProperty(options={'HIDDEN'})
    baked_frames: IntProperty(options={'HIDDEN'})


class PYROFLUX_PG_emitter(bpy.types.PropertyGroup):
    smoke: _f("Smoke", 0.2, hi=16.0, soft=2.0)
    temperature: _f("Temperature", 1500.0, hi=16000.0, soft=4000.0, desc="[K]")
    fuel: _f("Fuel", 0.8, hi=16.0, soft=3.0)
    mode: EnumProperty(name="Mode", default='REPLACE', items=(
        ('REPLACE', "Replace", "Fill the shape up to these values"),
        ('ADD', "Add", "Add these values every second"),
        ('CLAMPED', "Add Clamped", "Add every second, up to the limit")))
    limit: _f("Limit", 1.0, hi=16.0)
    pressure: _f("Pressure", 0.0, lo=-200.0, hi=200.0, soft=30.0, desc="Extra push, positive blows and negative sucks [1/s]. Explosions do not need it, see Blast")
    core: _f("Hot Core", 1.0, lo=0.05, hi=1.0, subtype='FACTOR', desc="Part of the shape that gets the temperature. Below 1 the core ignites the cold fuel around it")
    use_velocity: BoolProperty(name="Set Velocity", default=False)
    velocity: FloatVectorProperty(name="Velocity", default=(0.0, 0.0, 1.0), subtype='VELOCITY',
                                  description="Initial velocity along the axes of the emitter")
    inherit: _f("Velocity Transfer", 0.0, hi=4.0, soft=1.0, desc="How much of the object motion is transferred")
    softness: _f("Emission Gradient", 1.0, hi=32.0, soft=8.0, desc="Soft edge [voxels]")
    noise: _f("Noise", 0.4, hi=2.0, soft=1.0, desc="Breaks up the shape")
    noise_scale: _f("Noise Scale", 0.25, lo=0.01, soft=5.0, subtype='DISTANCE')
    surface: _f("Surface Only", 0.0, soft=0.5, subtype='DISTANCE',
                desc="Thickness of the burning layer on the surface. 0 fills the whole shape")
    solid: BoolProperty(name="Also Obstacle", default=False,
                        description="The object burns on its surface and blocks the flow")
    emit: BoolProperty(name="Emit", default=True, description="Keyframe this to light the fire and to put it out. "
                                                              "Delay and bursts count from the moment it is switched on")
    start: FloatProperty(name="Delay", default=0.0, min=0.0, subtype='TIME_ABSOLUTE',
                         description="Time between switching on and the first emission")
    burst_duration: _f("Burst Duration", 1.0, lo=0.01, hi=1e5, soft=10.0, subtype='TIME_ABSOLUTE')
    burst_pause: _f("Time Between Bursts", 0.0, hi=1e5, soft=10.0, subtype='TIME_ABSOLUTE',
                    desc="0 emits continuously")


class PYROFLUX_PG_force(bpy.types.PropertyGroup):
    kind: EnumProperty(name="Type", default='LINE', items=(
        ('LINE', "Line", "Push along, twist around and repel from the Z axis"),
        ('POINT', "Point", "Repel from or attract to a point"),
        ('TOROIDAL', "Toroidal", "Roll through and around a ring"),
        ('NOISE', "Noise", "Animated turbulence"),
        ('DRAG', "Drag", "Slow the flow down"),
        ('WIND', "Wind", "Pull the flow towards a constant velocity along Z")))
    push: _f("Push", 5.0, lo=-1000.0, hi=1000.0, soft=50.0)
    twist: _f("Twist", 0.0, lo=-1000.0, hi=1000.0, soft=50.0)
    repel: _f("Repel", 0.0, lo=-1000.0, hi=1000.0, soft=50.0, desc="Negative values attract")
    ring: _f("Ring Radius", 0.5, lo=0.01, soft=10.0, subtype='DISTANCE')
    radius: _f("Falloff Distance", 0.0, soft=20.0, desc="0 affects the whole domain", subtype='DISTANCE')
    falloff: _f("Falloff Exponent", 1.0, lo=0.05, hi=8.0)
    noise_scale: _f("Noise Scale", 0.5, lo=0.01, soft=10.0, subtype='DISTANCE')
    noise_speed: _f("Noise Speed", 1.0, soft=10.0)
    seed: IntProperty(name="Seed", default=0, min=0, max=996)
    chaos: _f("Chaos", 0.0, hi=4.0, soft=1.0, desc="Varies the strength in space and time")
    mask: _f("Only in Smoke", 1.0, hi=1.0, subtype='FACTOR',
             desc="1 moves smoke and fire, 0 all of the air. Pure attraction of all air has no visible effect")
    speed_limit: _f("Speed Limit", 5.0, soft=30.0, desc="Fastest flow the force can cause [m/s]. 0 is unlimited")


class PYROFLUX_PG_object(bpy.types.PropertyGroup):
    role: EnumProperty(name="Role", default='NONE', items=(
        ('NONE', "Automatic", "Obstacle, as long as the domain collides with all objects"),
        ('DOMAIN', "Domain", "Bounds of a simulation"),
        ('EMITTER', "Emitter", "Emits smoke, heat and fuel"),
        ('COLLIDER', "Collider", "Obstacle for the flow"),
        ('FORCE', "Force", "Accelerates the flow"),
        ('IGNORE', "Ignore", "Not part of the simulation")))
    enabled: BoolProperty(name="Enabled", default=True)
    shape: EnumProperty(name="Shape", default='AUTO', items=(
        ('AUTO', "Automatic", "Mesh for mesh objects, sphere otherwise"),
        ('MESH', "Mesh", "Closed surface of the object, deformation included"),
        ('SPHERE', "Sphere", ""), ('BOX', "Box", ""), ('CYLINDER', "Cylinder", ""),
        ('CONE', "Cone", ""), ('TORUS', "Torus", "")))
    surface: EnumProperty(name="Inside", default='AUTO', items=(
        ('AUTO', "Automatic", "Hollow when the domain or an emitter is inside, solid otherwise"),
        ('SOLID', "Solid", "The inside is filled"),
        ('HOLLOW', "Hollow", "Only the surface blocks the flow, for rooms and vessels")))
    domain: PointerProperty(type=PYROFLUX_PG_domain)
    emitter: PointerProperty(type=PYROFLUX_PG_emitter)
    force: PointerProperty(type=PYROFLUX_PG_force)


_classes = (PYROFLUX_PG_domain, PYROFLUX_PG_emitter, PYROFLUX_PG_force, PYROFLUX_PG_object)


def register():
    for cls in _classes:
        bpy.utils.register_class(cls)
    bpy.types.Object.pyroflux = PointerProperty(type=PYROFLUX_PG_object, override={'LIBRARY_OVERRIDABLE'})


def unregister():
    del bpy.types.Object.pyroflux
    for cls in reversed(_classes):
        bpy.utils.unregister_class(cls)
