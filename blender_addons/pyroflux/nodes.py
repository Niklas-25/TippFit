"""Node editor: every setting of the simulation as a node, wired like in EmberGen.

    Shape -> Emitter -> Simulation -> Output <- Shading <- Fire Color
                 Force, Collider, Combustion, Dissipation, Motion, Sparks -> Simulation

Nodes own copies of the properties in props.py. Every number has a socket, so modulators can drive it."""
import math
from types import SimpleNamespace

import bpy
from bpy.props import (EnumProperty, FloatProperty, FloatVectorProperty, IntProperty, BoolProperty, PointerProperty)
from mathutils import Vector, noise

from . import props

TREE = 'PyroFluxNodeTree'
VALUE = 'PyroFluxSocketValue'


class PyroFluxNodeTree(bpy.types.NodeTree):
    """Settings of a PyroFlux simulation"""
    bl_idname = TREE
    bl_label = "PyroFlux Editor"
    bl_icon = 'LIGHT_HEMI'

    @classmethod
    def get_from_context(cls, context):
        """Show the tree of the active domain, or of the only one in the scene."""
        ob = context.object
        if ob is None or ob.pyroflux.role != 'DOMAIN':
            ob = next((o for o in context.scene.objects if o.pyroflux.role == 'DOMAIN'), None)
        if ob is None or ob.pyroflux.domain.node_tree is None:
            return None, None, None
        tree = ob.pyroflux.domain.node_tree
        return tree, tree, ob

    # No update() here: Blender calls it while the add-on is being registered, when the sockets of existing trees
    # have no type yet, and crashes. runtime._on_depsgraph reacts to changes instead.


# ---------------------------------------------------------------- sockets

def _socket(name, label, color):
    def draw(self, _context, layout, node, text):
        if self.bl_idname == VALUE and not self.is_output and not self.is_linked:
            layout.prop(node, self.identifier, text=text)
        else:
            layout.label(text=text)

    return type(name, (bpy.types.NodeSocket,), {
        'bl_idname': name, 'bl_label': label, 'draw': draw,
        'draw_color_simple': classmethod(lambda cls: color)})


_sockets = [_socket(VALUE, "Value", (0.63, 0.63, 0.63, 1.0))] + [
    _socket(f'PyroFluxSocket{n}', n, c) for n, c in (
        ('Shape', (0.35, 0.65, 0.95, 1.0)), ('Emitter', (0.95, 0.45, 0.12, 1.0)), ('Force', (0.45, 0.8, 0.35, 1.0)),
        ('Collider', (0.7, 0.55, 0.4, 1.0)), ('Settings', (0.9, 0.78, 0.25, 1.0)),
        ('Simulation', (0.9, 0.25, 0.25, 1.0)), ('Shading', (0.75, 0.45, 0.85, 1.0)),
        ('Color', (0.78, 0.78, 0.16, 1.0)))]


# ---------------------------------------------------------------- nodes

class _Node:
    links = ()  # (socket type, name, accepts several links)
    output = None  # (socket type, name)
    buttons = ()  # properties without a socket
    hint = ""

    @classmethod
    def poll(cls, tree):
        return tree.bl_idname == TREE

    def init(self, _context):
        for kind, name, multi in self.links:
            self.inputs.new(f'PyroFluxSocket{kind}', name, use_multi_input=multi)
        for name in self.numbers:
            self.inputs.new(VALUE, self.bl_rna.properties[name].name, identifier=name)
        if self.output:
            self.outputs.new(VALUE if self.output[0] == 'Value' else f'PyroFluxSocket{self.output[0]}', self.output[1])
        self.width = 210
        self.refresh()

    def refresh(self):
        """Show only the sockets that matter for the current type."""
        for socket in self.inputs:
            if socket.bl_idname == VALUE:
                socket.enabled = self.used(socket.identifier)

    def used(self, _name):
        return True

    def draw_buttons(self, _context, layout):
        for name in self.buttons:
            if self.used(name):
                prop = self.bl_rna.properties[name]
                if prop.type == 'BOOLEAN' and prop.is_array:
                    row = layout.row(align=True)
                    for i, axis in enumerate("XYZ"):
                        row.prop(self, name, index=i, text=("-" if name == 'closed_lo' else "+") + axis, toggle=True)
                elif prop.type == 'FLOAT' and prop.is_array and prop.subtype != 'COLOR':
                    layout.column(align=True).prop(self, name)
                else:
                    layout.prop(self, name)
        for socket in self.inputs:
            if any(link.from_node.bl_idname != 'NodeReroute' and link.from_socket.bl_idname != socket.bl_idname
                   for link in socket.links):
                layout.label(text=f"Wrong type at {socket.name}", icon='ERROR')
        if self.hint and not any(s.is_linked for s in self.inputs if s.bl_idname != VALUE):
            layout.label(text=self.hint, icon='INFO')

    def resolve(self, name, time, depth=0):
        """Value of a property, or of the modulator connected to it."""
        socket = find_input(self, name) if name in self.numbers else None
        if socket is not None and socket.is_linked and depth < 32:
            source = next(upstream(socket), None)
            if source is not None and hasattr(source, 'evaluate'):
                prop = self.bl_rna.properties[name]
                value = min(max(source.evaluate(time, depth + 1), prop.hard_min), prop.hard_max)
                return round(value) if prop.type == 'INT' else value
        value = getattr(self, name)
        return tuple(value) if hasattr(value, '__len__') and not isinstance(value, str) else value

    def read(self, time):
        return {name: self.resolve(name, time) for name in (*self.numbers, *self.buttons)}


def find_input(node, identifier):
    return next((s for s in node.inputs if s.identifier == identifier), None)


def _refresh(self, _context):
    self.refresh()


def _node(name, label, icon, source=None, values=(), buttons=(), extra=None, refresh=(), **attrs):
    """Node class. `values` get a socket, `buttons` do not. `source`: property group that defines them."""
    notes = {n: source.__annotations__[n] for n in (*values, *buttons) if source and n in source.__annotations__}
    for n in refresh:
        notes[n] = notes[n].function(**(notes[n].keywords | {'update': _refresh}))
    notes.update(extra or {})
    return type(f'PyroFluxNode{name}', (_Node, bpy.types.Node), {
        'bl_idname': f'PyroFluxNode{name}', 'bl_label': label, 'bl_icon': icon, 'numbers': tuple(values),
        'buttons': tuple(buttons), '__annotations__': notes, '__doc__': label, '__module__': __name__, **attrs})


_D, _E, _F = props.PYROFLUX_PG_domain, props.PYROFLUX_PG_emitter, props.PYROFLUX_PG_force

Output = _node('Output', "Output", 'OUTPUT', links=(('Simulation', "Simulation", False), ('Shading', "Shading", False)))
Simulation = _node(
    'Simulation', "Simulation", 'MOD_FLUIDSIM', _D,
    values=('time_scale', 'substeps', 'field_strength'),
    buttons=('resolution', 'collide', 'advection', 'vel_advection', 'cycles', 'smooth_iterations', 'reuse_pressure',
             'closed_lo', 'closed_hi'),
    links=(('Emitter', "Emitters", True), ('Force', "Forces", True), ('Collider', "Colliders", True),
           ('Settings', "Combustion", False), ('Settings', "Dissipation", False), ('Settings', "Motion", False),
           ('Settings', "Sparks", False)),
    output=('Simulation', "Simulation"))
Combustion = _node(
    'Combustion', "Combustion", 'LIGHT_HEMI', _D,
    values=('ignition', 'burn_rate', 'needs_air', 'mixing', 'blue_base', 'heat', 'radiation', 'absorption', 'flame_gain', 'burn_smoke', 'blast', 'expansion', 'extinction', 'soot'),
    output=('Settings', "Combustion"))
Dissipation = _node(
    'Dissipation', "Dissipation", 'MOD_OPACITY', _D,
    values=('smoke_fade', 'temperature_fade', 'fuel_fade', 'flame_fade', 'smoke_loss', 'fuel_loss', 'flame_loss'),
    output=('Settings', "Dissipation"))
Motion = _node(
    'Motion', "Motion", 'FORCE_TURBULENCE', _D,
    values=('gravity', 'buoyancy', 'weight', 'damping', 'vorticity', 'turbulence', 'turbulence_scale',
            'turbulence_speed', 'shredding', 'shred_temp'), output=('Settings', "Motion"))
Sparks = _node(
    'Sparks', "Sparks", 'PARTICLES', _D,
    values=('spark_rate', 'spark_life', 'spark_speed', 'spark_drag', 'spark_gravity'),
    buttons=('sparks', 'spark_width', 'spark_trail', 'spark_size'), output=('Settings', "Sparks"))
Shading = _node(
    'Shading', "Shading", 'SHADING_RENDERED', _D,
    values=('density', 'flame_intensity', 'flame_opacity', 'glow_contrast', 'fuel_glow', 'fire_light', 'shadow', 'exposure'),
    buttons=('smoke_color', 'ambient', 'flame_temp', 'light_from', 'fire_lamps', 'light_strength', 'shadow_steps',
             'step_size', 'unlit'),
    links=(('Color', "Fire Color", False),), output=('Shading', "Shading"))
FireColor = _node(
    'FireColor', "Fire Color", 'COLOR', _D, values=('blackbody_scale',),
    buttons=('use_blackbody', 'flame_low', 'flame_mid', 'flame_high', 'fuel_color'), refresh=('use_blackbody',),
    output=('Color', "Fire Color"),
    used=lambda self, n: n in {'use_blackbody', 'fuel_color'} or (n == 'blackbody_scale') == self.use_blackbody)


def _emitter_used(self, name):
    return {'limit': self.mode == 'CLAMPED', 'velocity': self.use_velocity,
            'burst_duration': self.burst_pause > 0.0}.get(name, True)


EmitterNode = _node(
    'Emitter', "Emitter", 'OUTLINER_OB_FORCE_FIELD', _E,
    values=('temperature', 'core', 'fuel', 'smoke', 'limit', 'pressure', 'inherit', 'softness', 'noise', 'noise_scale',
            'surface', 'start', 'burst_pause', 'burst_duration'),
    buttons=('emit', 'mode', 'use_velocity', 'velocity', 'solid'), refresh=('mode', 'burst_pause'),
    links=(('Shape', "Shapes", True),), output=('Emitter', "Emitter"), used=_emitter_used, hint="Connect a shape")

FORCE_VALUES = {
    'LINE': ('push', 'twist', 'repel'), 'POINT': ('repel',), 'TOROIDAL': ('ring', 'push', 'twist', 'repel'),
    'NOISE': ('push', 'noise_scale', 'noise_speed', 'seed'), 'DRAG': ('push',), 'WIND': ('push',)}


def _force_used(self, name):
    if name in {'offset', 'angle'}:
        return self.object is None
    if name in {'kind', 'object', 'radius', 'chaos', 'mask'}:
        return True
    if name == 'speed_limit':
        return self.kind not in {'DRAG', 'WIND', 'NOISE'}
    if name == 'falloff':
        return self.radius > 0.0
    return name in FORCE_VALUES[self.kind]


_placement = {
    'offset': FloatVectorProperty(name="Location", subtype='TRANSLATION', default=(0.0, 0.0, 0.5),
                                    description="Relative to the centre of the domain floor"),
    'angle': FloatVectorProperty(name="Rotation", subtype='EULER')}
_object = PointerProperty(name="Object", type=bpy.types.Object)

ForceNode = _node(
    'Force', "Force", 'FORCE_FORCE', _F,
    values=('push', 'twist', 'repel', 'ring', 'noise_scale', 'noise_speed', 'seed', 'radius', 'falloff', 'speed_limit', 'chaos',
            'mask'),
    buttons=('kind', 'object', 'offset', 'angle'), refresh=('kind', 'radius'), used=_force_used,
    extra=_placement | {'object': PointerProperty(name="Object", type=bpy.types.Object,
                                                  description="Placement of the force, its Z axis is the direction")},
    output=('Force', "Force"))
ColliderNode = _node(
    'Collider', "Collider", 'MOD_PHYSICS', props.PYROFLUX_PG_object, buttons=('surface',),
    links=(('Shape', "Shapes", True),), output=('Collider', "Collider"), hint="Connect a shape")
ObjectShape = _node(
    'ObjectShape', "Object Shape", 'OBJECT_DATA', props.PYROFLUX_PG_object, buttons=('object', 'collection', 'shape'),
    extra={'object': _object, 'collection': PointerProperty(name="Collection", type=bpy.types.Collection)},
    output=('Shape', "Shape"))
PrimitiveShape = _node(
    'PrimitiveShape', "Primitive Shape", 'MESH_UVSPHERE', buttons=('shape', 'offset', 'angle', 'size'),
    extra=_placement | {
        'shape': EnumProperty(name="Shape", items=(('SPHERE', "Sphere", ""), ('BOX', "Box", ""),
                                                   ('CYLINDER', "Cylinder", ""), ('CONE', "Cone", ""),
                                                   ('TORUS', "Torus", ""))),
        'size': FloatVectorProperty(name="Size", subtype='XYZ_LENGTH', default=(0.5, 0.5, 0.3), min=0.001)},
    output=('Shape', "Shape"))


# ---------------------------------------------------------------- modulators

def _number(name, default, **kw):
    return FloatProperty(name=name, default=default, **kw)


def _modulator(name, label, icon, evaluate, values, buttons=(), extra=None, **attrs):
    def run(self, time, depth=0):
        return evaluate(SimpleNamespace(**{n: self.resolve(n, time, depth) for n in (*self.numbers, *self.buttons)}), time)
    return _node(name, label, icon, values=values, buttons=buttons, extra=extra, output=('Value', "Value"),
                 evaluate=run, **attrs)


def _oscillate(v, time):
    x = time * v.frequency + v.phase
    f = x - math.floor(x)
    wave = {'SINE': math.sin(2 * math.pi * f), 'TRIANGLE': 1.0 - 4.0 * abs(f - 0.5), 'SQUARE': 1.0 if f < 0.5 else -1.0,
            'SAW': 2.0 * f - 1.0}[v.wave]
    return v.center + v.amplitude * wave


def _envelope(v, time):
    """Attack, decay, sustain, release."""
    t = time - v.begin
    if v.period > 0.0 and t >= 0.0:
        t = math.fmod(t, v.period)
    if t < 0.0:
        return 0.0
    if t < v.attack:
        return v.peak * t / v.attack
    t -= v.attack
    if t < v.decay:
        return v.peak + (v.sustain - v.peak) * t / v.decay
    t -= v.decay
    if t < v.hold:
        return v.sustain
    t -= v.hold
    return v.sustain * (1.0 - t / v.release) if t < v.release else 0.0


def _math(v, _time):
    a, b = v.a, v.b
    if v.operation == 'DIVIDE':
        return a / b if b else 0.0
    if v.operation == 'POWER':
        return math.pow(max(a, 0.0), b) if a > 0.0 or b > 0.0 else 0.0
    return {'ADD': a + b, 'SUBTRACT': a - b, 'MULTIPLY': a * b, 'MINIMUM': min(a, b), 'MAXIMUM': max(a, b)}[v.operation]


def _map(v, _time):
    span = v.from_max - v.from_min
    t = (v.value - v.from_min) / span if span else 0.0
    return v.to_min + (v.to_max - v.to_min) * (min(max(t, 0.0), 1.0) if v.clamp else t)


_time_kw = {'min': 0.0, 'subtype': 'TIME_ABSOLUTE'}
_modulators = [
    _modulator('Value', "Value", 'DRIVER', lambda v, t: v.value, ('value',), extra={'value': _number("Value", 1.0)}),
    _modulator('Time', "Time", 'TIME', lambda v, t: (t - v.begin) * v.speed, ('speed', 'begin'), extra={
        'speed': _number("Speed", 1.0), 'begin': _number("Start", 0.0, subtype='TIME_ABSOLUTE')}),
    _modulator('Oscillator', "Oscillator", 'FORCE_HARMONIC', _oscillate, ('center', 'amplitude', 'frequency', 'phase'),
               ('wave',), {
        'wave': EnumProperty(name="Wave", items=(('SINE', "Sine", ""), ('TRIANGLE', "Triangle", ""),
                                                 ('SQUARE', "Square", ""), ('SAW', "Saw", ""))),
        'center': _number("Center", 1.0), 'amplitude': _number("Amplitude", 0.5),
        'frequency': _number("Frequency", 1.0, description="[Hz]"), 'phase': _number("Phase", 0.0)}),
    _modulator('Flicker', "Flicker", 'RNDCURVE',
               lambda v, t: v.low + (v.high - v.low) * min(max(0.5 + noise.noise(
                   Vector((t * v.speed, v.seed * 17.31 + 0.5, 0.5))), 0.0), 1.0),
               ('low', 'high', 'speed', 'seed'), extra={
        'low': _number("Minimum", 0.5), 'high': _number("Maximum", 1.0), 'speed': _number("Speed", 4.0),
        'seed': IntProperty(name="Seed")}),
    _modulator('Envelope', "Envelope (ADSR)", 'IPO_EASE_IN_OUT', _envelope,
               ('peak', 'sustain', 'begin', 'attack', 'decay', 'hold', 'release', 'period'), extra={
        'peak': _number("Peak", 1.0), 'sustain': _number("Sustain", 0.6), 'begin': _number("Start", 0.0, **_time_kw),
        'attack': _number("Attack", 0.2, **_time_kw), 'decay': _number("Decay", 0.3, **_time_kw),
        'hold': _number("Hold", 1.0, **_time_kw), 'release': _number("Release", 0.5, **_time_kw),
        'period': _number("Repeat Every", 0.0, description="0 runs once", **_time_kw)}),
    _modulator('Math', "Math", 'CON_TRANSFORM', _math, ('a', 'b'), ('operation',), {
        'operation': EnumProperty(name="Operation", default='MULTIPLY', items=[
            (n, n.title(), "") for n in ('ADD', 'SUBTRACT', 'MULTIPLY', 'DIVIDE', 'POWER', 'MINIMUM', 'MAXIMUM')]),
        'a': _number("A", 1.0), 'b': _number("B", 1.0)}),
    _modulator('MapRange', "Map Range", 'ARROW_LEFTRIGHT', _map, ('value', 'from_min', 'from_max', 'to_min', 'to_max'),
               ('clamp',), {
        'value': _number("Value", 0.5), 'from_min': _number("From Min", 0.0), 'from_max': _number("From Max", 1.0),
        'to_min': _number("To Min", 0.0), 'to_max': _number("To Max", 1.0),
        'clamp': BoolProperty(name="Clamp", default=True)}),
]

CATEGORIES = (
    ("Simulation", (Simulation, Combustion, Dissipation, Motion, Sparks, Output)),
    ("Shapes", (ObjectShape, PrimitiveShape)),
    ("Emitters & Colliders", (EmitterNode, ColliderNode)),
    ("Forces", (ForceNode,)),
    ("Shading", (Shading, FireColor)),
    ("Modulators", tuple(_modulators)),
)


# ---------------------------------------------------------------- evaluation

def upstream(socket):
    """Active nodes connected to an input, through reroutes. Muted nodes and links are skipped."""
    for link in socket.links:
        for _ in range(64):
            if link is None or link.is_muted or link.from_node.bl_idname != 'NodeReroute':
                break
            link = next(iter(link.from_node.inputs[0].links), None)
        else:
            continue
        if link is None or link.is_muted or link.from_node.mute or link.from_socket.bl_idname != socket.bl_idname:
            continue
        yield link.from_node


def _follow(node, name, idname=None):
    if node is None:
        return None
    return next((n for n in upstream(node.inputs[name]) if idname is None or n.bl_idname == idname), None)


def setting_nodes(tree):
    """Nodes that hold domain settings and are connected to the output."""
    if tree is None:
        return []
    out = next((n for n in tree.nodes if n.bl_idname == Output.bl_idname and not n.mute), None)
    sim = _follow(out, "Simulation", Simulation.bl_idname)
    shading = _follow(out, "Shading", Shading.bl_idname)
    found = [sim, shading, _follow(shading, "Fire Color", FireColor.bl_idname)]
    found += [_follow(sim, cls.bl_label, cls.bl_idname) for cls in (Combustion, Dissipation, Motion, Sparks)]
    return [n for n in found if n is not None]


def domain_values(tree, time):
    result = {}
    for node in setting_nodes(tree):
        result.update(node.read(time))
    return result


def owner(domain, name):
    """The node or property group that currently decides about a setting."""
    for node in setting_nodes(domain.pyroflux.domain.node_tree):
        if name in node.numbers or name in node.buttons:
            return node
    return domain.pyroflux.domain


def is_driven(holder, name):
    """True when a modulator decides about the value."""
    return isinstance(holder, bpy.types.Node) and name in holder.numbers and \
        find_input(holder, name).is_linked


def uses(domain, ob):
    """True when a node takes care of the object."""
    return domain is not None and ob.session_uid in scene_items(domain.pyroflux.domain.node_tree, 0.0).objects


def _objects(node):
    objects = [node.object] if node.object is not None else []
    return objects + [o for o in node.collection.all_objects if o not in objects] if node.collection else objects


def _shapes(node):
    result = []
    for n in upstream(node.inputs["Shapes"]):
        if n.bl_idname == PrimitiveShape.bl_idname:
            result.append(SimpleNamespace(kind='PRIMITIVE', objects=(), shape=n.shape, offset=tuple(n.offset),
                                          angle=tuple(n.angle), size=tuple(n.size)))
        elif n.bl_idname == ObjectShape.bl_idname:
            result.append(SimpleNamespace(kind='OBJECT', objects=_objects(n), shape=n.shape))
    return result


def scene_items(tree, time):
    """Emitters, forces and colliders of the connected Simulation node."""
    result = SimpleNamespace(emitters=[], forces=[], colliders=[], objects=set())
    sim = next((n for n in setting_nodes(tree) if n.bl_idname == Simulation.bl_idname), None)
    if sim is None:
        return result
    for n in tree.nodes:  # also of muted or unconnected nodes: these switch the object off
        if n.bl_idname == ObjectShape.bl_idname:
            result.objects |= {o.session_uid for o in _objects(n)}
        elif n.bl_idname == ForceNode.bl_idname and n.object is not None:
            result.objects.add(n.object.session_uid)
    for n in upstream(sim.inputs["Emitters"]):
        shapes, values = _shapes(n), SimpleNamespace(**n.read(time), name=n.name)
        result.emitters.append((values, shapes))
        if values.solid:
            result.colliders.append(('SOLID', shapes))
    for n in upstream(sim.inputs["Forces"]):
        result.forces.append((SimpleNamespace(**n.read(time)), n.object))
    for n in upstream(sim.inputs["Colliders"]):
        result.colliders.append((n.surface, _shapes(n)))
    return result


# ---------------------------------------------------------------- building

def _copy(source, node):
    for name in (*node.numbers, *node.buttons):
        if name in source.bl_rna.properties:
            setattr(node, name, getattr(source, name))


def push(domain):
    """Write the values stored in the domain into its nodes, after a preset was applied."""
    for node in setting_nodes(domain.pyroflux.domain.node_tree):
        _copy(domain.pyroflux.domain, node)


def build(domain, objects):
    """Create a node tree from the current settings and the objects with a role. Returns the tree."""
    group = domain.pyroflux.domain
    tree = bpy.data.node_groups.new(domain.name, TREE)

    def add(cls, x, y, source=None, label=""):
        node = tree.nodes.new(cls.bl_idname)
        node.location = (x, y)
        node.label = label
        if source is not None:
            _copy(source, node)
        return node

    out, sim = add(Output, 620, 0), add(Simulation, 20, 0, group)
    shading, fire = add(Shading, 320, -160, group), add(FireColor, 20, -640, group)
    tree.links.new(sim.outputs[0], out.inputs["Simulation"])
    tree.links.new(shading.outputs[0], out.inputs["Shading"])
    tree.links.new(fire.outputs[0], shading.inputs["Fire Color"])
    y = 60
    for cls, height in ((Combustion, 370), (Dissipation, 240), (Motion, 310), (Sparks, 240)):
        tree.links.new(add(cls, -270, y, group).outputs[0], sim.inputs[cls.bl_label])
        y -= height
    y = 60
    for ob in objects:
        role = ob.pyroflux.role
        if role in {'EMITTER', 'COLLIDER'}:
            shape = add(ObjectShape, -830, y, ob.pyroflux, ob.name)
            shape.object = ob
            cls = EmitterNode if role == 'EMITTER' else ColliderNode
            node = add(cls, -560, y, ob.pyroflux.emitter if role == 'EMITTER' else ob.pyroflux, ob.name)
            tree.links.new(shape.outputs[0], node.inputs["Shapes"])
            tree.links.new(node.outputs[0], sim.inputs["Emitters" if role == 'EMITTER' else "Colliders"])
            y -= 560 if role == 'EMITTER' else 140
        elif role == 'FORCE':
            node = add(ForceNode, -560, y, ob.pyroflux.force, ob.name)
            node.object = ob
            tree.links.new(node.outputs[0], sim.inputs["Forces"])
            y -= 280
    group.node_tree = tree
    return tree


# ---------------------------------------------------------------- registration

def _menu_draw(classes):
    def draw(self, _context):
        for cls in classes:
            op = self.layout.operator("node.add_node", text=cls.bl_label, icon=cls.bl_icon)
            op.type, op.use_transform = cls.bl_idname, True
    return draw


_menus = [type(f'PYROFLUX_MT_add_{i}', (bpy.types.Menu,), {
    'bl_idname': f'PYROFLUX_MT_add_{i}', 'bl_label': label, 'draw': _menu_draw(classes)})
    for i, (label, classes) in enumerate(CATEGORIES)]


def _add_menu(self, context):
    if context.space_data.tree_type == TREE:
        for menu in _menus:
            self.layout.menu(menu.bl_idname)


_classes = (PyroFluxNodeTree, *_sockets, *(cls for _label, classes in CATEGORIES for cls in classes), *_menus)


def register():
    for cls in _classes:
        bpy.utils.register_class(cls)
    bpy.types.NODE_MT_add.append(_add_menu)


def unregister():
    bpy.types.NODE_MT_add.remove(_add_menu)
    for cls in reversed(_classes):
        bpy.utils.unregister_class(cls)
