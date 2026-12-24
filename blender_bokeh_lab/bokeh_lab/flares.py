# SPDX-License-Identifier: GPL-3.0-or-later
"""Light sources that create lens flares.

The shader needs to know where the lights are to aim rays at them. Drivers copy
position and size, so animated lights work without handlers and on render farms.

Lamps are invisible to camera rays in Cycles. They get a small emissive proxy with the
same brightness that only the camera can see. As a side effect, lamps
now show up as bokeh balls.
"""

import math

import bpy

from . import core

MAX_SOURCES = 8
PROXY_SUFFIX = " Flare"


def _light_strength_expression(light, radius_value):
    """Driver expression for the radiance of the proxy, 'e' is the light energy."""
    if light.type == 'SUN':
        return "e*%.8g" % (1.0 / (math.pi * radius_value ** 2))
    if light.type == 'AREA':
        return "e*%.8g" % (1.0 / (math.pi * radius_value))
    return "e*%.8g" % (1.0 / (4.0 * math.pi ** 2 * radius_value ** 2))


def _single_prop(driver, name, id_type, id_block, path):
    var = driver.variables.new()
    var.name = name
    var.targets[0].id_type = id_type
    var.targets[0].id = id_block
    var.targets[0].data_path = path


def _proxy_material(light, radiance_scale, one_sided):
    mat = bpy.data.materials.new(light.name + PROXY_SUFFIX)
    if bpy.app.version < (5, 0, 0):
        mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    out = tree.nodes.new("ShaderNodeOutputMaterial")
    emission = tree.nodes.new("ShaderNodeEmission")
    emission.location.x = -200
    tree.links.new(emission.outputs[0], out.inputs[0])

    if one_sided:
        geometry = tree.nodes.new("ShaderNodeNewGeometry")
        geometry.location.x = -600
        math_node = tree.nodes.new("ShaderNodeMath")
        math_node.location.x = -400
        math_node.operation = 'MULTIPLY_ADD'
        tree.links.new(geometry.outputs["Backfacing"], math_node.inputs[0])
        tree.links.new(math_node.outputs[0], emission.inputs["Strength"])
        # strength = energy - backfacing * energy
        targets = ((math_node.inputs[1], "-"), (math_node.inputs[2], ""))
    else:
        targets = ((emission.inputs["Strength"], ""),)

    expression = _light_strength_expression(light, radiance_scale)
    has_exposure = hasattr(light, "exposure")
    for socket, sign in targets:
        driver = socket.driver_add("default_value").driver
        _single_prop(driver, "e", 'LIGHT', light, "energy")
        driver.expression = sign + expression
        if has_exposure:
            _single_prop(driver, "x", 'LIGHT', light, "exposure")
            driver.expression = sign + expression + "*pow(2,x)"
    for i in range(3):
        driver = emission.inputs["Color"].driver_add("default_value", i).driver
        _single_prop(driver, "c", 'LIGHT', light, "color[%d]" % i)
        driver.expression = "c"
    return mat


def _sphere_mesh(name, radius):
    import bmesh
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=3, radius=radius)
    for face in bm.faces:
        face.smooth = True
    bm.to_mesh(mesh)
    bm.free()
    return mesh


def _panel_mesh(name, light):
    import bmesh
    sx = light.size
    sy = light.size_y if light.shape in {'RECTANGLE', 'ELLIPSE'} else light.size
    round_shape = light.shape in {'DISK', 'ELLIPSE'}
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    count = 48 if round_shape else 4
    verts = []
    for i in range(count):
        a = 2.0 * math.pi * (i + 0.5) / count
        if round_shape:
            co = (0.5 * sx * math.cos(a), 0.5 * sy * math.sin(a), 0.0)
        else:
            co = (math.copysign(0.5 * sx, math.cos(a)), math.copysign(0.5 * sy, math.sin(a)), 0.0)
        verts.append(bm.verts.new(co))
    # Area lights emit along -Z.
    bm.faces.new(reversed(verts))
    bm.to_mesh(mesh)
    bm.free()
    area = sx * sy * (math.pi / 4.0 if round_shape else 1.0)
    return mesh, area


def find_proxy(light_ob):
    return next((c for c in light_ob.children if c.get("bokeh_lab_proxy")), None)


def create_proxy(light_ob, clip_end, collection):
    existing = find_proxy(light_ob)
    if existing is not None:
        return existing
    light = light_ob.data
    name = light_ob.name + PROXY_SUFFIX
    location = (0.0, 0.0, 0.0)

    if light.type == 'SUN':
        distance = 0.8 * clip_end
        angular_radius = max(math.tan(0.5 * light.angle), 0.002)
        mesh = _sphere_mesh(name, distance * angular_radius)
        area = sum(face.area for face in mesh.polygons)
        mat = _proxy_material(light, math.sqrt(area / (4.0 * math.pi)) / distance, False)
        # A sun shines along -Z, so the sun disc is on the +Z side.
        location = (0.0, 0.0, distance)
    elif light.type == 'AREA':
        mesh, area = _panel_mesh(name, light)
        mat = _proxy_material(light, area, True)
    else:
        radius = max(light.shadow_soft_size, 0.01)
        mesh = _sphere_mesh(name, radius)
        # The faceted sphere is slightly smaller than a real one.
        area = sum(face.area for face in mesh.polygons)
        mat = _proxy_material(light, math.sqrt(area / (4.0 * math.pi)), False)

    mesh.materials.append(mat)
    proxy = bpy.data.objects.new(name, mesh)
    proxy["bokeh_lab_proxy"] = True
    collection.objects.link(proxy)
    proxy.parent = light_ob
    proxy.location = location
    # Only the camera sees the proxy, the lighting of the scene stays the same.
    for flag in ("visible_diffuse", "visible_glossy", "visible_transmission",
                 "visible_volume_scatter", "visible_shadow"):
        setattr(proxy, flag, False)
    proxy.hide_select = True
    return proxy


def _bounds(ob):
    """Local center and radius of an object."""
    from mathutils import Vector
    corners = [Vector(c) for c in ob.bound_box]
    center = sum(corners, Vector()) / 8.0
    size = [max(c[i] for c in corners) - min(c[i] for c in corners) for i in range(3)]
    scale = ob.matrix_world.to_scale()
    size = sorted(size[i] * abs(scale[i]) for i in range(3))
    # Second largest extent: also fits bars and panels.
    return center, 0.5 * size[1]


def resolve(ob, clip_end, collection):
    """Object that carries the position of the light, and its radius in world units."""
    if ob.type == 'LIGHT':
        ob = create_proxy(ob, clip_end, collection)
        bpy.context.view_layer.update()
    if ob.type == 'EMPTY':
        return ob, ob.empty_display_size * abs(ob.matrix_world.median_scale)

    center, radius = _bounds(ob)
    if center.length * abs(ob.matrix_world.median_scale) > 0.25 * radius:
        # The origin is not inside the light: use an empty at the center.
        name = ob.name + PROXY_SUFFIX + " Center"
        anchor = next((c for c in ob.children if c.get("bokeh_lab_anchor")), None)
        if anchor is None:
            anchor = bpy.data.objects.new(name, None)
            anchor["bokeh_lab_anchor"] = True
            collection.objects.link(anchor)
            anchor.parent = ob
            anchor.hide_select = True
        anchor.location = center
        return anchor, radius
    return ob, radius


def _drive_row(cam, matrix, row, ob, radius):
    path = 'cycles_custom["%s"]' % matrix
    scale = max(abs(ob.matrix_world.median_scale), 1e-9)
    for column, kind in enumerate(('LOC_X', 'LOC_Y', 'LOC_Z', 'SCALE_AVG')):
        driver = cam.driver_add(path, row * 4 + column).driver
        var = driver.variables.new()
        var.name = "v"
        var.type = 'TRANSFORMS'
        var.targets[0].id = ob
        var.targets[0].transform_type = kind
        var.targets[0].transform_space = 'WORLD_SPACE'
        driver.expression = "v" if column < 3 else "v*%.8g" % (radius / scale)


def _clear_drivers(cam):
    if cam.animation_data is None:
        return
    for curve in list(cam.animation_data.drivers):
        if curve.data_path in {'cycles_custom["lights_a"]', 'cycles_custom["lights_b"]'}:
            cam.animation_data.drivers.remove(curve)


def sync_gains(cam):
    if not core.is_active(cam):
        return
    gains = [0.0] * 16
    slot = 0
    for item in cam.bokeh_lab.sources:
        if item.object is not None and slot < MAX_SOURCES:
            gains[slot] = item.gain if item.enabled else 0.0
            slot += 1
    core.set_params(cam, {"light_gains": gains})


def rebuild(cam, context):
    """Write all sources of the camera into the shader."""
    if not core.is_active(cam):
        return
    _clear_drivers(cam)
    core.set_params(cam, {"lights_a": [0.0] * 16, "lights_b": [0.0] * 16})
    context.view_layer.update()
    slot = 0
    for item in cam.bokeh_lab.sources:
        if item.object is None or slot >= MAX_SOURCES:
            continue
        collections = item.object.users_collection
        collection = collections[0] if collections else context.scene.collection
        ob, radius = resolve(item.object, cam.clip_end, collection)
        _drive_row(cam, "lights_a" if slot < 4 else "lights_b", slot % 4, ob, radius)
        slot += 1
    core.set_params(cam, {"light_count": slot})
    sync_gains(cam)


def _delete_helpers(ob):
    """Delete proxy and anchor of a source including their data."""
    for child in list(ob.children):
        if child.get("bokeh_lab_proxy") or child.get("bokeh_lab_anchor"):
            data = child.data
            materials = list(data.materials) if data else []
            bpy.data.objects.remove(child)
            if data is not None and data.users == 0:
                bpy.data.meshes.remove(data)
            for mat in materials:
                if mat is not None and mat.users == 0:
                    bpy.data.materials.remove(mat)


def refresh(cam, context):
    """Create the helpers of all sources of the camera again."""
    objects = {item.object for item in cam.bokeh_lab.sources if item.object is not None}
    # Other cameras may use the same lights, their drivers need the new helpers too.
    cameras = [c for c in bpy.data.cameras
               if c == cam or any(item.object in objects for item in c.bokeh_lab.sources)]
    for ob in objects:
        _delete_helpers(ob)
    for other in cameras:
        rebuild(other, context)


def remove_source(cam, index, context):
    """Remove a source together with helper objects no other camera needs."""
    ob = cam.bokeh_lab.sources[index].object
    cam.bokeh_lab.sources.remove(index)
    if ob is not None:
        used = any(item.object == ob for c in bpy.data.cameras for item in c.bokeh_lab.sources)
        if not used:
            _clear_drivers(cam)
            _delete_helpers(ob)
    rebuild(cam, context)
