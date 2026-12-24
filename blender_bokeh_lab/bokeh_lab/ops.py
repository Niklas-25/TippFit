# SPDX-License-Identifier: GPL-3.0-or-later

import random

import bpy
from bpy.props import EnumProperty, IntProperty, StringProperty
from bpy.types import Operator
from bpy_extras.io_utils import ImportHelper

from . import core, flares, presets, testscene


class CameraOperator:
    bl_options = {'REGISTER', 'UNDO'}

    @classmethod
    def poll(cls, context):
        cam = core.active_camera(context)
        return cam is not None and cam.library is None


class LensOperator(CameraOperator):
    @classmethod
    def poll(cls, context):
        return super().poll(context) and core.is_active(core.active_camera(context))


class BOKEHLAB_OT_enable(CameraOperator, Operator):
    bl_idname = "bokeh_lab.enable"
    bl_label = "Enable Bokeh Lab"
    bl_description = "Replace the lens of the active camera with a simulated one"

    def execute(self, context):
        cam = core.active_camera(context)
        try:
            core.enable(cam)
        except Exception as ex:
            self.report({'ERROR'}, "Shader could not be compiled: %s" % ex)
            return {'CANCELLED'}
        flares.rebuild(cam, context)
        problem = core.device_problem(context)
        if problem:
            self.report({'WARNING'}, problem)
        return {'FINISHED'}


class BOKEHLAB_OT_disable(LensOperator, Operator):
    bl_idname = "bokeh_lab.disable"
    bl_label = "Disable"
    bl_description = "Return to the previous camera type. The lens settings are kept"

    def execute(self, context):
        core.disable(core.active_camera(context))
        return {'FINISHED'}


class BOKEHLAB_OT_apply_preset(LensOperator, Operator):
    bl_idname = "bokeh_lab.apply_preset"
    bl_label = "Reset Look"
    bl_description = "Discard your changes and load the look of the selected lens again"

    preset: StringProperty(options={'SKIP_SAVE'})

    def execute(self, context):
        cam = core.active_camera(context)
        identifier = self.preset or cam.bokeh_lab.preset
        try:
            presets.load(identifier)
        except (OSError, ValueError, KeyError) as ex:
            self.report({'ERROR'}, "Preset could not be loaded: %s" % ex)
            return {'CANCELLED'}
        # Selecting a lens applies it.
        cam.bokeh_lab.preset = identifier
        return {'FINISHED'}


class BOKEHLAB_OT_original_camera(LensOperator, Operator):
    bl_idname = "bokeh_lab.original_camera"
    bl_label = "Use Original Values"
    bl_description = ("Set focal length and aperture of the camera to the values of the real lens. "
                      "This changes the framing")

    def execute(self, context):
        cam = core.active_camera(context)
        camera, _values = presets.load(cam.bokeh_lab.preset)
        if camera is None:
            return {'CANCELLED'}
        core.set_params(cam, {"focal_length": camera[0]})
        cam.dof.use_dof = True
        cam.dof.aperture_fstop = camera[1]
        return {'FINISHED'}


class BOKEHLAB_OT_focus_selected(LensOperator, Operator):
    bl_idname = "bokeh_lab.focus_selected"
    bl_label = "Focus on Selected Object"
    bl_description = "Keep the selected object in focus, even if it or the camera moves"

    def execute(self, context):
        cam = core.active_camera(context)
        candidates = [ob for ob in context.selected_objects if ob.data != cam]
        if not candidates:
            self.report({'WARNING'}, "Select the object that should be in focus first")
            return {'CANCELLED'}
        active = context.view_layer.objects.active
        cam.dof.focus_object = active if active in candidates else candidates[0]
        cam.dof.use_dof = True
        return {'FINISHED'}


class BOKEHLAB_OT_save_preset(LensOperator, Operator):
    bl_idname = "bokeh_lab.save_preset"
    bl_label = "Save Lens"
    bl_description = "Save the current lens as your own preset"

    name: StringProperty(name="Name", default="My Lens")

    def invoke(self, context, _event):
        return context.window_manager.invoke_props_dialog(self)

    def execute(self, context):
        cam = core.active_camera(context)
        try:
            name = presets.save_user(
                self.name, (core.get(cam, "focal_length"), cam.dof.aperture_fstop),
                core.lens_values(cam))
        except (OSError, ValueError) as ex:
            self.report({'ERROR'}, "Preset could not be saved: %s" % ex)
            return {'CANCELLED'}
        cam.bokeh_lab.preset = presets.USER_PREFIX + name
        return {'FINISHED'}


class BOKEHLAB_OT_delete_preset(LensOperator, Operator):
    bl_idname = "bokeh_lab.delete_preset"
    bl_label = "Delete Lens"
    bl_description = "Delete the selected own preset"

    @classmethod
    def poll(cls, context):
        return super().poll(context) and core.active_camera(
            context).bokeh_lab.preset.startswith(presets.USER_PREFIX)

    def invoke(self, context, event):
        return context.window_manager.invoke_confirm(self, event)

    def execute(self, context):
        cam = core.active_camera(context)
        name = cam.bokeh_lab.preset[len(presets.USER_PREFIX):]
        cam.bokeh_lab.preset = "NEUTRAL"
        try:
            presets.delete_user(name)
        except OSError as ex:
            self.report({'ERROR'}, "Preset could not be deleted: %s" % ex)
            return {'CANCELLED'}
        return {'FINISHED'}


class BOKEHLAB_OT_load_image(LensOperator, Operator, ImportHelper):
    bl_idname = "bokeh_lab.load_image"
    bl_label = "Load Aperture Image"
    bl_description = "Use a black and white image as aperture. White lets light through"

    filter_glob: StringProperty(
        default="*.png;*.jpg;*.jpeg;*.tif;*.tiff;*.exr;*.bmp", options={'HIDDEN'})

    def execute(self, context):
        import numpy as np
        path = bpy.path.abspath(self.filepath)
        try:
            image = bpy.data.images.load(path, check_existing=False)
        except RuntimeError as ex:
            self.report({'ERROR'}, str(ex))
            return {'CANCELLED'}
        try:
            image.colorspace_settings.name = 'Non-Color'
            pixels = np.empty(len(image.pixels), dtype=np.float32)
            image.pixels.foreach_get(pixels)
            channels = image.channels
        finally:
            bpy.data.images.remove(image)
        pixels = pixels.reshape(-1, channels) if channels else pixels
        mean = float(pixels[:, :min(channels, 3)].mean()) if pixels.size else 0.0
        if mean <= 1e-5:
            self.report({'ERROR'}, "The image is black or could not be read")
            return {'CANCELLED'}
        core.set_params(core.active_camera(context), {
            "aperture_image": path, "image_gain": 1.0 / mean, "shape": 6})
        return {'FINISHED'}


class BOKEHLAB_OT_add_sources(LensOperator, Operator):
    bl_idname = "bokeh_lab.add_sources"
    bl_label = "Add Selected"
    bl_description = ("Use the selected lamps, glowing objects or empties as sources of lens "
                      "flares. Place an empty in front of the sun of an HDRI")

    def execute(self, context):
        cam = core.active_camera(context)
        sources = cam.bokeh_lab.sources
        known = {item.object for item in sources}
        added = 0
        for ob in context.selected_objects:
            if ob in known or ob.type not in {
                    'LIGHT', 'MESH', 'EMPTY', 'CURVE', 'SURFACE', 'META', 'FONT'}:
                continue
            if len(sources) >= flares.MAX_SOURCES:
                self.report({'WARNING'}, "At most %d sources are possible" % flares.MAX_SOURCES)
                break
            item = sources.add()
            item.object = ob
            added += 1
        if not added:
            self.report({'WARNING'}, "Select lamps, glowing objects or empties first")
            return {'CANCELLED'}
        flares.rebuild(cam, context)
        if not any(core.get(cam, n) > 0.0 for n in
                   ("ghosts", "starburst", "streak", "halo", "veil")):
            core.set_params(cam, {"ghosts": 1.0, "starburst": 1.0, "veil": 0.5})
        return {'FINISHED'}


class BOKEHLAB_OT_remove_source(LensOperator, Operator):
    bl_idname = "bokeh_lab.remove_source"
    bl_label = "Remove Source"
    bl_description = "Remove this light source from the lens flares"

    index: IntProperty()

    def execute(self, context):
        cam = core.active_camera(context)
        if not 0 <= self.index < len(cam.bokeh_lab.sources):
            return {'CANCELLED'}
        flares.remove_source(cam, self.index, context)
        return {'FINISHED'}


class BOKEHLAB_OT_refresh_sources(LensOperator, Operator):
    bl_idname = "bokeh_lab.refresh_sources"
    bl_label = "Refresh Sources"
    bl_description = "Read the size of the light sources again, e.g. after changing a lamp"

    def execute(self, context):
        flares.refresh(core.active_camera(context), context)
        return {'FINISHED'}


class BOKEHLAB_OT_random_flare(LensOperator, Operator):
    bl_idname = "bokeh_lab.random_flare"
    bl_label = "New Lens Design"
    bl_description = "Random arrangement of the ghosts"

    def execute(self, context):
        core.set_params(core.active_camera(context), {"flare_seed": random.randint(1, 9999)})
        return {'FINISHED'}


class BOKEHLAB_OT_test_scene(Operator):
    bl_idname = "bokeh_lab.test_scene"
    bl_label = "Create Test Scene"
    bl_description = "New scene with light points in front of and behind the focus plane"
    bl_options = {'REGISTER', 'UNDO'}

    kind: EnumProperty(items=(
        ('NIGHT', "Night", "Figure in front of city lights"),
        ('CHART', "Chart", "Regular grid of light points"),
    ))

    def execute(self, context):
        scene = testscene.create(self.kind)
        if context.window is not None:
            context.window.scene = scene
        cam = scene.camera.data
        core.enable(cam)
        lamp = next((ob for ob in scene.objects if ob.name.startswith("Street Lamp")), None)
        if lamp is not None:
            cam.bokeh_lab.sources.add().object = lamp
        flares.rebuild(cam, context)
        return {'FINISHED'}


classes = (
    BOKEHLAB_OT_enable,
    BOKEHLAB_OT_disable,
    BOKEHLAB_OT_apply_preset,
    BOKEHLAB_OT_original_camera,
    BOKEHLAB_OT_focus_selected,
    BOKEHLAB_OT_save_preset,
    BOKEHLAB_OT_delete_preset,
    BOKEHLAB_OT_load_image,
    BOKEHLAB_OT_add_sources,
    BOKEHLAB_OT_remove_source,
    BOKEHLAB_OT_refresh_sources,
    BOKEHLAB_OT_random_flare,
    BOKEHLAB_OT_test_scene,
)


def register():
    for cls in classes:
        bpy.utils.register_class(cls)


def unregister():
    for cls in reversed(classes):
        bpy.utils.unregister_class(cls)
