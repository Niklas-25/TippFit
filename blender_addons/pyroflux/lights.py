"""The fire as a real light source in Cycles.

Cycles finds the light of a glowing volume only by chance: a ray has to hit the flame. Lamps are sampled directly.
So the flame is split into a few groups of voxels, and each group becomes a sphere lamp with the same power, colour,
place and size. A volume V that emits j per metre has the intensity V * j in every direction, a point lamp P / (4 pi).

Most of the light of a fireball comes from its surface, the smoke swallows the rest. So the voxels are grouped by the
light that gets out, and a lamp makes up for the smoke around its own place. The lamps light surfaces only. Smoke is lit
by the glowing volume itself, which rays inside of it cannot miss. The material hides the volume's own light from the
diffuse rays that the lamps replace, so nothing counts twice.

The lamps store the light for a flame intensity of 1. The real one is their exposure, so it also works after a bake."""
import itertools
import math
import os

import bpy
import numpy as np
from mathutils import Matrix, Vector

from . import snapshot

LUMINANCE = np.array((0.2126, 0.7152, 0.0722), dtype=np.float32)
TAG = "pyroflux_lamp"
CONSTANT = 0  # interpolation of keyframes
# Weights of the 26 directions of a cube, by the number of axes involved: exact up to the 7th degree on a sphere
LEBEDEV = {1: 1.0 / 21.0, 2: 4.0 / 105.0, 3: 9.0 / 280.0}
FREEDOM = 1.2  # lamps stand where this much more light gets out than on average, higher values push them into walls
REACH = 0.3  # largest lamp radius, as a part of the mean free path in the smoke
BINS = 24  # cells along the longest side of the flame that are grouped
# Blackbody node of Cycles: upper limit [K], then a / T + b * T + c for red and green, a cubic polynomial for blue
_BLACKBODY = np.array((
    (965.0, 1.61919106e+03, -2.05010916e-03, 5.02995757e+00, -4.88999748e+02, 6.04330754e-04, -7.55807526e-02,
     0.0, 0.0, 0.0, 0.0),
    (1167.0, 2.48845471e+03, -1.11330907e-03, 3.22621544e+00, -7.55994277e+02, 3.16730098e-04, 4.78306139e-01,
     0.0, 0.0, 0.0, 0.0),
    (1449.0, 3.34143193e+03, -4.86551192e-04, 1.76486769e+00, -1.02363977e+03, 1.20223470e-04, 9.36662319e-01,
     0.0, 0.0, 0.0, 0.0),
    (1902.0, 4.09461742e+03, -1.27446582e-04, 7.25731635e-01, -1.26571316e+03, 4.87340896e-06, 1.27054498e+00,
     0.0, 0.0, 0.0, 0.0),
    (3315.0, 4.67028036e+03, 2.91258199e-05, 1.26703442e-01, -1.42529332e+03, -4.01150431e-05, 1.43972784e+00,
     -2.02524603e-11, 1.79435860e-07, -2.60561875e-04, -1.41761141e-02),
    (6365.0, 4.59509185e+03, 2.87495649e-05, 1.50345020e-01, -1.17554822e+03, -2.16378048e-05, 1.30408023e+00,
     -2.22463426e-13, -1.55078698e-08, 3.81675160e-04, -7.30646033e-01),
    (12000.0, 3.78717450e+03, 9.35907826e-06, 3.99075871e-01, -5.00799571e+02, -4.59832026e-06, 1.09098763e+00,
     6.72595954e-13, -2.73059993e-08, 4.24068546e-04, -7.52204323e-01)))


def blackbody(kelvin):
    """Linear colour of the Blackbody node, [n] -> [n, 3]."""
    t = np.clip(kelvin, 800.0, 11999.0).astype(np.float64)
    row = _BLACKBODY[np.searchsorted(_BLACKBODY[:, 0], t, side='right')].T
    red, green = (row[i] / t + row[i + 1] * t + row[i + 2] for i in (1, 4))
    blue = ((row[7] * t + row[8]) * t + row[9]) * t + row[10]
    return np.maximum(np.stack((red, green, blue), -1), 0.0).astype(np.float32)


def emission(flame, temperature, v):
    """Emitted light per metre at a flame intensity of 1, [n] -> [n, 3]. Same formula as in the material."""
    lo, hi = v.flame_temp
    t = np.clip((temperature - lo) / max(hi - lo, 1.0), 0.0, 1.0)
    if v.use_blackbody:
        color, gain = blackbody(temperature * v.blackbody_scale), t
    else:
        def ease(a, b):
            x = np.clip((t - a) / (b - a), 0.0, 1.0)
            return (x * x * (3.0 - 2.0 * x))[:, None]

        low, mid, high = (np.array(c, dtype=np.float32) for c in (v.flame_low, v.flame_mid, v.flame_high))
        color = low + (mid - low) * ease(0.0, 0.5)
        color, gain = color + (high - color) * ease(0.5, 1.0), 0.15 + 0.85 * t
    return color * (gain * flame)[:, None]


def escaping(data, density):
    """Part of the light of every voxel that leaves the smoke, on average over 26 directions.

    `density`: extinction [1/voxel] per unit of smoke. Returns this part and the extinction [1/voxel] as coarser grids,
    and the size of their cells."""
    smoke = data[..., 0]
    step = max(1, math.ceil(max(smoke.shape) / 96))
    if step > 1:
        smoke = np.pad(smoke, [(0, -n % step) for n in smoke.shape])
        z, y, x = (n // step for n in smoke.shape)
        smoke = smoke.reshape(z, step, y, step, x, step).mean((1, 3, 5))
    depth = smoke * (density * step)
    result = np.zeros_like(depth)
    for direction in itertools.product((-1, 0, 1), repeat=3):
        steps = sum(map(abs, direction))
        if not steps:
            continue
        axis = next(i for i, d in enumerate(direction) if d)
        slices = np.moveaxis(depth, axis, 0)[::direction[axis]]
        out = np.moveaxis(result, axis, 0)[::direction[axis]]
        shift = [d for i, d in enumerate(direction) if i != axis]
        take = tuple(slice(max(-d, 0), n - max(d, 0)) for d, n in zip(shift, slices.shape[1:]))
        put = tuple(slice(max(d, 0), n - max(-d, 0)) for d, n in zip(shift, slices.shape[1:]))
        way = np.zeros_like(slices[0])  # smoke behind the entry of the current slice
        for smoke, target in zip(slices, out):
            half = smoke * (0.5 * math.sqrt(steps))
            target += LEBEDEV[steps] * np.exp(-way - half)
            behind = way + 2.0 * half
            way = np.zeros_like(way)
            way[put] = behind[take]
    return result, depth / step, step


def group(data, v, count, old=None, density=0.0):
    """Split the flame into at most `count` groups.

    `data`: [z, y, x, channels] of the solver. Returns (centres [n, 3], radii [n], emitted light [n, 3]) in voxels, or
    None without fire. `old`: centres of the last frame, so that the lamps move instead of jumping. `density`: see
    `escaping`."""
    burning = np.nonzero(data[..., 3] > 0.002)
    if not len(burning[0]) or count < 1:
        return None
    first = np.array([a.min() for a in burning])
    box = np.pad(data[tuple(slice(a.min(), a.max() + 1) for a in burning)][..., (3, 1)], ((1, 1),) * 3 + ((0, 0),))
    # The renderer blends between the voxels. Simpson's rule: 1/3 of the voxels, 2/3 of the points between them.
    middle = box
    for axis in range(3):
        middle = 0.5 * (np.take(middle, range(1, middle.shape[axis]), axis) +
                        np.take(middle, range(middle.shape[axis] - 1), axis))
    free, thick, step = escaping(data, density) if density > 0.0 else (None, None, 1)

    def look(field, place):  # [n, (z, y, x)]
        return field[tuple(np.clip(place / step, 0, np.array(field.shape) - 1).astype(int).T)]

    light, pos = [], []
    for values, share, offset in ((box, 1.0 / 3.0, -0.5), (middle, 2.0 / 3.0, 0.0)):
        cells = np.nonzero(values[..., 0] > 1e-3)
        glow = emission(values[(*cells, 0)], values[(*cells, 1)], v) * share
        place = np.stack(cells, -1) + first + offset  # z, y, x
        if free is not None:
            glow *= look(free, place)[:, None]
        light.append(glow)
        pos.append(place[:, ::-1])
    light, pos = np.concatenate(light), np.concatenate(pos).astype(np.float32)
    # Cells instead of voxels: sums of light, position and squared position
    cell = max(1.0, float(np.ptp(pos, axis=0).max()) / BINS)
    index = ((pos - pos.min(0)) / cell).astype(int)
    size = index.max(0) + 1
    _keys, index = np.unique((index[:, 2] * size[1] + index[:, 1]) * size[0] + index[:, 0], return_inverse=True)
    weight = light @ LUMINANCE
    total = np.bincount(index, weight)
    keep = total > 0.0
    if not keep.any():
        return None

    def gather(values):
        return np.stack([np.bincount(index, c) for c in values.T], -1)[keep]

    lights, total = gather(light), total[keep]
    points = gather(pos * weight[:, None]) / total[:, None]
    squares = gather((pos * pos).sum(1, keepdims=True) * weight[:, None])[:, 0]

    count = min(count, len(points))
    points = points.astype(np.float32)

    def distances(centres):  # squared, [points, centres]
        c = centres.astype(np.float32)
        return np.maximum((points ** 2).sum(-1)[:, None] - 2.0 * points @ c.T + (c ** 2).sum(-1), 0.0)

    centres = np.empty((0, 3)) if old is None else old[:count]
    far = distances(centres).min(1) if len(centres) else np.ones(len(points))
    rounds = 8 if len(centres) < count else 3
    for left in reversed(range(rounds)):
        while len(centres) < count:  # new lamps start where the most light is far from a lamp
            new = points[np.argmax(total * far)][None]
            far = distances(new)[:, 0] if not len(centres) else np.minimum(far, distances(new)[:, 0])
            centres = np.vstack((centres, new))
        gaps = distances(centres)
        nearest, far = gaps.argmin(1), gaps.min(1)
        power = np.bincount(nearest, total, count)
        used = power > 1e-3 * power.sum() / count if left else power > 0.0
        centres = np.stack([np.bincount(nearest, total * c, count) for c in points.T], -1)[used] / power[used, None]
    power = power[used]
    spread = np.bincount(nearest, squares, count)[used] / power - (centres ** 2).sum(-1)
    # Half the radius of a ball with this spread (3/5 r^2): full size lamps reach into the floor and lose light there.
    radii = 0.5 * np.sqrt(np.maximum(spread, 0.25) / 0.6)
    lights = np.stack([np.bincount(nearest, c, count) for c in lights.T], -1)[used]
    # The centre may lie in an obstacle, a log for example. The nearest burning cell does not.
    gaps = distances(centres)
    if free is None:
        moved = gaps.min(0) > cell * cell
        centres[moved] = points[gaps.argmin(0)[moved]]
        return centres, radii, lights
    # Deep in the smoke small moves change a lot, the light would flicker. So take a place with less smoke.
    clear = look(free, points[:, ::-1])
    for i, name in enumerate(np.nonzero(used)[0]):
        members = np.nonzero(nearest == name)[0]
        typical = np.average(clear[members], weights=total[members])
        good = members[clear[members] >= min(FREEDOM * typical, 0.98 * clear[members].max())]
        centres[i] = points[good[gaps[good, i].argmin()]]
    lights = lights / np.maximum(look(free, centres[:, ::-1]), 0.02)[:, None]
    # In dense smoke the near side of a large lamp would shine through while its centre does not.
    radii = np.minimum(radii, REACH / np.maximum(look(thick, centres[:, ::-1]), 1e-6))
    return centres, radii, lights


def lamps(data, to_world, v, old=()):
    """The fire as [(location, radius [m], colour, power [W])]. `to_world`: from voxels of `data` to the world.

    `old`: result of the last frame."""
    if not v.light_scene:
        return []
    voxel = to_world.to_scale().x
    if old:
        inverse = to_world.inverted()
        old = np.array([inverse @ item[0] for item in old])
    result = group(data, v, v.fire_lamps, old if len(old) else None, v.density * voxel)
    if result is None:
        return []
    return [(to_world @ Vector(centre), float(radius) * voxel, tuple(float(c) for c in light / light.max()),
             4.0 * math.pi * float(light.max()) * voxel ** 3) for centre, radius, light in zip(*result)]


# ---------------------------------------------------------------- Blender objects

def objects(domain):
    collection = domain.pyroflux.domain.lamps
    return [] if collection is None else sorted(
        (ob for ob in collection.objects if ob.type == 'LIGHT' and ob.get(TAG)), key=lambda ob: ob[TAG])


def ensure(domain, count):
    """At least `count` lamps in the collection of the domain."""
    props = domain.pyroflux.domain
    if props.lamps is None or props.lamps.users < 2:  # 1: the property itself, the user deleted the collection
        props.lamps = bpy.data.collections.new(f"{domain.name} Light")
        parent = domain.users_collection[0] if domain.users_collection else bpy.context.scene.collection
        parent.children.link(props.lamps)
    found = objects(domain)
    while len(found) < count:
        lamp = bpy.data.lights.new(f"{domain.name} Light", 'POINT')
        lamp.energy = 0.0
        ob = bpy.data.objects.new(lamp.name, lamp)
        ob[TAG] = found[-1][TAG] + 1 if found else 1
        ob.hide_select = True
        # The flame itself is what one sees, also in mirrors and through glass.
        ob.visible_camera = ob.visible_glossy = ob.visible_transmission = ob.visible_volume_scatter = False
        props.lamps.objects.link(ob)
        found.append(ob)
    return found


def assign(holder, name, value):
    """Write only real changes, every write restarts a progressive render."""
    old = getattr(holder, name)
    if hasattr(old, '__len__'):
        same = all(math.isclose(a, b, rel_tol=1e-5, abs_tol=1e-6) for a, b in zip(old, value))
    else:
        same = old == value if isinstance(old, bool) else math.isclose(old, value, rel_tol=1e-5, abs_tol=1e-9)
    if not same:
        setattr(holder, name, value)


def show(domain, state):
    """Set the lamps to one result of `lamps`, for a running simulation."""
    if not state and domain.pyroflux.domain.lamps is None:
        return
    found = ensure(domain, len(state))
    for ob in found:
        for holder in (ob, ob.data):  # the keyframes of a bake would win
            if holder.animation_data is not None and holder.animation_data.action is not None:
                holder.animation_data.action = None
    for ob, (location, radius, color, power) in zip(found, state):
        assign(ob, 'location', location)
        assign(ob.data, 'shadow_soft_size', radius)
        assign(ob.data, 'color', color)
        assign(ob.data, 'energy', power)
    for ob in found[len(state):]:
        assign(ob.data, 'energy', 0.0)
    sync(domain, snapshot.settings(domain))


def _channels(ob):
    return ((ob, 'location', 3), (ob.data, 'shadow_soft_size', 1), (ob.data, 'color', 3), (ob.data, 'energy', 1))


def _bind(holder, action):
    """Connect an object or lamp with its slot in the shared action."""
    slot = next((s for s in action.slots if s.target_id_type == holder.id_type and
                 s.name_display == holder.name), None) or action.slots.new(holder.id_type, holder.name)
    data = holder.animation_data_create()
    data.action = action
    data.action_slot = slot


def bake(domain, states, start):
    """Keyframes for a list of results of `lamps`, one per frame. They need neither the add-on nor a frame handler."""
    props = domain.pyroflux.domain
    if props.lamp_action is not None:
        bpy.data.actions.remove(props.lamp_action)
    count = max((len(s) for s in states), default=0)
    if not count:  # only smoke
        return
    found = ensure(domain, count)
    props.lamp_action = action = bpy.data.actions.new(f"{domain.name} Light")
    frames = np.arange(start, start + len(states), dtype=np.float32)
    for i, ob in enumerate(found):
        rows = np.zeros((len(states), 8), dtype=np.float32)
        rows[:, 4:7] = 1.0
        last = next((s[i] for s in states if len(s) > i), None)
        for row, state in zip(rows, states):
            on = len(state) > i
            last = state[i] if on else last
            if last is not None:
                row[:3], row[3], row[4:7], row[7] = last[0], last[1], last[2], last[3] if on else 0.0
        column = 0
        for holder in (ob, ob.data):
            _bind(holder, action)
        for holder, path, size in _channels(ob):
            for index in range(size):
                curve = action.fcurve_ensure_for_datablock(holder, path, index=index)
                points = curve.keyframe_points
                points.add(len(states))
                points.foreach_set('co', np.stack((frames, rows[:, column]), -1).ravel())
                # Groups may swap places, and the volume does not blend between frames either.
                points.foreach_set('interpolation', np.full(len(states), CONSTANT, dtype=np.int32))
                curve.update()
                column += 1
    sync(domain, snapshot.settings(domain))


def show_bake(domain):
    """Use the keyframes again after a live simulation."""
    action = domain.pyroflux.domain.lamp_action
    for ob in objects(domain):
        if action is None:
            assign(ob.data, 'energy', 0.0)
            continue
        for holder in (ob, ob.data):
            if holder.animation_data is None or holder.animation_data.action != action:
                _bind(holder, action)


def sync(domain, values):
    """Brightness and on/off follow the settings at once, also for a bake."""
    strength = values.flame_intensity * values.light_strength
    on = values.light_scene and strength > 0.0
    for ob in objects(domain):
        assign(ob, 'hide_render', not on)
        assign(ob, 'hide_viewport', not on)
        assign(ob.data, 'exposure', math.log2(strength) if on else 0.0)


def color_key(v):
    """Settings a bake of the lamps depends on. The brightness is not one of them."""
    parts = [v.fire_lamps, *v.flame_temp, v.use_blackbody, v.density]
    parts += [v.blackbody_scale] if v.use_blackbody else [*v.flame_low, *v.flame_mid, *v.flame_high]
    return " ".join(f"{float(p):.4g}" for p in parts)


def from_vdb(path, v, old=()):
    """Result of `lamps` for a written volume, for bakes without lamps and after a change of the colours."""
    import openvdb as vdb

    grids = {g.name: g for g in vdb.readAll(path)[0]}
    flame = grids.get('flame')
    if flame is None or not flame.activeVoxelCount():
        return []
    boxes = [g.evalActiveVoxelBoundingBox() for name, g in grids.items()
             if name in {'flame', 'density'} and g.activeVoxelCount()]
    lo, hi = np.min([b[0] for b in boxes], 0), np.max([b[1] for b in boxes], 0)
    data = np.zeros((*(hi - lo + 1)[::-1], 4), dtype=np.float32)
    for name, channel in (('flame', 3), ('temperature', 1), ('density', 0)):
        if name in grids:
            values = np.zeros(tuple(hi - lo + 1), dtype=np.float32)
            grids[name].copyToArray(values, ijk=tuple(int(c) for c in lo))
            data[..., channel] = values.transpose(2, 1, 0)
    corner, *axes = (np.array(flame.transform.indexToWorld(tuple(float(c) for c in lo - 0.5 + step)))
                     for step in (np.zeros(3), *np.eye(3)))
    to_world = Matrix.Identity(4)
    for i, axis in enumerate(axes):
        to_world.col[i][:3] = axis - corner
    to_world.translation = corner
    return lamps(data, to_world, v, old)


def outdated(domain):
    v = snapshot.settings(domain)
    return v.light_scene and domain.pyroflux.domain.lamp_key != color_key(v)


def rebake(domain):
    """New lamps for the baked volumes. Returns the number of frames."""
    props = domain.pyroflux.domain
    first = bpy.path.abspath(props.baked_file)
    if not props.baked_file or not os.path.exists(first):
        return 0
    v, states, old = snapshot.settings(domain), [], ()
    stem, number, ext = first[:-8], int(first[-8:-4]), first[-4:]
    for frame in range(number, number + props.baked_frames):
        path = f"{stem}{frame:04d}{ext}"
        states.append(from_vdb(path, v, old) if os.path.exists(path) else [])
        old = states[-1] or old
    bake(domain, states, props.baked_start)
    props.lamp_key = color_key(v)
    return len(states)
