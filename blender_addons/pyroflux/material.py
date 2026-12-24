"""Volume object and material that carry the simulation into EEVEE, Cycles and Workbench.

The node setup computes the same colours as core/glsl/flame_color.glsl."""
import os

import bpy

from . import snapshot

PREFIX = "PyroFlux "
WORKBENCH_HIDDEN = 1e-5  # Solid view shows the coloured preview instead of the grey volume


def _build(mat):
    tree = mat.node_tree
    tree.nodes.clear()

    def node(kind, name, x, y, **attrs):
        n = tree.nodes.new(kind)
        n.name = n.label = PREFIX + name
        n.location = (x, y)
        for k, v in attrs.items():
            setattr(n, k, v)
        return n

    def math(name, x, y, a, b, operation='MULTIPLY'):
        n = node('ShaderNodeMath', name, x, y, operation=operation)
        tree.links.new(a, n.inputs[0])
        if isinstance(b, bpy.types.NodeSocket):
            tree.links.new(b, n.inputs[1])
        else:
            n.inputs[1].default_value = b
        return n.outputs[0]

    link = tree.links.new
    smoke = node('ShaderNodeAttribute', "Smoke", -1000, 300, attribute_name='density').outputs['Fac']
    flame = node('ShaderNodeAttribute', "Flame", -1000, -500, attribute_name='flame').outputs['Fac']
    temp = node('ShaderNodeAttribute', "Temperature", -1000, -100, attribute_name='temperature').outputs['Fac']
    remap = node('ShaderNodeMapRange', "Range", -750, -100)
    link(temp, remap.inputs['Value'])
    ramp = node('ShaderNodeValToRGB', "Fire Color", -500, 0)
    ramp.color_ramp.interpolation = 'EASE'
    ramp.color_ramp.elements.new(0.5)
    link(remap.outputs[0], ramp.inputs[0])
    black = node('ShaderNodeBlackbody', "Blackbody", -500, -260)
    link(math("Blackbody Scale", -750, -350, temp, 1.0), black.inputs[0])
    mix = node('ShaderNodeMix', "Use Blackbody", -200, -50, data_type='RGBA')
    link(ramp.outputs['Color'], next(s for s in mix.inputs if s.identifier == 'A_Color'))
    link(black.outputs[0], next(s for s in mix.inputs if s.identifier == 'B_Color'))
    # brightness: 0.15 + 0.85 t for the gradient, t for the black body
    gain = node('ShaderNodeMapRange', "Gain", -500, -500)
    link(remap.outputs[0], gain.inputs['Value'])
    glow = math("Glow", -200, -400, gain.outputs[0], flame)
    volume = node('ShaderNodeVolumePrincipled', "Volume", 250, 0)
    # The attributes are wired explicitly, the built-in density attribute would multiply twice.
    volume.inputs['Density Attribute'].default_value = ""
    link(math("Density", -200, 300, smoke, 1.0), volume.inputs['Density'])
    link(math("Intensity", 0, -400, glow, 1.0), volume.inputs['Emission Strength'])
    link(next(s for s in mix.outputs if s.identifier == 'Result_Color'), volume.inputs['Emission Color'])
    link(volume.outputs['Volume'], node('ShaderNodeOutputMaterial', "Output", 550, 0).inputs['Volume'])


def _set(holder, name, value):
    """Write only real changes, every write restarts a progressive render."""
    old = getattr(holder, name)
    if hasattr(old, '__len__'):
        if any(abs(a - b) > 1e-6 for a, b in zip(old, value)):
            setattr(holder, name, value)
    elif abs(old - value) > 1e-6 * max(1.0, abs(value)):
        setattr(holder, name, value)


def ensure_material(volume):
    mat = next((m for m in volume.materials if m is not None and m.get("pyroflux")), None)
    if mat is None:
        mat = bpy.data.materials.new(f"{volume.name} Fire")
        mat["pyroflux"] = True
        _build(mat)
        volume.materials.append(mat)
    return mat


def sync(domain, values=None):
    """Copy the shading settings into the material. Nodes added or removed by the user are respected."""
    ob = domain.pyroflux.domain.volume
    if ob is None or ob.type != 'VOLUME' or not ob.data.is_editable:
        return
    mat = next((m for m in ob.data.materials if m is not None and m.get("pyroflux")), None)
    if mat is None or not mat.is_editable:
        return
    v = values or snapshot.settings(domain)
    get = mat.node_tree.nodes.get
    black = float(v.use_blackbody)
    for name, socket, value in (("Density", 1, v.density), ("Intensity", 1, v.flame_intensity),
                                ("Blackbody Scale", 1, v.blackbody_scale), ("Use Blackbody", 'Factor', black),
                                ("Range", 'From Min', v.flame_temp[0]),
                                ("Range", 'From Max', max(v.flame_temp[1], v.flame_temp[0] + 1.0)),
                                ("Gain", 'To Min', 0.15 * (1.0 - black)), ("Volume", 'Color', (*v.smoke_color, 1.0))):
        node = get(PREFIX + name)
        if node is not None:
            _set(node.inputs[socket], 'default_value', value)
    ramp = get(PREFIX + "Fire Color")
    if ramp is not None and len(ramp.color_ramp.elements) == 3:
        for element, color in zip(ramp.color_ramp.elements, (v.flame_low, v.flame_mid, v.flame_high)):
            _set(element, 'color', (*color, 1.0))


def sync_all():
    for scene in bpy.data.scenes:
        for ob in scene.objects:
            if ob.pyroflux.role == 'DOMAIN' and ob.pyroflux.domain.volume is not None:
                sync(ob)


def ensure_volume(domain):
    """The volume object of a domain, created on demand with its material."""
    props = domain.pyroflux.domain
    ob = props.volume
    if ob is None or not ob.users_collection:
        data = bpy.data.volumes.new(f"{domain.name} Volume")
        data.display.density = WORKBENCH_HIDDEN
        data.display.wireframe_type = 'NONE'
        ob = bpy.data.objects.new(data.name, data)
        ob.hide_select = True
        collection = domain.users_collection[0] if domain.users_collection else bpy.context.scene.collection
        collection.objects.link(ob)
        props.volume = ob
    ensure_material(ob.data)
    sync(domain)
    return ob


def show_file(domain, path):
    """Show a single VDB file, the current state of a running simulation."""
    vol = ensure_volume(domain).data
    if vol.is_sequence:
        vol.is_sequence = False
    vol.filepath = path


def show_bake(domain):
    """Show the baked sequence. False when there is none."""
    props = domain.pyroflux.domain
    if not props.baked_file or not os.path.exists(bpy.path.abspath(props.baked_file)):
        return False
    vol = ensure_volume(domain).data
    vol.filepath = props.baked_file
    vol.is_sequence = props.baked_frames > 1
    vol.frame_start = props.baked_start
    vol.frame_duration = props.baked_frames
    vol.frame_offset = props.baked_start - 1  # Blender counts files from 1 at `frame_start`
    vol.sequence_mode = 'CLIP'
    return True
