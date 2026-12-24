# SPDX-License-Identifier: GPL-3.0-or-later
"""Bokeh Lab - characterful lenses for Cycles."""

bl_info = {
    "name": "Bokeh Lab",
    "author": "Niklas",
    "version": (1, 0, 0),
    "blender": (4, 5, 0),
    "location": "Properties > Camera, 3D Viewport > Sidebar > Bokeh Lab",
    "description": "Swirly, soap bubble, anamorphic and chromatic bokeh and lens flares in Cycles",
    "category": "Camera",
}

import bpy
from bpy.props import (
    BoolProperty, CollectionProperty, EnumProperty, FloatProperty, PointerProperty)
from bpy.types import Object, PropertyGroup

from . import core, flares, i18n, ops, ui


def _update_gain(self, _context):
    flares.sync_gains(self.id_data)


class BokehLabSource(PropertyGroup):
    object: PointerProperty(type=Object)
    enabled: BoolProperty(
        name="Enabled", description="This light creates lens flares", default=True,
        update=_update_gain)
    gain: FloatProperty(
        name="Strength", description="Strength of the flares of this light", default=1.0, min=0.0,
        soft_max=10.0, update=_update_gain)


class BokehLabSettings(PropertyGroup):
    preset: EnumProperty(name="Lens", description="Lens preset", items=ui.preset_items)
    sources: CollectionProperty(type=BokehLabSource)


def register():
    bpy.utils.register_class(BokehLabSource)
    bpy.utils.register_class(BokehLabSettings)
    bpy.types.Camera.bokeh_lab = PointerProperty(type=BokehLabSettings)
    i18n.register(__name__)
    core.register()
    ops.register()
    ui.register()


def unregister():
    ui.unregister()
    ops.unregister()
    core.unregister()
    i18n.unregister(__name__)
    del bpy.types.Camera.bokeh_lab
    bpy.utils.unregister_class(BokehLabSettings)
    bpy.utils.unregister_class(BokehLabSource)
