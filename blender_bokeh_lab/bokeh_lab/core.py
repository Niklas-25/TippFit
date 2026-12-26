# SPDX-License-Identifier: GPL-3.0-or-later
"""Connects the OSL camera shader with a Blender camera.

All lens parameters live in ``camera.cycles_custom``, the container Cycles itself
uses for shader parameters. They can be keyframed and driven, and the compiled
shader is stored inside the camera. Files therefore render correctly on machines
that do not have this add-on, e.g. on a render farm.
"""

import ast
import functools
import os
import re

import bpy

SHADER_FILE = os.path.join(os.path.dirname(__file__), "shader", "bokeh_lab.osl")
TEXT_NAME = "bokeh_lab.osl"
# Marker that identifies cameras using this shader.
MARKER = "cats_eye_compensation"

# Shader parameter -> camera property it drives.
DRIVEN = {"focal_length": "lens", "shift_x": "shift_x", "shift_y": "shift_y"}
MANAGED = {"light_count", "lights_a", "lights_b", "light_gains"}
# Belong to the shot, not to the lens: presets leave them alone.
SHOT_PARAMS = {"focal_length", "shift_x", "shift_y", "output_mode", "flare_samples"}

class ShaderError(RuntimeError):
    pass


def shader_source():
    with open(SHADER_FILE, encoding="utf-8") as file:
        source = file.read()
    if bpy.app.version < (5, 0, 0):
        source = source.replace("#define APERTURE_IN_METERS 0", "#define APERTURE_IN_METERS 1")
    return source


@functools.lru_cache(maxsize=1)
def shader_defaults():
    """Default values of all shader parameters, read from the source.

    Blender 4.5 forgets the defaults when it creates the properties.
    """
    source = shader_source()
    signature = source[source.index("shader bokeh_lab("):source.index("output point position")]
    result = {}
    for kind, name, value in re.findall(
            r"^\s+(int|float|string|color|matrix) (\w+) = (.+?)\s*(?:\[\[.*\]\])?,$",
            signature, re.MULTILINE):
        value = ast.literal_eval(value.replace("color(", "("))
        size = {"color": 3, "matrix": 16}.get(kind, 1)
        if size > 1 and not isinstance(value, tuple):
            value = (value,) * size
        result[name] = value
    return result


def params(cam):
    return cam.cycles_custom


def is_active(cam):
    return (
        cam is not None
        and cam.type == 'CUSTOM'
        and hasattr(cam, "cycles_custom")
        and MARKER in cam.cycles_custom.keys()
    )


def active_camera(context):
    """Camera data of the active object, else of the scene camera."""
    ob = context.object
    if ob is not None and ob.type == 'CAMERA':
        return ob.data
    ob = context.scene.camera
    if ob is not None and ob.type == 'CAMERA':
        return ob.data
    return None


def camera_object(context, cam):
    for ob in (context.object, context.scene.camera):
        if ob is not None and ob.data == cam:
            return ob
    return next((ob for ob in context.scene.objects if ob.data == cam), None)


def _text_block():
    source = shader_source()
    text = next(
        (t for t in bpy.data.texts if t.name.startswith(TEXT_NAME) and t.library is None), None)
    if text is None:
        text = bpy.data.texts.new(TEXT_NAME)
    if text.as_string().rstrip() != source.rstrip():
        text.clear()
        text.write(source)
    return text


def compile_shader(cam):
    """(Re)compile the shader, existing parameter values are kept."""
    from cycles import osl

    messages = []
    cam.type = 'CUSTOM'
    cam.custom_mode = 'INTERNAL'
    cam.custom_shader = _text_block()
    ok = osl.update_custom_camera_shader(cam, lambda kind, message: messages.append(message))
    if not ok:
        raise ShaderError("; ".join(messages) or "Unknown error")
    _repair_ui(cam)


def _repair_ui(cam):
    """Work around gaps in how Blender creates the properties."""
    custom = params(cam)
    if bpy.app.version < (5, 0, 0):
        # Defaults and units are missing.
        for name, value in shader_defaults().items():
            if name not in MANAGED and not isinstance(value, str):
                custom.id_properties_ui(name).update(default=value)
        subtypes = {"radians": 'ANGLE', "mm": 'DISTANCE_CAMERA'}
        for name, unit in re.findall(r"float (\w+) = .*string units = \"(\w+)\"", shader_source()):
            custom.id_properties_ui(name).update(subtype=subtypes[unit])
    # Menu items get lost with every update that does not contain them, so they
    # have to come last and together with the description.
    for name, options in re.findall(r"int (\w+) = .*string options = \"(.+?)\"", shader_source()):
        items = []
        for option in options.split("|"):
            label, index = option.split(":")
            items.append((index, label, ""))
        manager = custom.id_properties_ui(name)
        manager.update(items=items, description=manager.as_dict().get("description", ""))


def enable(cam):
    first_time = MARKER not in cam.cycles_custom.keys()
    values = {name: getattr(cam, prop) for name, prop in DRIVEN.items()}
    previous = cam.type
    try:
        compile_shader(cam)
    except Exception:
        cam.type = previous
        raise
    if previous != 'CUSTOM':
        cam["bokeh_lab_previous_type"] = previous
    set_params(cam, values)
    if previous != 'CUSTOM':
        _move_animation(cam, to_shader=True)
    if first_time:
        # An iris without depth of field shows nothing.
        cam.dof.use_dof = True
    _drive_camera(cam)
    cam.update_tag()


def disable(cam):
    for name, prop in DRIVEN.items():
        cam.driver_remove(prop)
        setattr(cam, prop, params(cam).get(name, getattr(cam, prop)))
    _move_animation(cam, to_shader=False)
    cam.type = cam.pop("bokeh_lab_previous_type", 'PERSP')


def _curves(cam):
    """Animation and driver curves of the camera."""
    data = cam.animation_data
    if data is None:
        return
    yield from data.drivers
    action = data.action
    if action is None:
        return
    if hasattr(action, "fcurves"):
        yield from action.fcurves
        return
    # Since 5.0 the curves are stored per slot.
    for layer in action.layers:
        for strip in layer.strips:
            bag = strip.channelbag(data.action_slot) if data.action_slot else None
            if bag is not None:
                yield from bag.fcurves


def _move_animation(cam, to_shader):
    """Move keyframes and drivers of e.g. an animated zoom between camera and shader."""
    for name, prop in DRIVEN.items():
        source, target = prop, 'cycles_custom["%s"]' % name
        if not to_shader:
            source, target = target, source
        for curve in [c for c in _curves(cam) if c.data_path == source]:
            curve.data_path = target


def _drive_camera(cam):
    # The opposite direction (camera drives shader) is a dependency cycle because
    # Blender evaluates all camera settings as one node.
    for name, prop in DRIVEN.items():
        cam.driver_remove(prop)
        curve = cam.driver_add(prop)
        var = curve.driver.variables.new()
        var.name = "f"
        var.targets[0].id_type = 'CAMERA'
        var.targets[0].id = cam
        var.targets[0].data_path = 'cycles_custom["%s"]' % name
        curve.driver.expression = "f"


def default(name):
    return shader_defaults()[name]


def get(cam, name):
    value = params(cam)[name]
    return tuple(value) if hasattr(value, "__len__") and not isinstance(value, str) else value


def set_params(cam, values):
    custom = params(cam)
    for name, value in values.items():
        if name not in custom.keys():
            continue
        # Keep the ID property type, Cycles ignores parameters of the wrong type.
        current = custom[name]
        if isinstance(value, (tuple, list)):
            custom[name] = [float(v) for v in value]
        else:
            custom[name] = type(current)(value)
    cam.update_tag()


def lens_param_names(cam):
    return [n for n in params(cam).keys() if n not in MANAGED and n not in SHOT_PARAMS]


def lens_values(cam):
    """Parameters that differ from the defaults, ready to be stored as JSON."""
    result = {}
    for name in lens_param_names(cam):
        value = get(cam, name)
        reference = default(name)
        if isinstance(value, tuple):
            same = all(abs(a - b) < 1e-6 for a, b in zip(value, reference))
            value = list(value)
        elif isinstance(value, float):
            same = abs(value - reference) < 1e-6
        else:
            same = value == reference
        if not same:
            result[name] = value
    return result


def reset(cam):
    set_params(cam, {name: default(name) for name in lens_param_names(cam)})


def apply_lens(cam, values):
    """Change the look only. Focal length, aperture and focus belong to the camera."""
    reset(cam)
    set_params(cam, values)


def focus_distance(cam, camera_ob=None):
    ob = cam.dof.focus_object
    if ob is None or camera_ob is None:
        return cam.dof.focus_distance
    matrix = camera_ob.matrix_world.normalized().inverted()
    return abs((matrix @ ob.matrix_world.translation).z)


def background_blur(cam, camera_ob=None):
    """Diameter of a very distant point of light relative to the image width."""
    distance = focus_distance(cam, camera_ob)
    if not cam.dof.use_dof or distance <= 0.0:
        return 0.0
    focal = get(cam, "focal_length") * 1e-3
    return focal * focal / (cam.dof.aperture_fstop * distance) / (cam.sensor_width * 1e-3)


def device_problem(context):
    """Message if the current settings cannot render the custom camera."""
    scene = context.scene
    if scene.render.engine != 'CYCLES':
        return "Bokeh Lab only works with Cycles"
    if scene.cycles.device == 'GPU':
        addon = context.preferences.addons.get("cycles")
        kind = addon.preferences.compute_device_type if addon else 'NONE'
        if kind not in {'NONE', 'OPTIX'}:
            return "GPU rendering of custom cameras needs OptiX. Use OptiX or the CPU"
    return None


@bpy.app.handlers.persistent
def on_load(_dummy=None):
    """Recompile after switching between Blender versions with another aperture unit."""
    source = None
    for cam in bpy.data.cameras:
        if not is_active(cam) or cam.library is not None or cam.custom_shader is None:
            continue
        if not cam.custom_shader.name.startswith(TEXT_NAME):
            continue
        source = source or shader_source()
        if cam.custom_shader.as_string().rstrip() != source.rstrip():
            try:
                compile_shader(cam)
            except Exception as ex:
                print("Bokeh Lab: could not update the shader of", cam.name, "-", ex)


def register():
    bpy.app.handlers.load_post.append(on_load)


def unregister():
    if on_load in bpy.app.handlers.load_post:
        bpy.app.handlers.load_post.remove(on_load)
