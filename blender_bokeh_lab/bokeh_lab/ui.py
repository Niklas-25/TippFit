# SPDX-License-Identifier: GPL-3.0-or-later

import os
import textwrap
import zlib

import bpy
from bpy.types import Panel

from . import core, presets

_previews = None

# (panel suffix, title, rows). A row is (parameter, label) or None for a gap.
SECTIONS = (
    ("aperture", "Aperture Shape", (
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
    ("focus", "Tilt, Shift and Split Diopter", (
        ("shift_x", "Lens Shift X"), ("shift_y", "Lens Shift Y"), None,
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


# Detail settings that do nothing while the main setting is zero.
DETAILS = {
    "rim_width": "rim", "onion_rings": "onion", "dust_scale": "dust",
    "cats_eye_compensation": "cats_eye", "loca_type": "loca", "mist_size": "mist",
    "diopter_position": "diopter", "diopter_angle": "diopter", "diopter_softness": "diopter",
    "ghost_count": "ghosts", "ghost_size": "ghosts", "ghost_spread": "ghosts",
    "ghost_dispersion": "ghosts", "ghost_tint": "ghosts", "ghost_variation": "ghosts",
    "flare_seed": "ghosts", "starburst_size": "starburst", "streak_length": "streak",
    "streak_angle": "streak", "streak_tint": "streak", "halo_size": "halo",
}


def is_visible(cam, name):
    if name in DETAILS:
        return core.get(cam, DETAILS[name]) != 0.0
    shape = core.get(cam, "shape")
    if name == "blades":
        return shape in {0, 2, 5}
    if name == "roundness":
        return shape == 0 and core.get(cam, "blades") >= 3
    return True


def rows(layout, cam, entries):
    column = layout.column(align=True)
    for entry in entries:
        if entry is None:
            column.separator()
        elif is_visible(cam, entry[0]):
            prop(column, cam, *entry)


def preset_items(_self, _context):
    translate = bpy.app.translations.pgettext_iface
    items = preset_items.cache
    items.clear()
    for index, (key, (name, description, _camera, _values)) in enumerate(presets.LENSES.items()):
        icon = _previews[key].icon_id if _previews and key in _previews else 0
        # The popup with the pictures does not translate the names itself.
        items.append((key, translate(name), description, icon, index))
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

    draw_lens(layout, cam)
    draw_camera(layout, context, cam)
    layout.label(text="Adjust the look:")


def draw_lens(layout, cam):
    settings = cam.bokeh_lab
    box = layout.box()
    box.label(text="1. Choose a Lens", icon='OUTLINER_OB_CAMERA')
    box.template_icon_view(settings, "preset", show_labels=True, scale=6.0, scale_popup=6.0)
    row = box.row(align=True)
    row.prop(settings, "preset", text="")
    row.operator("bokeh_lab.apply_preset", text="", icon='LOOP_BACK').preset = ""
    row.operator("bokeh_lab.save_preset", text="", icon='ADD')
    row.operator("bokeh_lab.delete_preset", text="", icon='REMOVE')
    if settings.preset in presets.LENSES:
        text = bpy.app.translations.pgettext_tip(presets.LENSES[settings.preset][1])
        column = box.column(align=True)
        column.scale_y = 0.8
        for line in textwrap.wrap(text, 38):
            column.label(text=line, translate=False)


def draw_camera(layout, context, cam):
    iface = bpy.app.translations.pgettext_iface
    box = layout.box()
    box.label(text="2. Set Up the Camera", icon='CAMERA_DATA')
    box.use_property_split = True
    box.use_property_decorate = False

    column = box.column(align=True)
    prop(column, cam, "focal_length", "Focal Length")
    sub = column.column(align=True)
    sub.active = cam.dof.use_dof
    sub.prop(cam.dof, "aperture_fstop", text="Aperture (f)")

    camera = original_values(cam)
    if camera is not None:
        text = iface("Set like original: %s mm, f/%s") % ("%g" % camera[0], "%g" % camera[1])
        same = (abs(core.get(cam, "focal_length") - camera[0]) < 0.01
                and abs(cam.dof.aperture_fstop - camera[1]) < 0.01)
        if same:
            text = iface("Like original: %s mm, f/%s") % ("%g" % camera[0], "%g" % camera[1])
        row = box.row()
        row.enabled = not same
        row.operator("bokeh_lab.original_camera", text=text, icon='CHECKMARK' if same else 'IMPORT',
                     translate=False)

    column = box.column(align=True)
    column.prop(cam.dof, "use_dof", text="Blur (Depth of Field)")
    sub = column.column(align=True)
    sub.active = cam.dof.use_dof
    sub.prop(cam.dof, "focus_object", text="Focus on")
    if cam.dof.focus_object is None:
        sub.prop(cam.dof, "focus_distance", text="Sharp at")
    box.operator("bokeh_lab.focus_selected", icon='RESTRICT_SELECT_OFF')

    blur = 100.0 * core.background_blur(cam, core.camera_object(context, cam))
    if blur <= 0.0:
        box.label(text="No blur: depth of field is off", icon='ERROR')
    else:
        level = "very strong" if blur > 12 else "strong" if blur > 5 else (
            "medium" if blur > 2 else "weak")
        box.label(text=iface("Background blur: %s") % iface(level), translate=False,
                  icon='INFO' if blur > 2 else 'ERROR')
        if blur <= 2:
            box.label(text="Tip: lower f, longer lens or closer focus")


def original_values(cam):
    """Values of the real lens, None if there are none or a preset file is missing."""
    try:
        return presets.load(cam.bokeh_lab.preset)[0]
    except (OSError, ValueError, KeyError):
        return None


def draw_output(_self, layout, cam):
    prop(layout.column(), cam, "output_mode", "Output")
    layout.operator("bokeh_lab.disable", icon='X')


def draw_flares(_self, layout, cam):
    box = layout.box()
    settings = cam.bokeh_lab
    if not settings.sources:
        box.label(text="Flares need a light source", icon='INFO')
        box.label(text="Select a lamp, then click Add Selected")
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
    if not settings.sources:
        return
    rows(layout, cam, FLARE_ROWS)
    if core.get(cam, "ghosts") > 0.0:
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
                + [("flares", "Lens Flares", draw_flares), ("output", "Output and Switch Off", draw_output)]):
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
