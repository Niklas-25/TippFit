# SPDX-License-Identifier: GPL-3.0-or-later

import os
import zlib

import bpy
from bpy.types import Panel

from . import core, presets

_previews = None

# (panel suffix, title, rows). A row is (parameter, label) or None for a gap.
SECTIONS = (
    ("aperture", "Aperture", (
        ("shape", "Shape"), ("blades", "Blade Count"), ("roundness", "Blade Curvature"),
        ("rotation", "Rotation"))),
    ("profile", "Bokeh Character", (
        ("rim", "Soap Bubble Rim"), ("rim_width", "Rim Width"), ("apodization", "Apodization"),
        ("obstruction", "Donut"), None,
        ("onion", "Onion Rings"), ("onion_rings", "Ring Count"), None,
        ("dust", "Dust"), ("dust_scale", "Dust Scale"))),
    ("aberrations", "Swirl and Aberrations", (
        ("cats_eye", "Cat's Eye"), ("cats_eye_compensation", "Compensate Light Loss"),
        ("swirl", "Swirl"), None,
        ("spherical", "Spherical"), ("coma", "Coma"), ("field_curvature", "Field Curvature"), None,
        ("distortion", "Barrel / Pincushion"), ("vignette", "Vignette"))),
    ("chromatic", "Chromatic Aberration", (
        ("loca", "Longitudinal"), ("loca_type", "Green / Magenta"), ("lateral_ca", "Lateral"))),
    ("anamorphic", "Anamorphic", (
        ("squeeze", "Squeeze"), ("anamorphic_astigmatism", "Waterfall"))),
    ("focus", "Tilt and Split Diopter", (
        ("tilt_x", "Tilt X"), ("tilt_y", "Tilt Y"), None,
        ("diopter", "Diopter"), ("diopter_position", "Position"), ("diopter_angle", "Angle"),
        ("diopter_softness", "Softness"))),
    ("mist", "Diffusion Filter", (("mist", "Strength"), ("mist_size", "Size"))),
)

FLARE_ROWS = (
    ("flare_gain", "Strength"), None,
    ("ghosts", "Ghosts"), ("ghost_count", "Count"), ("ghost_size", "Size"),
    ("ghost_spread", "Ghost Spread"), ("ghost_dispersion", "Dispersion"), ("ghost_tint", "Coating"),
    ("ghost_variation", "Color Variation"), ("flare_seed", "Seed"), None,
    ("starburst", "Starburst"), ("starburst_size", "Spike Length"), None,
    ("streak", "Streak"), ("streak_length", "Length"), ("streak_angle", "Angle"),
    ("streak_tint", "Color"), None,
    ("halo", "Halo"), ("halo_size", "Radius"), ("veil", "Veiling Glare"), None,
    ("flare_samples", "Sample Share"),
)

ICONS = {'LIGHT': 'LIGHT', 'EMPTY': 'EMPTY_AXIS'}


def prop(layout, cam, name, label):
    layout.prop(core.params(cam), '["%s"]' % name, text=label)


def rows(layout, cam, entries):
    column = layout.column(align=True)
    for entry in entries:
        if entry is None:
            column.separator()
        else:
            prop(column, cam, *entry)


def preset_items(_self, _context):
    items = preset_items.cache
    items.clear()
    for index, (key, (name, description, _fstop, _values)) in enumerate(presets.LENSES.items()):
        icon = _previews[key].icon_id if _previews and key in _previews else 0
        items.append((key, name, description, icon, index))
    for name in presets.user_presets():
        # The number must not change when other presets are added or deleted.
        number = 1000 + zlib.crc32(name.encode()) % 2**30
        items.append((presets.USER_PREFIX + name, name, "Own lens", 0, number))
    return items


# Blender does not hold references to the strings of dynamic enums.
preset_items.cache = []


class LensPanel:
    bl_options = {'DEFAULT_CLOSED'}

    @classmethod
    def poll(cls, context):
        cam = core.active_camera(context)
        return core.is_active(cam)

    def draw_section(self, layout, cam):
        raise NotImplementedError

    def draw(self, context):
        layout = self.layout
        layout.use_property_split = True
        layout.use_property_decorate = False
        self.draw_section(layout, core.active_camera(context))


def draw_main(self, context):
    layout = self.layout
    cam = core.active_camera(context)
    if cam is None:
        layout.label(text="No camera", icon='INFO')
        layout.operator("bokeh_lab.test_scene", icon='SCENE_DATA')
        return
    if not hasattr(cam, "cycles_custom"):
        layout.label(text="Cycles is disabled", icon='ERROR')
        return

    problem = core.device_problem(context)
    if problem:
        box = layout.box()
        box.label(text=problem, icon='ERROR')

    if not core.is_active(cam):
        row = layout.row()
        row.scale_y = 1.4
        row.operator("bokeh_lab.enable", icon='CAMERA_DATA')
        layout.operator_menu_enum("bokeh_lab.test_scene", "kind", icon='SCENE_DATA')
        return

    settings = cam.bokeh_lab
    layout.template_icon_view(settings, "preset", show_labels=True, scale=6.0, scale_popup=5.0)
    row = layout.row(align=True)
    row.prop(settings, "preset", text="")
    row.operator("bokeh_lab.save_preset", text="", icon='ADD')
    row.operator("bokeh_lab.delete_preset", text="", icon='REMOVE')
    layout.operator("bokeh_lab.apply_preset", icon='CHECKMARK').preset = ""

    layout.use_property_split = True
    layout.use_property_decorate = False
    column = layout.column(align=True)
    prop(column, cam, "focal_length", "Focal Length")
    prop(column, cam, "shift_x", "Lens Shift X")
    prop(column, cam, "shift_y", "Lens Shift Y")
    column.separator()
    column.prop(cam.dof, "use_dof", text="Depth of Field")
    sub = column.column(align=True)
    sub.active = cam.dof.use_dof
    sub.prop(cam.dof, "focus_object")
    distance = sub.row()
    distance.active = cam.dof.focus_object is None
    distance.prop(cam.dof, "focus_distance")
    sub.prop(cam.dof, "aperture_fstop")
    column.separator()
    prop(column, cam, "output_mode", "Output")
    layout.operator("bokeh_lab.disable", icon='X')


def draw_flares(_self, layout, cam):
    box = layout.box()
    settings = cam.bokeh_lab
    if not settings.sources:
        box.label(text="Select lamps or glowing objects", icon='INFO')
    for index, item in enumerate(settings.sources):
        row = box.row(align=True)
        row.use_property_split = False
        row.prop(item, "enabled", text="")
        name = item.object.name if item.object else "Missing"
        icon = ICONS.get(item.object.type, 'OBJECT_DATA') if item.object else 'ERROR'
        row.label(text=name, icon=icon, translate=False)
        row.prop(item, "gain", text="")
        row.operator("bokeh_lab.remove_source", text="", icon='X').index = index
    row = box.row(align=True)
    row.operator("bokeh_lab.add_sources", icon='ADD')
    row.operator("bokeh_lab.refresh_sources", text="", icon='FILE_REFRESH')
    rows(layout, cam, FLARE_ROWS)
    layout.operator("bokeh_lab.random_flare", icon='MOD_NOISE')


def _section_drawer(suffix, entries):
    def draw_section(_self, layout, cam):
        rows(layout, cam, entries)
        if suffix == "aperture":
            layout.operator("bokeh_lab.load_image", icon='FILE_IMAGE')
            if core.get(cam, "shape") == 6:
                path = core.get(cam, "aperture_image")
                layout.label(text=os.path.basename(path) or "No image loaded",
                             icon='IMAGE_DATA')
    return draw_section


SPACES = (
    ("DATA", {"bl_space_type": 'PROPERTIES', "bl_region_type": 'WINDOW', "bl_context": "data"}),
    ("VIEW", {"bl_space_type": 'VIEW_3D', "bl_region_type": 'UI', "bl_category": "Bokeh Lab"}),
)


def _poll_data(cls, context):
    return getattr(context, "camera", None) is not None


def _build_classes():
    """The same panels for the camera properties and the sidebar of the viewport."""
    result = []
    for space, attributes in SPACES:
        main_id = "BOKEHLAB_PT_%s_main" % space.lower()
        main = {"bl_idname": main_id, "bl_label": "Bokeh Lab", "draw": draw_main, **attributes}
        if space == "DATA":
            main["poll"] = classmethod(_poll_data)
        result.append(type(main_id, (Panel,), main))
        for suffix, title, draw_section in (
                [(s, t, _section_drawer(s, e)) for s, t, e in SECTIONS]
                + [("flares", "Lens Flares", draw_flares)]):
            name = "BOKEHLAB_PT_%s_%s" % (space.lower(), suffix)
            result.append(type(name, (LensPanel, Panel), {
                "bl_idname": name, "bl_label": title, "bl_parent_id": main_id,
                "draw_section": draw_section, **attributes}))
    return result


classes = _build_classes()


def register():
    global _previews
    import bpy.utils.previews
    _previews = bpy.utils.previews.new()
    folder = os.path.join(os.path.dirname(__file__), "thumbnails")
    for key in presets.LENSES:
        path = os.path.join(folder, key.lower() + ".png")
        if os.path.exists(path):
            _previews.load(key, path, 'IMAGE')
    for cls in classes:
        bpy.utils.register_class(cls)


def unregister():
    global _previews
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)
    if _previews is not None:
        bpy.utils.previews.remove(_previews)
        _previews = None
