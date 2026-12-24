import time

import bpy
from bpy.props import EnumProperty, IntProperty

from . import runtime, snapshot
from .core.solver import Solver
from .export import Bake
from .presets import PRESETS, apply


def find_domain(context):
    """The active object if it is a domain, else the first domain of the scene."""
    ob = context.object
    if ob is not None and ob.pyroflux.role == 'DOMAIN':
        return ob
    return next((o for o in context.scene.objects if o.pyroflux.role == 'DOMAIN'), None)


def _preset_items():
    return [(k, p['label'], p['description'], p['icon'], i) for i, (k, p) in enumerate(PRESETS.items())]


class _NeedsDomain:
    @classmethod
    def poll(cls, context):
        if find_domain(context) is None:
            cls.poll_message_set("The scene has no PyroFlux domain")
            return False
        return True


class PYROFLUX_OT_quick_setup(bpy.types.Operator):
    """Add a domain and an emitter at the 3D cursor"""
    bl_idname = "pyroflux.quick_setup"
    bl_label = "Add PyroFlux Effect"
    bl_options = {'REGISTER', 'UNDO'}

    preset: EnumProperty(name="Preset", items=_preset_items())

    @classmethod
    def poll(cls, context):
        return context.mode == 'OBJECT'

    def execute(self, context):
        preset = PRESETS[self.preset]
        cursor = context.scene.cursor.location
        size = preset['size']
        domain = bpy.data.objects.new(f"PyroFlux {preset['label']}", None)
        domain.empty_display_type = 'CUBE'
        domain.empty_display_size = 1.0
        domain.scale = [s / 2 for s in size]
        domain.location = cursor
        domain.location.z += size[2] / 2
        domain.pyroflux.role = 'DOMAIN'
        apply(domain.pyroflux.domain, preset['domain'])
        domain.pyroflux.domain.frame_start = context.scene.frame_start
        domain.pyroflux.domain.frame_end = min(context.scene.frame_end, context.scene.frame_start + 99)
        emitter = bpy.data.objects.new(f"{preset['label']} Emitter", None)
        emitter.empty_display_type = 'SPHERE'
        emitter.empty_display_size = 1.0
        emitter.scale = preset['emitter_size']
        emitter.location = cursor
        emitter.location.z += preset['emitter_height']
        emitter.pyroflux.role = 'EMITTER'
        values = dict(preset['emitter'])
        emitter.pyroflux.shape = values.pop('shape')
        apply(emitter.pyroflux.emitter, values)
        for ob in (domain, emitter):
            context.collection.objects.link(ob)
        for ob in context.selected_objects:
            ob.select_set(False)
        domain.select_set(True)
        context.view_layer.objects.active = domain
        return {'FINISHED'}


class PYROFLUX_OT_apply_preset(_NeedsDomain, bpy.types.Operator):
    """Apply the simulation and shading values of a preset to the domain"""
    bl_idname = "pyroflux.apply_preset"
    bl_label = "Apply Preset"
    bl_options = {'REGISTER', 'UNDO'}

    preset: EnumProperty(name="Preset", items=_preset_items())

    def execute(self, context):
        apply(find_domain(context).pyroflux.domain, PRESETS[self.preset]['domain'])
        return {'FINISHED'}


class PYROFLUX_OT_set_role(bpy.types.Operator):
    """Give all selected objects a role in the simulation"""
    bl_idname = "pyroflux.set_role"
    bl_label = "Set Role"
    bl_options = {'REGISTER', 'UNDO'}

    role: EnumProperty(name="Role", items=(
        ('NONE', "None", ""), ('EMITTER', "Emitter", ""), ('COLLIDER', "Collider", ""), ('FORCE', "Force", "")))

    @classmethod
    def poll(cls, context):
        return bool(context.selected_objects)

    def execute(self, context):
        count = 0
        for ob in context.selected_objects:
            if ob.pyroflux.role != 'DOMAIN' and ob.is_editable:
                ob.pyroflux.role = self.role
                count += 1
        if not count:
            self.report({'WARNING'}, "No editable object besides the domain is selected")
            return {'CANCELLED'}
        return {'FINISHED'}


class PYROFLUX_OT_add_force(bpy.types.Operator):
    """Add a force object at the 3D cursor"""
    bl_idname = "pyroflux.add_force"
    bl_label = "Add Force"
    bl_options = {'REGISTER', 'UNDO'}

    kind: EnumProperty(name="Type", items=(
        ('LINE', "Line", ""), ('POINT', "Point", ""), ('TOROIDAL', "Toroidal", ""), ('NOISE', "Noise", ""),
        ('DRAG', "Drag", ""), ('WIND', "Wind", "")))

    def execute(self, context):
        ob = bpy.data.objects.new(f"PyroFlux {self.kind.title()}", None)
        ob.empty_display_type = {'POINT': 'SPHERE', 'TOROIDAL': 'CIRCLE', 'NOISE': 'CUBE'}.get(self.kind, 'SINGLE_ARROW')
        ob.empty_display_size = 0.5
        ob.location = context.scene.cursor.location
        ob.pyroflux.role = 'FORCE'
        ob.pyroflux.force.kind = self.kind
        if self.kind == 'POINT':
            ob.pyroflux.force.repel = 5.0
        context.collection.objects.link(ob)
        context.view_layer.objects.active = ob
        return {'FINISHED'}


class PYROFLUX_OT_start(_NeedsDomain, bpy.types.Operator):
    """Start the simulation in the 3D viewport"""
    bl_idname = "pyroflux.start"
    bl_label = "Start"

    def execute(self, context):
        domain = find_domain(context)
        session = runtime.start(domain)
        if session.playback == 'TIMELINE':
            context.scene.frame_set(context.scene.frame_start)
        return {'FINISHED'}


class _NeedsSession:
    @classmethod
    def poll(cls, context):
        return runtime.session is not None


class PYROFLUX_OT_stop(_NeedsSession, bpy.types.Operator):
    """Stop the simulation and free its GPU memory"""
    bl_idname = "pyroflux.stop"
    bl_label = "Stop"

    def execute(self, context):
        runtime.stop()
        return {'FINISHED'}


class PYROFLUX_OT_reset(_NeedsSession, bpy.types.Operator):
    """Restart the simulation from the beginning"""
    bl_idname = "pyroflux.reset"
    bl_label = "Reset"

    def execute(self, context):
        runtime.session.reset()
        if runtime.session.playback == 'TIMELINE':
            context.scene.frame_set(context.scene.frame_start)
        runtime.tag_redraw()
        return {'FINISHED'}


class PYROFLUX_OT_pause(_NeedsSession, bpy.types.Operator):
    """Pause or continue the live simulation"""
    bl_idname = "pyroflux.pause"
    bl_label = "Pause"

    def execute(self, context):
        runtime.session.paused = not runtime.session.paused
        return {'FINISHED'}


class PYROFLUX_OT_bake(_NeedsDomain, bpy.types.Operator):
    """Simulate the frame range and write files. Esc cancels"""
    bl_idname = "pyroflux.bake"
    bl_label = "Bake"

    kind: EnumProperty(name="Kind", items=(
        ('VDB', "OpenVDB", "Volume sequence for Cycles and EEVEE"),
        ('SEQUENCE', "Image Sequence", "Rendered through the scene camera"),
        ('FLIPBOOK', "Flipbook", "All frames in one image")))

    _timer = None
    _bake = None

    def _begin(self, context):
        runtime.stop()
        try:
            self._bake = Bake(context.scene, find_domain(context), self.kind)
        except (ValueError, OSError) as ex:
            self.report({'ERROR'}, str(ex))
            return False
        return True

    def _advance(self, context):
        """True while there is more to do. Errors are reported and raised as RuntimeError."""
        return self._bake.step(context.scene, context.evaluated_depsgraph_get)

    def _end(self, context, completed):
        bake, self._bake = self._bake, None
        if self._timer is not None:
            context.window_manager.event_timer_remove(self._timer)
            context.window_manager.progress_end()
            context.workspace.status_text_set(None)
            self._timer = None
        bake.finish(context.scene, completed)
        if completed:
            self.report({'INFO'}, f"Baked {len(bake.files)} file(s) to {bake.directory}")

    def execute(self, context):
        if not self._begin(context):
            return {'CANCELLED'}
        try:
            while self._advance(context):
                pass
        except Exception as ex:
            self._end(context, False)
            self.report({'ERROR'}, f"Bake failed: {ex}")
            return {'CANCELLED'}
        self._end(context, True)
        return {'FINISHED'}

    def invoke(self, context, _event):
        if not self._begin(context):
            return {'CANCELLED'}
        wm = context.window_manager
        self._timer = wm.event_timer_add(0.001, window=context.window)
        wm.progress_begin(0, 100)
        wm.modal_handler_add(self)
        return {'RUNNING_MODAL'}

    def modal(self, context, event):
        if event.type == 'ESC':
            self._end(context, False)
            self.report({'WARNING'}, "Bake cancelled")
            return {'CANCELLED'}
        if event.type != 'TIMER':
            return {'RUNNING_MODAL'}
        try:
            more = self._advance(context)
        except Exception as ex:
            self._end(context, False)
            self.report({'ERROR'}, f"Bake failed: {ex}")
            return {'CANCELLED'}
        if more:
            percent = int(self._bake.progress * 100)
            context.window_manager.progress_update(percent)
            context.workspace.status_text_set(f"PyroFlux: {percent} %   |   Esc: Cancel")
            return {'RUNNING_MODAL'}
        self._end(context, True)
        return {'FINISHED'}


class PYROFLUX_OT_benchmark(_NeedsDomain, bpy.types.Operator):
    """Measure the solver with the current settings (blocks Blender for a moment)"""
    bl_idname = "pyroflux.benchmark"
    bl_label = "Benchmark"

    steps: IntProperty(name="Frames", default=60, min=5, max=1000)

    def execute(self, context):
        runtime.stop()
        scene, domain = context.scene, find_domain(context)
        frame = snapshot.take(scene, context.evaluated_depsgraph_get(), domain, 0.0, {})
        solver = Solver(frame.grid)
        for _ in range(5):  # compile shaders and fill the domain a little
            solver.step(frame)
        solver.finish()
        start = time.perf_counter()
        for i in range(self.steps):
            solver.step(frame)
            if i % 8 == 7:
                solver.finish()  # keep the command queue short
        solver.finish()
        ms = (time.perf_counter() - start) * 1000.0 / self.steps
        mvox = frame.grid.cells / 1e6
        self.report({'INFO'}, f"{'x'.join(map(str, frame.grid.dims))} = {mvox:.1f} MVox: {ms:.2f} ms per frame, "
                              f"{mvox * frame.sim.substeps / ms * 1000.0:.0f} MVox/s")
        return {'FINISHED'}


_classes = (
    PYROFLUX_OT_quick_setup, PYROFLUX_OT_apply_preset, PYROFLUX_OT_set_role, PYROFLUX_OT_add_force,
    PYROFLUX_OT_start, PYROFLUX_OT_stop, PYROFLUX_OT_reset, PYROFLUX_OT_pause, PYROFLUX_OT_bake,
    PYROFLUX_OT_benchmark)


def register():
    for cls in _classes:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(_classes):
        bpy.utils.unregister_class(cls)
