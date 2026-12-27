"""Sparks for the render engines: thin glowing streaks along the path of every spark.

One mesh holds an edge per spark and frame, a bake therefore needs no files and no add-on. Geometry nodes keep the edges
of the current frame and give them a thickness."""
import bpy
import numpy as np

from .lights import assign

TAG = "pyroflux_sparks"
PREFIX = "PyroFlux "
GAIN = 12.0  # brightness compared with the surface of a hot flame
ALWAYS = -1.0  # frame of the sparks of a running simulation


def read(solver, shutter):
    """[n, 7]: world position of head and tail, and the heat 0..1. `shutter`: exposure time [s]."""
    data = solver.read_sparks()
    if not len(data):
        return np.zeros((0, 7), dtype=np.float32)
    to_world = np.array(solver.grid.to_world, dtype=np.float32)
    turn = np.array(solver.grid.to_world.to_quaternion().to_matrix(), dtype=np.float32)
    head = data[:, :3] @ to_world[:3, :3].T + to_world[:3, 3]
    return np.hstack((head, head - data[:, 4:7] @ turn.T * shutter, data[:, 3:4]))


def _fill(mesh, states, frames):
    """Write the results of `read` into the mesh, one per frame."""
    data = np.concatenate(states) if states else np.zeros((0, 7), dtype=np.float32)
    count = len(data)
    mesh.clear_geometry()
    if count:
        mesh.vertices.add(2 * count)
        mesh.vertices.foreach_set('co', data[:, :6].ravel())
        mesh.edges.add(count)
        mesh.edges.foreach_set('vertices', np.arange(2 * count, dtype=np.int32))
        for name, values in (('heat', data[:, 6]), ('frame', np.repeat(np.float32(frames), [len(s) for s in states]))):
            mesh.attributes.new(name, 'FLOAT', 'POINT').data.foreach_set('value', np.repeat(values, 2).astype(np.float32))
        # The head is thick, the tail runs out.
        mesh.attributes.new('thickness', 'FLOAT', 'POINT').data.foreach_set(
            'value', (data[:, 6:7] ** 0.5 * np.array((1.0, 0.25), dtype=np.float32)).ravel())
    mesh.update()


def _group(material):
    tree = bpy.data.node_groups.new(PREFIX + "Sparks", 'GeometryNodeTree')
    tree.interface.new_socket("Geometry", in_out='INPUT', socket_type='NodeSocketGeometry')
    tree.interface.new_socket("Geometry", in_out='OUTPUT', socket_type='NodeSocketGeometry')

    def node(kind, x, y, **attrs):
        n = tree.nodes.new(kind)
        n.location = (x, y)
        for key, value in attrs.items():
            setattr(n, key, value)
        return n

    def attribute(name, x, y):
        n = node('GeometryNodeInputNamedAttribute', x, y, data_type='FLOAT')
        n.inputs['Name'].default_value = name
        return n.outputs['Attribute']

    link = tree.links.new
    given = node('NodeGroupInput', -800, 200)
    frame = attribute('frame', -800, -100)
    other = node('FunctionNodeCompare', -500, -100, data_type='FLOAT', operation='NOT_EQUAL')
    link(frame, other.inputs['A'])
    link(node('GeometryNodeInputSceneTime', -800, -300).outputs['Frame'], other.inputs['B'])
    other.inputs['Epsilon'].default_value = 0.5
    baked = node('FunctionNodeCompare', -500, -320, data_type='FLOAT', operation='GREATER_THAN')
    link(frame, baked.inputs['A'])
    baked.inputs['B'].default_value = 0.5 * ALWAYS
    hidden = node('FunctionNodeBooleanMath', -300, -150, operation='AND')
    link(other.outputs[0], hidden.inputs[0])
    link(baked.outputs[0], hidden.inputs[1])
    keep = node('GeometryNodeDeleteGeometry', -100, 200)
    link(given.outputs[0], keep.inputs['Geometry'])
    link(hidden.outputs[0], keep.inputs['Selection'])
    curve = node('GeometryNodeMeshToCurve', 100, 200)
    link(keep.outputs[0], curve.inputs['Mesh'])
    radius = node('ShaderNodeMath', 100, -50, operation='MULTIPLY')
    link(attribute('thickness', -100, -100), radius.inputs[0])
    radius.name = PREFIX + "Spark Radius"
    ring = node('GeometryNodeCurvePrimitiveCircle', 100, -250)  # curves of a mesh object are invisible in Cycles
    ring.inputs['Resolution'].default_value = 5
    ring.inputs['Radius'].default_value = 1.0
    thick = node('GeometryNodeCurveToMesh', 300, 200)
    link(curve.outputs[0], thick.inputs['Curve'])
    link(ring.outputs[0], thick.inputs['Profile Curve'])
    link(radius.outputs[0], thick.inputs['Scale'])
    look = node('GeometryNodeSetMaterial', 500, 200)
    link(thick.outputs[0], look.inputs['Geometry'])
    look.name = PREFIX + "Spark Material"
    look.inputs['Material'].default_value = material
    link(look.outputs[0], node('NodeGroupOutput', 700, 200).inputs[0])
    return tree


def _material(name):
    mat = bpy.data.materials.new(name)
    tree = mat.node_tree
    tree.nodes.clear()
    heat = tree.nodes.new('ShaderNodeAttribute')
    heat.attribute_name = 'heat'
    heat.location = (-600, 0)
    color = tree.nodes.new('ShaderNodeMix')
    color.data_type, color.name, color.location = 'RGBA', PREFIX + "Spark Color", (-400, 150)
    strength = tree.nodes.new('ShaderNodeMath')
    strength.operation, strength.name, strength.location = 'MULTIPLY', PREFIX + "Spark Glow", (-400, -150)
    light = tree.nodes.new('ShaderNodeEmission')
    light.location = (-150, 0)
    out = tree.nodes.new('ShaderNodeOutputMaterial')
    out.location = (50, 0)
    tree.links.new(heat.outputs['Fac'], color.inputs['Factor'])
    tree.links.new(heat.outputs['Fac'], strength.inputs[0])
    tree.links.new(next(s for s in color.outputs if s.identifier == 'Result_Color'), light.inputs['Color'])
    tree.links.new(strength.outputs[0], light.inputs['Strength'])
    tree.links.new(light.outputs[0], out.inputs['Surface'])
    return mat


def _object(domain):
    props = domain.pyroflux.domain
    ob = props.spark_object
    if ob is None or not ob.users_collection:
        ob = bpy.data.objects.new(f"{domain.name} Sparks", _mesh(domain))
        ob[TAG] = True
        ob.pyroflux.role = 'IGNORE'
        ob.hide_select = True
        # Tiny bright objects only add noise to the light. The lamps carry the light of the fire.
        ob.visible_diffuse = ob.visible_shadow = ob.visible_volume_scatter = False
        collection = domain.users_collection[0] if domain.users_collection else bpy.context.scene.collection
        collection.objects.link(ob)
        modifier = ob.modifiers.new("Sparks", 'NODES')
        modifier.node_group = _group(_material(f"{domain.name} Sparks"))
        props.spark_object = ob
    return ob


def _mesh(domain):
    mesh = bpy.data.meshes.new(f"{domain.name} Sparks")
    mesh[TAG] = True
    return mesh


def _node(ob, name):
    """Node of the geometry nodes, None if the user has removed it. Inputs of the modifier differ between versions."""
    modifier = next((m for m in ob.modifiers if m.type == 'NODES' and m.node_group is not None), None)
    return modifier.node_group.nodes.get(PREFIX + name) if modifier is not None else None


def show(domain, state):
    """The sparks of a running simulation, None removes them."""
    props = domain.pyroflux.domain
    if state is None or not len(state):
        if props.spark_object is None:
            return
        state = np.zeros((0, 7), dtype=np.float32)
    ob = _object(domain)
    if ob.data == props.spark_bake:
        ob.data = _mesh(domain)
    if len(state) or len(ob.data.vertices):
        _fill(ob.data, [state], [ALWAYS])


def bake(domain, states, start):
    """Keep the sparks of all frames in one mesh."""
    props = domain.pyroflux.domain
    old, props.spark_bake = props.spark_bake, None
    if any(len(s) for s in states):
        props.spark_bake = _mesh(domain)
        _fill(props.spark_bake, states, range(start, start + len(states)))
        _object(domain)
    show_bake(domain)
    if old is not None and old.users == 0:
        bpy.data.meshes.remove(old)


def show_bake(domain):
    """Use the baked sparks again after a live simulation."""
    props = domain.pyroflux.domain
    ob = props.spark_object
    if ob is None:
        return
    if props.spark_bake is None:
        show(domain, None)
    elif ob.data != props.spark_bake:
        old, ob.data = ob.data, props.spark_bake
        if old.users == 0:
            bpy.data.meshes.remove(old)


def sync(domain, v):
    """Copy width, colour and brightness from the settings."""
    ob = domain.pyroflux.domain.spark_object
    if ob is None:
        return
    radius, look = _node(ob, "Spark Radius"), _node(ob, "Spark Material")
    if radius is not None:
        assign(radius.inputs[1], 'default_value', 0.5 * v.spark_width)
    mat = look.inputs['Material'].default_value if look is not None else None
    if mat is None or not mat.is_editable:
        return
    assign(mat, 'diffuse_color', (*v.flame_high, 1.0))  # Solid view
    color, glow = (mat.node_tree.nodes.get(PREFIX + n) for n in ("Spark Color", "Spark Glow"))
    if color is not None:
        for key, value in (('A_Color', v.flame_mid), ('B_Color', v.flame_high)):
            assign(next(s for s in color.inputs if s.identifier == key), 'default_value', (*value, 1.0))
    if glow is not None:
        assign(glow.inputs[1], 'default_value', GAIN * v.flame_intensity / max(v.flame_opacity, 1.0))
