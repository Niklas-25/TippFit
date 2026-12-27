import bpy

from . import lights, nodes, runtime, tune
from .core.solver import estimate_bytes
from .ops import find_domain
from .snapshot import FIELD_TYPES, domain_grid


class _Panel:
    bl_space_type = 'VIEW_3D'
    bl_region_type = 'UI'
    bl_category = "PyroFlux"


class PYROFLUX_PT_main(_Panel, bpy.types.Panel):
    bl_label = "PyroFlux"

    def draw(self, context):
        layout = self.layout
        layout.operator_menu_enum("pyroflux.quick_setup", "preset", text="Add Effect", icon='ADD')
        domain = find_domain(context)
        if domain is None:
            return
        props = domain.pyroflux.domain
        session = runtime.session
        row = layout.row(align=True)
        if session is None:
            row.scale_y = 1.4
            row.operator("pyroflux.start", icon='PLAY')
        else:
            if session.playback == 'LIVE':
                row.operator("pyroflux.pause", text="", icon='PLAY' if session.paused else 'PAUSE')
            row.operator("pyroflux.reset", icon='FILE_REFRESH')
            row.operator("pyroflux.stop", icon='SNAP_FACE')
        layout.row().prop(props, "playback", expand=True)
        layout.prop(props, "start_frame")
        layout.operator("pyroflux.nodes", text="Open Node Editor" if props.node_tree else "Create Nodes", icon='NODETREE')
        grid = domain_grid(domain)
        col = layout.column(align=True)
        col.label(text=f"{domain.name}: {' × '.join(map(str, grid.dims))}")
        vram = estimate_bytes(grid.cells, nodes.owner(domain, 'vel_advection').vel_advection == 'SHARP', True) / 2 ** 30
        col.label(text=f"{grid.cells / 1e6:.2f} MVox, up to {vram:.2f} GiB VRAM")
        if session is not None:
            col.label(text=f"{session.fps:.0f} frames/s, frame {session.frame}")
            solids = session.colliders or ()
            col.label(text=f"Obstacles: {len(solids)}, volume in {session.export_ms:.0f} ms")
            around = next((s.around for s in solids if s.around), None)
            if around:
                col.label(text=f"The fire burns inside {around}", icon='INFO')
        elif runtime.last_error:
            box = layout.box()
            box.alert = True
            box.label(text="Stopped by an error, see console", icon='ERROR')
            box.label(text=runtime.last_error.strip().splitlines()[-1][:120])


class _DomainPanel(_Panel):
    bl_parent_id = "PYROFLUX_PT_main"
    bl_options = {'DEFAULT_CLOSED'}

    @classmethod
    def poll(cls, context):
        return find_domain(context) is not None

    def draw(self, context):
        self.layout.use_property_split = True
        self.layout.use_property_decorate = True
        self.content(self.layout, find_domain(context))


def _prop(layout, holder, name, **kw):
    """`holder`: a property group, or a domain object whose nodes may own the setting."""
    if isinstance(holder, bpy.types.Object):
        holder = nodes.owner(holder, name)
    if nodes.is_driven(holder, name):
        layout = layout.row(align=True)
        layout.enabled = False
    layout.prop(holder, name, **kw)


def _column(layout, props, *names, heading=""):
    col = layout.column(align=True, heading=heading)
    for name in names:
        _prop(col, props, name)
    return col


class PYROFLUX_PT_domain(_DomainPanel, bpy.types.Panel):
    bl_label = "Simulation"

    def content(self, layout, p):
        layout.operator_menu_enum("pyroflux.apply_preset", "preset", icon='PRESET')
        _column(layout, p, "resolution", "time_scale", "substeps")
        _column(layout, p, "collide")
        _column(layout, p, "advection", "vel_advection")
        _column(layout, p, "cycles", "smooth_iterations", "reuse_pressure")
        col = layout.column(align=True)
        for name, text in (("closed_lo", "Closed"), ("closed_hi", " ")):
            row = col.row(align=True, heading=text)
            for i, axis in enumerate("XYZ"):
                _prop(row, p, name, index=i, text=("-" if name == "closed_lo" else "+") + axis, toggle=True)
        _column(layout, p, "target_fps")
        row = layout.row(align=True)
        row.operator("pyroflux.tune", icon='MODIFIER')
        row.operator("pyroflux.benchmark", icon='TIME')


class PYROFLUX_PT_forces(_DomainPanel, bpy.types.Panel):
    bl_label = "Forces"

    def content(self, layout, p):
        layout.operator_menu_enum("pyroflux.add_force", "kind", icon='FORCE_FORCE')
        _column(layout, p, "field_strength")
        _column(layout, p, "gravity", "buoyancy", "weight", "damping")
        _column(layout, p, "vorticity", "turbulence", "turbulence_scale", "turbulence_speed")
        _column(layout, p, "shredding", "shred_temp")


class PYROFLUX_PT_combustion(_DomainPanel, bpy.types.Panel):
    bl_label = "Combustion"

    def content(self, layout, p):
        _column(layout, p, "ignition", "burn_rate", "needs_air", "mixing", "blue_base", "heat", "radiation", "absorption", "flame_gain", "burn_smoke", "blast", "expansion")
        _column(layout, p, "extinction", "soot")
        _column(layout, p, "smoke_fade", "temperature_fade", "fuel_fade", "flame_fade", heading="Dissipation ×")
        _column(layout, p, "smoke_loss", "fuel_loss", "flame_loss", heading="Dissipation −")


class PYROFLUX_PT_shading(_DomainPanel, bpy.types.Panel):
    bl_label = "Shading"

    def content(self, layout, p):
        _column(layout, p, "density", "smoke_color", "ambient", "shadow", "shadow_steps", "unlit")
        _column(layout, p, "flame_intensity", "flame_opacity", "flame_temp", "glow_contrast", "fuel_glow", "fuel_color", "fire_light", "use_blackbody")
        if nodes.owner(p, "use_blackbody").use_blackbody:
            _prop(layout, p, "blackbody_scale")
        else:
            _column(layout, p, "flame_low", "flame_mid", "flame_high")
        _column(layout, p, "light_from", "fire_lamps", "light_strength")
        _column(layout, p, "exposure", "step_size", "viewport_scale")


class PYROFLUX_PT_sparks(_DomainPanel, bpy.types.Panel):
    bl_label = "Sparks"

    def content(self, layout, p):
        _column(layout, p, "sparks", "spark_width", "spark_trail", "spark_size", "spark_rate", "spark_life", "spark_speed", "spark_drag",
                "spark_gravity")


class PYROFLUX_PT_export(_DomainPanel, bpy.types.Panel):
    bl_label = "Render and Export"

    def content(self, layout, domain):
        p = domain.pyroflux.domain
        layout.use_property_decorate = False
        _column(layout, p, "render_sync", "render_scale")
        layout.operator("pyroflux.render", icon='RENDER_STILL')
        op = layout.operator("pyroflux.bake", text="Bake and Render Animation", icon='RENDER_ANIMATION')
        op.kind, op.render = 'VDB', True
        layout.operator("pyroflux.cycles_setup", icon='SHADING_RENDERED')
        slow = tune.slow_settings(bpy.context.scene)
        for text in slow:
            layout.label(text=text, icon='ERROR')
        gpus, hybrid = tune.cycles_devices()
        if not gpus or hybrid:
            layout.operator("pyroflux.use_gpu", icon='MEMORY')
        else:
            layout.label(text=f"Cycles: {gpus[0]}", icon='CHECKMARK')
        if p.baked_file and lights.outdated(domain):
            layout.label(text="The baked light does not match the settings", icon='ERROR')
            layout.operator("pyroflux.bake_light", icon='LIGHT_POINT')
        layout.separator()
        layout.prop(p, "output")
        _column(layout, p, "frame_start", "frame_end")
        _column(layout, p, "vdb_temperature", "vdb_flame", "vdb_fuel", "vdb_sparks", "vdb_velocity", heading="Channels")
        layout.prop(p, "vdb_threshold")
        layout.operator("pyroflux.bake", text="Bake VDB", icon='OUTLINER_OB_VOLUME').kind = 'VDB'
        layout.separator()
        _column(layout, p, "image_format", "render_pass", "frame_step")
        layout.operator("pyroflux.bake", text="Render Sequence", icon='RENDER_ANIMATION').kind = 'SEQUENCE'
        _column(layout, p, "flipbook_columns", "flipbook_rows", "flipbook_size")
        layout.operator("pyroflux.bake", text="Render Flipbook", icon='IMAGE_DATA').kind = 'FLIPBOOK'


class PYROFLUX_PT_object(_Panel, bpy.types.Panel):
    bl_label = "Active Object"

    @classmethod
    def poll(cls, context):
        return context.object is not None and context.object.pyroflux.role != 'DOMAIN'

    def draw(self, context):
        layout = self.layout
        ob = context.object
        pf = ob.pyroflux
        row = layout.row(align=True)
        for role, text in (('NONE', "Auto"), ('EMITTER', "Emitter"), ('COLLIDER', "Collider"), ('FORCE', "Force"),
                           ('IGNORE', "Ignore")):
            row.operator("pyroflux.set_role", text=text, depress=pf.role == role).role = role
        field = ob.field
        if field is not None and field.type not in {'NONE', *FIELD_TYPES}:
            layout.label(text=f"Field type {field.type.title()} is not supported", icon='ERROR')
        layout.use_property_split = True
        if pf.role == 'IGNORE':
            return
        if pf.role in {'NONE', 'COLLIDER'}:
            layout.prop(pf, "surface")
        if pf.role == 'NONE':
            return
        if nodes.uses(find_domain(context), ob):
            layout.label(text="Controlled by its node", icon='NODETREE')
            return
        layout.prop(pf, "enabled")
        if pf.role in {'EMITTER', 'COLLIDER'}:
            layout.prop(pf, "shape")
        if pf.role == 'EMITTER':
            p = pf.emitter
            layout.prop(p, "emit")
            _column(layout, p, "mode", "smoke", "temperature", "core", "fuel")
            if p.mode == 'CLAMPED':
                layout.prop(p, "limit")
            layout.prop(p, "pressure")
            _column(layout, p, "softness", "noise", "noise_scale")
            _column(layout, p, "surface", "solid")
            col = _column(layout, p, "inherit", "use_velocity")
            if p.use_velocity:
                col.prop(p, "velocity")
            _column(layout, p, "start", "burst_duration", "burst_pause")
        elif pf.role == 'FORCE':
            p = pf.force
            layout.prop(p, "kind")
            _column(layout, p, *nodes.FORCE_VALUES[p.kind])
            _column(layout, p, "radius", "falloff", "speed_limit", "chaos", "mask")


_classes = (PYROFLUX_PT_main, PYROFLUX_PT_domain, PYROFLUX_PT_forces, PYROFLUX_PT_combustion, PYROFLUX_PT_shading,
            PYROFLUX_PT_sparks, PYROFLUX_PT_export, PYROFLUX_PT_object)


def register():
    for cls in _classes:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(_classes):
        bpy.utils.unregister_class(cls)
