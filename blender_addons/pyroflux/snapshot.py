"""Convert the evaluated scene and the node tree into plain core.params containers."""
import dataclasses
import math
from types import SimpleNamespace

import numpy as np
from mathutils import Euler, Matrix, Vector

from . import mesh, nodes
from .core.params import Emitter, Force, Frame, Grid, Light, RenderParams, Shape, SimParams

SOLID_TYPES = {'MESH', 'CURVE', 'SURFACE', 'META', 'FONT'}
MAX_COLLIDERS = 8192
SMALL = 0.5  # [m] diffuse rays rarely hit the flame in a smaller domain
FIELD_TYPES = {'WIND', 'FORCE', 'VORTEX', 'TURBULENCE', 'DRAG', 'HARMONIC', 'CHARGE'}


def fill(target, group):
    """Copy all properties that share a name with a dataclass field."""
    for f in dataclasses.fields(target):
        if hasattr(group, f.name):
            value = getattr(group, f.name)
            setattr(target, f.name, tuple(value) if hasattr(value, '__len__') and not isinstance(value, str) else value)
    return target


def rigid_and_scale(matrix):
    loc, rot, scale = matrix.decompose()
    return Matrix.Translation(loc) @ rot.to_matrix().to_4x4(), scale


def settings(domain, time=0.0):
    """All values of the domain. Connected nodes replace the values stored in the object.

    Read from the original object: Blender writes animated and driven values back to it, and changes made by
    scripts would reach the evaluated copy too late."""
    group = domain.original.pyroflux.domain
    values = {p.identifier: getattr(group, p.identifier) for p in group.bl_rna.properties
              if p.identifier not in {'rna_type', 'name'}}
    values.update(nodes.domain_values(group.node_tree, time))
    values = SimpleNamespace(**values)
    values.use_lamps = use_lamps(domain.original, values)
    return values


def use_lamps(domain, v):
    """True when lamps carry the light of the fire instead of the glowing volume."""
    if v.light_from != 'AUTO':
        return v.light_from == 'LAMPS'
    scene = next(iter(domain.users_scene), None)
    size = 2.0 * domain.empty_display_size * max(abs(s) for s in domain.matrix_world.to_scale())
    return size < SMALL or v.light_strength != 1.0 or (scene is not None and scene.render.engine != 'CYCLES')


def first_frame(scene, domain):
    """The frame at which the simulation starts."""
    return max(scene.frame_start, domain.pyroflux.domain.start_frame)


def domain_grid(ob, resolution=None):
    rigid, scale = rigid_and_scale(ob.matrix_world)
    size = [abs(s) * 2.0 * ob.empty_display_size for s in scale]
    return Grid.fit(rigid, size, resolution or settings(ob).resolution)


def object_shape(ob, uid, history, seen, voxel, fps, kind='AUTO', world=None):
    """Shape of an evaluated object, or None without a usable surface.

    `history` holds matrices and coordinates of the last frame, `seen` collects those of this one."""
    world = (world or ob.matrix_world).copy()
    previous = history.get(uid)
    seen[uid] = world
    rigid, scale = rigid_and_scale(world)
    if kind in {'AUTO', 'MESH'}:
        kind = 'MESH' if ob.type in SOLID_TYPES else 'SPHERE'
    shape = Shape(kind=kind, rigid=rigid)
    if kind == 'MESH':
        raw = mesh.read(ob, seen.setdefault('meshes', {}))
        if raw is None:
            return None
        seen['co', uid] = raw
        # Mirrored objects keep their mirrored triangles: decompose() returns the negative scale.
        shape.mesh, shape.scale = mesh.build(raw, scale, voxel, history.get(('co', uid)), fps)
        if shape.mesh is None:
            return None
        shape.ext = (shape.mesh.hi - shape.mesh.lo) * 0.5 * shape.scale
    else:
        if ob.type == 'EMPTY':
            center = Vector()
            shape.ext = Vector([abs(s) * ob.empty_display_size for s in scale])
        else:
            corners = np.array(ob.bound_box)
            lo, hi = Vector(corners.min(0)), Vector(corners.max(0))
            center = (lo + hi) * 0.5 * scale
            shape.ext = Vector([abs(e) for e in (hi - lo) * 0.5 * scale])
        shape.rigid = rigid @ Matrix.Translation(center)
    if previous is not None:
        shape.motion = previous @ world.inverted_safe()
    return shape


def shape_points(shape):
    """The centre and the six ends of the axes, slightly inside."""
    centre, half = Vector(), shape.ext
    if shape.mesh is not None:
        centre = (shape.mesh.lo + shape.mesh.hi) * 0.5 * shape.scale
        half = (shape.mesh.hi - shape.mesh.lo) * 0.5 * shape.scale
    ends = [centre + Vector([sign * 0.9 * half[i] if i == axis else 0.0 for i in range(3)])
            for axis in range(3) for sign in (-1, 1)]
    return [shape.rigid @ p for p in (centre, *ends)]


def emitter_active(em, time, key, history, seen):
    """`history` keeps the time at which the emitter was switched on, `key` tells emitters apart."""
    if not em.emit:
        seen['on', key] = None
        return False
    on = history.get(('on', key))
    seen['on', key] = on = time if on is None else on
    t = time - on - em.start
    if t < -1e-6:
        return False
    if em.burst_pause <= 0.0:
        return True
    return math.fmod(t + 1e-6, em.burst_duration + em.burst_pause) < em.burst_duration


def make_emitter(shape, values, voxel):
    em = fill(Emitter(shape), values)
    if values.solid:  # the inside is an obstacle, so the fire sits on the surface
        em.surface = max(em.surface, 3.0 * voxel)
    em.velocity = shape.rigid.to_3x3() @ Vector(values.velocity) if em.use_velocity else Vector()
    return em


def blender_field(ob, strength):
    """Force objects for one of Blender's own force fields."""
    f = ob.field
    if f is None or f.type not in FIELD_TYPES or strength == 0.0:
        return []
    rigid = rigid_and_scale(ob.matrix_world)[0]
    power = f.strength * strength
    # Blender's own smoke simulation applies the fields only where there is smoke, too.
    base = Force(mask=1.0, location=rigid.translation.copy(), axis=rigid.to_3x3() @ Vector((0, 0, 1)), push=0.0,
                 power_law=True, falloff=f.falloff_power, seed=f.seed,
                 radius=max(f.distance_max, 1e-3) if f.use_max_distance else 0.0,
                 min_distance=f.distance_min if f.use_min_distance else 0.0,
                 chaos=min(f.noise * 0.5, 1.0), speed_limit=max(abs(power), 1e-3))
    if f.type == 'WIND':
        return [dataclasses.replace(base, kind='FIELD', push=power)]
    if f.type in {'FORCE', 'CHARGE'}:
        return [dataclasses.replace(base, kind='POINT', repel=power)]
    if f.type == 'VORTEX':
        return [dataclasses.replace(base, kind='FIELD', twist=power, repel=-f.inflow * strength)]
    if f.type == 'TURBULENCE':
        return [dataclasses.replace(base, kind='NOISE', push=power, noise_scale=f.size if f.size > 0.0 else 1.0)]
    if f.type == 'DRAG':
        return [dataclasses.replace(base, kind='DRAG', push=max(0.0, f.linear_drag + f.quadratic_drag) * strength)]
    return [dataclasses.replace(base, kind='HARMONIC', push=power),
            dataclasses.replace(base, kind='DRAG', push=max(0.0, f.harmonic_damping) * strength)]


def _overlap(ob, matrix, grid):
    """(touches the domain, contains the whole domain), from the bounding box."""
    to_voxel = grid.to_world.inverted() @ matrix
    corners = np.array([to_voxel @ Vector(c) for c in ob.bound_box])
    lo, hi = corners.min(0), corners.max(0)
    dims = np.array(grid.dims)
    return bool((lo < dims + 2).all() and (hi > -2).all()), bool((lo <= 0.5).all() and (hi >= dims - 0.5).all())


def _is_hollow(mode, shape, contains_domain, sources):
    """Rooms and vessels around the fire collide with their surface, everything else is solid."""
    if mode != 'AUTO':
        return mode == 'HOLLOW'
    if contains_domain:
        return True
    if shape.mesh is None:
        return False
    to_object = shape.rigid.inverted()
    # A wick or a log is in the middle of the fire, too. Only what holds most of an emitter is a room.
    inside = ([mesh.contains(shape.mesh, (to_object @ p) / shape.scale) for p in points] for points in sources)
    return any(found[0] and sum(found) > 3 for found in inside)


def scene_colliders(depsgraph, domain, grid, everything, skip, sources, history, seen, fps):
    """Obstacles: objects with the role, and with `everything` all visible surfaces near the domain."""
    result = []
    for inst in depsgraph.object_instances:
        ob = inst.object
        if ob is None or not inst.show_self:
            continue
        # Instances follow the settings of the object that creates them.
        owner = inst.parent if inst.is_instance and inst.parent is not None else ob
        if inst.is_instance and ob.original == owner.original and ob.original.type != ob.type:
            continue  # the mesh of a curve, text or metaball, which is read from the object itself
        pf, own = owner.original.pyroflux, ob.original.pyroflux
        uid = ob.original.session_uid
        if uid in skip or owner.original.session_uid in skip or ob.original == domain:
            continue
        if 'IGNORE' in {pf.role, own.role} or pf.role in {'DOMAIN', 'FORCE'} or not pf.enabled:
            continue
        if pf.role == 'EMITTER' and not pf.emitter.solid:
            continue
        by_role = pf.role in {'COLLIDER', 'EMITTER'}
        if not by_role and (not everything or ob.type not in SOLID_TYPES or ob.display_type in {'WIRE', 'BOUNDS'}):
            continue
        matrix = inst.matrix_world.copy()
        touches, contains_domain = _overlap(ob, matrix, grid)
        if not touches and ob.type != 'EMPTY':
            seen[uid if not inst.is_instance else (uid, *inst.persistent_id)] = matrix
            continue
        if inst.is_instance:
            uid = (uid, *inst.persistent_id)
        shape = object_shape(ob, uid, history, seen, grid.voxel, fps, pf.shape if by_role else 'AUTO', matrix)
        if shape is None:
            continue
        mode = 'SOLID' if pf.role == 'EMITTER' and pf.surface == 'AUTO' else pf.surface
        shape.hollow = _is_hollow(mode, shape, contains_domain, sources)
        if shape.hollow and not contains_domain and mode == 'AUTO':
            shape.around = ob.name
        result.append(shape)
        if len(result) >= MAX_COLLIDERS:
            break
    return result


def at_rest(colliders):
    """The same colliders without motion."""
    return [dataclasses.replace(s, motion=Matrix(),
                                mesh=dataclasses.replace(s.mesh, velocity=None, key=(*s.mesh.key, 'rest'))
                                if s.mesh is not None and s.mesh.velocity is not None else s.mesh)
            for s in colliders]


def take(scene, depsgraph, domain, time, history, colliders=None):
    """Snapshot of one frame. `history` is updated for the next one.

    `colliders` from an earlier frame are used again when the caller knows that nothing moved."""
    dom = domain.evaluated_get(depsgraph)
    values = settings(domain, time)
    grid = domain_grid(dom, values.resolution)
    fps = scene.render.fps / scene.render.fps_base
    frame = Frame(grid, fill(SimParams(), values), fps=fps)
    frame.sim.closed_lo = tuple(int(v) for v in frame.sim.closed_lo)
    frame.sim.closed_hi = tuple(int(v) for v in frame.sim.closed_hi)
    seen = {}
    graph = nodes.scene_items(domain.pyroflux.domain.node_tree, time)
    floor = grid.to_world @ Matrix.Translation((grid.dims[0] / 2, grid.dims[1] / 2, 0)) @ Matrix.Scale(1 / grid.voxel, 4)
    in_scene = {ob.session_uid for ob in scene.objects}

    def shapes(items):
        """Shapes of shape nodes: (object or None, Shape)."""
        for item in items:
            if item.kind == 'PRIMITIVE':
                local = Matrix.Translation(item.offset) @ Euler(item.angle).to_matrix().to_4x4()
                yield None, Shape(item.shape, floor @ local, Vector(item.size) * 0.5)
                continue
            for orig in item.objects:
                if orig.session_uid in in_scene:
                    ob = orig.evaluated_get(depsgraph)
                    shape = object_shape(ob, orig.session_uid, history, seen, grid.voxel, fps, item.shape)
                    if shape is not None:
                        yield ob, shape

    for em, items in graph.emitters:
        active = emitter_active(em, time, em.name, history, seen)
        for _ob, shape in shapes(items):  # also when inactive: keeps the motion history
            if active:
                frame.emitters.append(make_emitter(shape, em, grid.voxel))
    for values_, ob in graph.forces:
        if ob is not None and ob.session_uid not in in_scene:
            continue
        force = fill(Force(), values_)
        if ob is not None:
            rigid = rigid_and_scale(ob.evaluated_get(depsgraph).matrix_world)[0]
        else:
            rigid = floor @ Matrix.Translation(values_.offset) @ Euler(values_.angle).to_matrix().to_4x4()
        force.location, force.axis = rigid.translation.copy(), rigid.to_3x3() @ Vector((0, 0, 1))
        frame.forces.append(force)
    solid = []
    for hollow, items in graph.colliders:
        for ob, shape in shapes(items):
            touches, contains = _overlap(ob, ob.matrix_world, grid) if ob is not None else (True, False)
            if touches:
                solid.append((hollow, contains, shape))

    controlled = graph.objects  # objects used by nodes do not act on their own
    for orig in scene.objects:
        if orig.session_uid in controlled:
            continue
        ob = orig.evaluated_get(depsgraph)
        pf = orig.pyroflux
        if not pf.enabled or not orig.visible_get() and pf.role == 'NONE':
            history.pop(('on', orig.session_uid), None)
            continue
        if pf.role != 'IGNORE':
            frame.forces += blender_field(ob, values.field_strength)
        if pf.role == 'FORCE':
            rigid = rigid_and_scale(ob.matrix_world)[0]
            force = fill(Force(), pf.force)
            force.location, force.axis = rigid.translation.copy(), rigid.to_3x3() @ Vector((0, 0, 1))
            frame.forces.append(force)
        elif pf.role == 'EMITTER':
            shape = object_shape(ob, orig.session_uid, history, seen, grid.voxel, fps, pf.shape)
            if emitter_active(pf.emitter, time, orig.session_uid, history, seen) and shape is not None:
                frame.emitters.append(make_emitter(shape, pf.emitter, grid.voxel))

    # Burning obstacles are full, only free emitters show that something is hollow.
    sources = [shape_points(e.shape) for e in frame.emitters if not e.solid]
    for hollow, contains, shape in solid:
        shape.hollow = _is_hollow(hollow, shape, contains, sources)
        frame.colliders.append(shape)
    if colliders is not None:
        frame.colliders = colliders
        history.update(seen)
    else:
        frame.colliders += scene_colliders(depsgraph, domain, grid, values.collide == 'ALL', controlled, sources,
                                           history, seen, fps)
        history.clear()
        history.update(seen)
    return frame


def lights(scene, depsgraph):
    """The four strongest lamps. Spot and area lamps are treated as point lights.

    Smoke scatters 1 / (4 pi) of the irradiance per steradian, so that the preview matches the renderers."""
    result = []
    for orig in scene.objects:
        if orig.type != 'LIGHT' or orig.hide_render or orig.get('pyroflux_lamp'):  # the preview has its own glow
            continue
        ob = orig.evaluated_get(depsgraph)
        lamp = ob.data
        if lamp.type == 'SUN':
            vec, power, local = ob.matrix_world.to_3x3() @ Vector((0, 0, 1)), lamp.energy / (4.0 * math.pi), False
        else:
            vec, power, local = ob.matrix_world.translation.copy(), lamp.energy / (16.0 * math.pi ** 2), True
        result.append((power, Light(vec, tuple(c * power for c in lamp.color), local)))
    result.sort(key=lambda item: -item[0])
    if not result:
        return [Light(Vector((0.5, -0.4, 0.8)), (1.0, 0.97, 0.92), False)]
    return [item[1] for item in result[:4]]


def render_params(scene, depsgraph, domain, time=0.0):
    rp = fill(RenderParams(), settings(domain, time))
    rp.lights = lights(scene, depsgraph)
    return rp
