import bpy
from bpy.props import BoolProperty, EnumProperty, IntProperty

from . import lights, material, nodes, runtime, snapshot, tune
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
    cycles: BoolProperty(name="Set Up Cycles", default=True,
                         description="Render with Cycles, with settings for fire as a light source")
    use_nodes: BoolProperty(name="Node Setup", default=True, description="Create a node tree with all settings")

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
        if self.cycles:
            tune.renderer_settings(context.scene)
        if self.use_nodes:
            nodes.build(domain, [emitter])
        return {'FINISHED'}


class PYROFLUX_OT_apply_preset(_NeedsDomain, bpy.types.Operator):
    """Apply the simulation and shading values of a preset to the domain"""
    bl_idname = "pyroflux.apply_preset"
    bl_label = "Apply Preset"
    bl_options = {'REGISTER', 'UNDO'}

    preset: EnumProperty(name="Preset", items=_preset_items())

    def execute(self, context):
        domain = find_domain(context)
        apply(domain.pyroflux.domain, PRESETS[self.preset]['domain'])
        nodes.push(domain)
        return {'FINISHED'}


class PYROFLUX_OT_set_role(bpy.types.Operator):
    """Give all selected objects a role in the simulation"""
    bl_idname = "pyroflux.set_role"
    bl_label = "Set Role"
    bl_options = {'REGISTER', 'UNDO'}

    role: EnumProperty(name="Role", items=(
        ('NONE', "Automatic", ""), ('IGNORE', "Ignore", ""), ('EMITTER', "Emitter", ""), ('COLLIDER', "Collider", ""), ('FORCE', "Force", "")))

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


class PYROFLUX_OT_nodes(_NeedsDomain, bpy.types.Operator):
    """Edit the simulation as nodes. Creates them from the current settings when there are none"""
    bl_idname = "pyroflux.nodes"
    bl_label = "Open Node Editor"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        domain = find_domain(context)
        if domain.pyroflux.domain.node_tree is None:
            nodes.build(domain, [o for o in context.scene.objects if o.pyroflux.role in {'EMITTER', 'COLLIDER', 'FORCE'}])
        if context.window is None:
            return {'FINISHED'}
        areas = context.window.screen.areas
        area = next((a for a in areas if a.ui_type == nodes.TREE), None)
        if area is None:
            view = max((a for a in areas if a.type == 'VIEW_3D'), key=lambda a: a.width * a.height, default=None)
            if view is None or context.window.screen.show_fullscreen:
                self.report({'INFO'}, "Switch any area to the PyroFlux Editor to see the nodes")
                return {'FINISHED'}
            before = {a.as_pointer() for a in areas}
            with context.temp_override(area=view, region=next(g for g in view.regions if g.type == 'WINDOW')):
                bpy.ops.screen.area_split(direction='HORIZONTAL', factor=0.45)
            area = next((a for a in context.window.screen.areas if a.as_pointer() not in before), None)
            if area is None:
                return {'FINISHED'}
            area.ui_type = nodes.TREE
        area.tag_redraw()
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


class PYROFLUX_OT_render(_NeedsDomain, bpy.types.Operator):
    """Render the image with exactly the current state of the simulation"""
    bl_idname = "pyroflux.render"
    bl_label = "Render Image"

    def execute(self, context):
        session = runtime.session
        if session is not None and session.solver is not None:
            session.paused = True
            session.export(force=True)
            session.show(session.domain(context.scene) or find_domain(context))
        return bpy.ops.render.render('EXEC_DEFAULT' if bpy.app.background else 'INVOKE_DEFAULT')


class PYROFLUX_OT_bake_light(_NeedsDomain, bpy.types.Operator):
    """Read the baked volumes again and give them the light of the current colours"""
    bl_idname = "pyroflux.bake_light"
    bl_label = "Update Fire Light"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        domain = find_domain(context)
        count = lights.rebake(domain)
        if not count:
            self.report({'ERROR'}, "There are no baked volumes")
            return {'CANCELLED'}
        if runtime.session is None:
            material.show_bake(domain)
        self.report({'INFO'}, f"Light of {count} frame(s) updated")
        return {'FINISHED'}


class PYROFLUX_OT_cycles_setup(bpy.types.Operator):
    """Render this scene with Cycles, with settings for fire as a light source"""
    bl_idname = "pyroflux.cycles_setup"
    bl_label = "Set Up Cycles"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        changed = tune.renderer_settings(context.scene)
        self.report({'INFO'}, f"Changed {len(changed)} setting(s)")
        return {'FINISHED'}


class PYROFLUX_OT_use_gpu(bpy.types.Operator):
    """Tick the graphics card and nothing else in Preferences > System > Cycles Render Devices, and render this scene with it"""
    bl_idname = "pyroflux.use_gpu"
    bl_label = "Render with the Graphics Card"

    @classmethod
    def poll(cls, context):
        return 'cycles' in context.preferences.addons

    def execute(self, context):
        kind = tune.use_gpu()
        if kind is None:
            self.report({'ERROR'}, "Cycles finds no graphics card. Update its driver")
            return {'CANCELLED'}
        tune.renderer_settings(context.scene)
        self.report({'INFO'}, f"Cycles renders with {', '.join(tune.cycles_devices()[0])} ({kind.title()})")
        return {'FINISHED'}


class PYROFLUX_OT_bake(_NeedsDomain, bpy.types.Operator):
    """Simulate the frame range and write files. Esc cancels"""
    bl_idname = "pyroflux.bake"
    bl_label = "Bake"

    kind: EnumProperty(name="Kind", items=(
        ('VDB', "OpenVDB", "Volume sequence with its light for Cycles"),
        ('SEQUENCE', "Image Sequence", "Rendered through the scene camera"),
        ('FLIPBOOK', "Flipbook", "All frames in one image")))
    render: BoolProperty(name="Render Animation", default=False, options={'SKIP_SAVE'},
                         description="Render the scene animation with the scene's engine afterwards")

    _timer = None
    _bake = None

    def _begin(self, context):
        runtime.stop(show_bake=False)
        if self.render:  # the bake has to cover the whole animation
            props = find_domain(context).pyroflux.domain
            props.frame_start, props.frame_end = context.scene.frame_start, context.scene.frame_end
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
            if self.render:
                bpy.ops.render.render('EXEC_DEFAULT' if bpy.app.background else 'INVOKE_DEFAULT', animation=True)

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
        frame = snapshot.take(context.scene, context.evaluated_depsgraph_get(), find_domain(context), 0.0, {})
        ms = tune.measure(frame, self.steps, 60.0) * 1000.0
        mvox = frame.grid.cells / 1e6
        self.report({'INFO'}, f"{'x'.join(map(str, frame.grid.dims))} = {mvox:.1f} MVox: {ms:.2f} ms per frame, "
                              f"{mvox * frame.sim.substeps / ms * 1000.0:.0f} MVox/s")
        return {'FINISHED'}


class PYROFLUX_OT_tune(_NeedsDomain, bpy.types.Operator):
    """Measure this computer and set the highest resolution that reaches the target rate (takes some seconds)"""
    bl_idname = "pyroflux.tune"
    bl_label = "Auto-Tune"
    bl_options = {'REGISTER', 'UNDO'}

    def execute(self, context):
        runtime.stop()
        domain = find_domain(context)
        fps = snapshot.settings(domain).target_fps
        resolution, ms, memory = tune.auto(context.scene, context.evaluated_depsgraph_get(), domain, fps)
        nodes.owner(domain, 'resolution').resolution = resolution
        tune.renderer_settings(context.scene)
        name, total, _measured = tune.gpu_memory()
        self.report({'INFO'}, f"{name} ({total / tune.GIB:.0f} GiB): resolution {resolution}, {ms:.1f} ms per frame, "
                              f"{memory / tune.GIB:.2f} GiB")
        return {'FINISHED'}


_classes = (
    PYROFLUX_OT_quick_setup, PYROFLUX_OT_apply_preset, PYROFLUX_OT_set_role, PYROFLUX_OT_add_force,
    PYROFLUX_OT_nodes, PYROFLUX_OT_render, PYROFLUX_OT_cycles_setup, PYROFLUX_OT_use_gpu, PYROFLUX_OT_bake_light, PYROFLUX_OT_tune,
    PYROFLUX_OT_start, PYROFLUX_OT_stop, PYROFLUX_OT_reset, PYROFLUX_OT_pause, PYROFLUX_OT_bake,
    PYROFLUX_OT_benchmark)


def register():
    for cls in _classes:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(_classes):
        bpy.utils.unregister_class(cls)
