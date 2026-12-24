"""Convert the evaluated scene into plain core.params containers."""
import dataclasses
import math

from mathutils import Matrix, Vector

from .core.params import Emitter, Force, Frame, Grid, Light, RenderParams, Shape, SimParams
from .mesh_sdf import mesh_sdf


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


def domain_grid(ob):
    rigid, scale = rigid_and_scale(ob.matrix_world)
    size = [abs(s) * 2.0 * ob.empty_display_size for s in scale]
    return Grid.fit(rigid, size, ob.pyroflux.domain.resolution)


def object_shape(ob, uid, previous):
    """`previous`: world matrix of the last frame or None."""
    kind = ob.pyroflux.shape
    if kind == 'AUTO':
        kind = 'MESH' if ob.type == 'MESH' else 'SPHERE'
    world = ob.matrix_world.copy()
    rigid, scale = rigid_and_scale(world)
    shape = Shape(kind=kind)
    if kind == 'MESH' and ob.type == 'MESH':
        baked = mesh_sdf(ob, scale, uid)
        if baked is None:
            return None
        shape.sdf_key, shape.sdf, center, shape.ext = baked
    elif ob.type == 'EMPTY':
        shape.kind = 'SPHERE' if kind == 'MESH' else kind
        center = Vector((0, 0, 0))
        shape.ext = Vector([abs(s) * ob.empty_display_size for s in scale])
    else:
        shape.kind = 'SPHERE' if kind == 'MESH' else kind
        corners = [Vector(c) for c in ob.bound_box]
        lo = Vector([min(c[i] for c in corners) for i in range(3)])
        hi = Vector([max(c[i] for c in corners) for i in range(3)])
        center = (lo + hi) * 0.5 * scale
        shape.ext = Vector([abs(e) for e in (hi - lo) * 0.5 * scale])
    shape.rigid = rigid @ Matrix.Translation(center)
    if previous is not None:
        shape.motion = previous @ world.inverted_safe()
    return shape


def emitter_active(em, time):
    t = time - em.start
    if t < -1e-6:
        return False
    if em.burst_pause <= 0.0:
        return True
    return math.fmod(t + 1e-6, em.burst_duration + em.burst_pause) < em.burst_duration


def take(scene, depsgraph, domain, time, matrices):
    """Snapshot of one frame. `matrices` (uid -> world matrix) is updated for the next one."""
    dom = domain.evaluated_get(depsgraph)
    frame = Frame(domain_grid(dom), fill(SimParams(), dom.pyroflux.domain),
                  fps=scene.render.fps / scene.render.fps_base)
    frame.sim.closed_lo = tuple(int(v) for v in frame.sim.closed_lo)
    frame.sim.closed_hi = tuple(int(v) for v in frame.sim.closed_hi)
    seen = {}
    for orig in scene.objects:
        role = orig.pyroflux.role
        if role not in {'EMITTER', 'COLLIDER', 'FORCE'}:
            continue
        ob = orig.evaluated_get(depsgraph)
        pf = ob.pyroflux
        if not pf.enabled:
            continue
        if role == 'FORCE':
            rigid = rigid_and_scale(ob.matrix_world)[0]
            force = fill(Force(), pf.force)
            force.location = rigid.translation.copy()
            force.axis = rigid.to_3x3() @ Vector((0, 0, 1))
            frame.forces.append(force)
            continue
        uid = orig.session_uid
        seen[uid] = ob.matrix_world.copy()
        if role == 'EMITTER' and not emitter_active(pf.emitter, time):
            continue
        shape = object_shape(ob, uid, matrices.get(uid))
        if shape is None:
            continue
        if role == 'COLLIDER':
            frame.colliders.append(shape)
        else:
            em = fill(Emitter(shape), pf.emitter)
            em.velocity = shape.rigid.to_3x3() @ Vector(pf.emitter.velocity)
            if not em.use_velocity:
                em.velocity = Vector()
            frame.emitters.append(em)
    matrices.clear()
    matrices.update(seen)
    return frame


def lights(scene, depsgraph):
    """The four strongest lamps. Spot and area lamps are treated as point lights."""
    result = []
    for orig in scene.objects:
        if orig.type != 'LIGHT' or orig.hide_render:
            continue
        ob = orig.evaluated_get(depsgraph)
        lamp = ob.data
        if lamp.type == 'SUN':
            vec, power, local = ob.matrix_world.to_3x3() @ Vector((0, 0, 1)), lamp.energy / math.pi, False
        else:
            vec, power, local = ob.matrix_world.translation.copy(), lamp.energy / (4.0 * math.pi ** 2), True
        result.append((power, Light(vec, tuple(c * power for c in lamp.color), local)))
    result.sort(key=lambda item: -item[0])
    if not result:
        return [Light(Vector((0.5, -0.4, 0.8)), (1.0, 0.97, 0.92), False)]
    return [item[1] for item in result[:4]]


def render_params(scene, depsgraph, domain):
    rp = fill(RenderParams(), domain.evaluated_get(depsgraph).pyroflux.domain)
    rp.lights = lights(scene, depsgraph)
    return rp
