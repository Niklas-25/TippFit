"""Volume object and material that carry the simulation into EEVEE, Cycles and Workbench.

The node setup computes the same colours as core/glsl/flame_color.glsl."""
import os

import bpy

from . import lights, snapshot, sparks

PREFIX = "PyroFlux "
VERSION = 3  # of the node setup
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
    glow = math("Glow", -200, -400, math("Contrast", -500, -500, remap.outputs[0], 2.5, 'POWER'), flame)
    volume = node('ShaderNodeVolumePrincipled', "Volume", 250, 0)
    # The attributes are wired explicitly, the built-in density attribute would multiply twice.
    volume.inputs['Density Attribute'].default_value = ""
    link(math("Density", -200, 300, smoke, 1.0), volume.inputs['Density'])
    link(math("Intensity", 0, -400, glow, 1.0), volume.inputs['Emission Strength'])
    link(next(s for s in mix.outputs if s.identifier == 'Result_Color'), volume.inputs['Emission Color'])
    _add_fuel(tree)
    _add_switch(tree)
    link(volume.outputs['Volume'], node('ShaderNodeOutputMaterial', "Output", 550, 0).inputs['Volume'])


def _add_fuel(tree):
    """The blue light of the burning fuel: colour * glow + fuel colour * burning fuel."""
    volume, glow, intensity = (tree.nodes.get(PREFIX + n) for n in ("Volume", "Glow", "Intensity"))
    if None in (volume, glow, intensity) or not volume.inputs['Emission Color'].links:
        return
    x, y = volume.location.x - 250, volume.location.y - 250

    def node(kind, name, dx, dy, **attrs):
        n = tree.nodes.new(kind)
        n.name = n.label = PREFIX + name
        n.location = (x + dx, y + dy)
        for key, value in attrs.items():
            setattr(n, key, value)
        return n

    fire = node('ShaderNodeVectorMath', "Fire Light", -400, 100, operation='SCALE')
    tree.links.new(volume.inputs['Emission Color'].links[0].from_socket, fire.inputs[0])
    tree.links.new(glow.outputs[0], fire.inputs['Scale'])
    burning = node('ShaderNodeAttribute', "Burning", -1000, -700, attribute_name='burning')
    amount = node('ShaderNodeMath', "Fuel Glow", -700, -700, operation='MULTIPLY')
    tree.links.new(burning.outputs['Fac'], amount.inputs[0])
    color = node('ShaderNodeRGB', "Fuel Color", -700, -900)
    fuel = node('ShaderNodeVectorMath', "Fuel Light", -400, -700, operation='SCALE')
    tree.links.new(color.outputs[0], fuel.inputs[0])
    tree.links.new(amount.outputs[0], fuel.inputs['Scale'])
    total = node('ShaderNodeVectorMath', "Light", -200, 100, operation='ADD')
    tree.links.new(fire.outputs[0], total.inputs[0])
    tree.links.new(fuel.outputs[0], total.inputs[1])
    tree.links.new(total.outputs[0], volume.inputs['Emission Color'])
    # What glows absorbs. The smoke colour is only for the smoke, soot in a flame is black.
    density = tree.nodes.get(PREFIX + "Density")
    flame = tree.nodes.get(PREFIX + "Flame")
    if density is not None and flame is not None:
        opacity = node('ShaderNodeMath', "Flame Opacity", -400, 500, operation='MULTIPLY')
        tree.links.new(flame.outputs['Fac'], opacity.inputs[0])
        both = node('ShaderNodeMath', "Extinction", -200, 550, operation='ADD')
        tree.links.new(density.outputs[0], both.inputs[0])
        tree.links.new(opacity.outputs[0], both.inputs[1])
        part = node('ShaderNodeMath', "Smoke Part", -200, 380, operation='DIVIDE')
        tree.links.new(density.outputs[0], part.inputs[0])
        tree.links.new(both.outputs[0], part.inputs[1])
        smoke = node('ShaderNodeVectorMath', "Smoke Color", 0, 380, operation='SCALE')
        smoke.inputs[0].default_value = volume.inputs['Color'].default_value[:3]
        tree.links.new(part.outputs[0], smoke.inputs['Scale'])
        tree.links.new(smoke.outputs[0], volume.inputs['Color'])
        tree.links.new(both.outputs[0], volume.inputs['Density'])
    for l in list(intensity.inputs[0].links):
        tree.links.remove(l)
    intensity.inputs[0].default_value = 1.0


def _add_contrast(tree):
    """Older versions glowed with 0.15 + 0.85 t."""
    gain = tree.nodes.get(PREFIX + "Gain")
    if gain is None or not gain.inputs['Value'].links:
        return
    power = tree.nodes.new('ShaderNodeMath')
    power.operation = 'POWER'
    power.name = power.label = PREFIX + "Contrast"
    power.location = gain.location
    tree.links.new(gain.inputs['Value'].links[0].from_socket, power.inputs[0])
    for l in list(gain.outputs[0].links):
        tree.links.new(power.outputs[0], l.to_socket)
    tree.nodes.remove(gain)


def _add_switch(tree):
    """Place for the switch that hides the light of the volume from the surfaces that the lamps light, see _hide."""
    volume = tree.nodes.get(PREFIX + "Volume")
    links = volume.inputs['Emission Strength'].links if volume is not None else ()
    if not links:
        return
    source = links[0].from_socket
    x, y = volume.location.x - 250, volume.location.y - 650

    def node(kind, name, dx, dy, **attrs):
        n = tree.nodes.new(kind)
        n.name = n.label = PREFIX + name
        n.location = (x + dx, y + dy)
        for key, value in attrs.items():
            setattr(n, key, value)
        return n

    seen = node('ShaderNodeMath', "Lamps", 0, 0, operation='MULTIPLY_ADD')  # 1 - use * diffuse
    seen.inputs[0].default_value, seen.inputs[1].default_value, seen.inputs[2].default_value = 0.0, 0.0, 1.0
    out = node('ShaderNodeMath', "Visible Light", 0, 200, operation='MULTIPLY')
    tree.links.new(source, out.inputs[0])
    tree.links.new(seen.outputs[0], out.inputs[1])
    tree.links.new(out.outputs[0], volume.inputs['Emission Strength'])


def _hide(tree, use):
    """Add the Light Path node while lamps replace the light of the volume, and take it away otherwise.

    Its mere presence makes Cycles search for the densest spot again on every ray instead of using its octree. That
    doubles to quadruples the render time, even when the result is not used."""
    rays, seen = tree.nodes.get(PREFIX + "Rays"), tree.nodes.get(PREFIX + "Lamps")
    if seen is None or use == (rays is not None):
        return
    if not use:
        tree.nodes.remove(rays)
        return
    rays = tree.nodes.new('ShaderNodeLightPath')
    rays.name = rays.label = PREFIX + "Rays"
    rays.location = seen.location.x - 200, seen.location.y
    tree.links.new(rays.outputs['Is Diffuse Ray'], seen.inputs[0])


def ensure_material(volume):
    mat = next((m for m in volume.materials if m is not None and m.get("pyroflux")), None)
    if mat is None:
        mat = bpy.data.materials.new(f"{volume.name} Fire")
        mat["pyroflux"] = VERSION
        _build(mat)
        volume.materials.append(mat)
    _upgrade(mat)
    return mat


def _upgrade(mat):
    """Give the material of an older version the nodes that it does not have yet."""
    if mat["pyroflux"] >= VERSION or not mat.is_editable:
        return
    if mat["pyroflux"] < 2:
        _add_switch(mat.node_tree)
    _add_contrast(mat.node_tree)
    _add_fuel(mat.node_tree)
    mat["pyroflux"] = VERSION


def sync(domain, values=None):
    """Copy the shading settings into the material. Nodes added or removed by the user are respected."""
    v = values or snapshot.settings(domain)
    sparks.sync(domain, v)
    ob = domain.pyroflux.domain.volume
    if ob is None or ob.type != 'VOLUME' or not ob.data.is_editable:
        return
    mat = next((m for m in ob.data.materials if m is not None and m.get("pyroflux")), None)
    if mat is None or not mat.is_editable:
        return
    _upgrade(mat)
    lights.sync(domain, v)
    lamps = domain.pyroflux.domain.lamps
    use = v.use_lamps and lamps is not None and len(lamps.objects) > 0
    _hide(mat.node_tree, use)
    get = mat.node_tree.nodes.get
    black = float(v.use_blackbody)
    for name, socket, value in (("Density", 1, v.density), ("Intensity", 1, v.flame_intensity),
                                ("Blackbody Scale", 1, v.blackbody_scale), ("Use Blackbody", 'Factor', black), ("Lamps", 1, -float(use)),
                                ("Range", 'From Min', v.flame_temp[0]),
                                ("Range", 'From Max', max(v.flame_temp[1], v.flame_temp[0] + 1.0)),
                                ("Contrast", 1, v.glow_contrast),
                                ("Fuel Glow", 1, v.fuel_glow), ("Flame Opacity", 1, v.flame_opacity),
                                ("Smoke Color", 0, v.smoke_color)):
        node = get(PREFIX + name)
        if node is not None:
            lights.assign(node.inputs[socket], 'default_value', value)
    fuel = get(PREFIX + "Fuel Color")
    if fuel is not None:
        lights.assign(fuel.outputs[0], 'default_value', (*v.fuel_color, 1.0))
    ramp = get(PREFIX + "Fire Color")
    if ramp is not None and len(ramp.color_ramp.elements) == 3:
        for element, color in zip(ramp.color_ramp.elements, (v.flame_low, v.flame_mid, v.flame_high)):
            lights.assign(element, 'color', (*color, 1.0))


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


def show_file(domain, path, lamps=(), glowing=None):
    """Show a single VDB file, its light and its sparks (see sparks.read), the current state of a running simulation."""
    vol = ensure_volume(domain).data
    if vol.is_sequence:
        vol.is_sequence = False
    vol.filepath = path
    lights.show(domain, lamps)
    sparks.show(domain, glowing)
    sync(domain)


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
    lights.show_bake(domain)
    sparks.show_bake(domain)
    sync(domain)
    return True
