# SPDX-License-Identifier: GPL-3.0-or-later
"""Scenes for judging a lens."""

import math
import random

import bpy


def _emission(name, color, strength):
    mat = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0):
        mat.use_nodes = True
    tree = mat.node_tree
    tree.nodes.clear()
    out = tree.nodes.new("ShaderNodeOutputMaterial")
    node = tree.nodes.new("ShaderNodeEmission")
    node.inputs["Color"].default_value = (*color, 1.0)
    node.inputs["Strength"].default_value = strength
    tree.links.new(node.outputs[0], out.inputs[0])
    return mat


def _surface(name, color, roughness):
    mat = bpy.data.materials.new(name)
    if bpy.app.version < (5, 0, 0):
        mat.use_nodes = True
    bsdf = next(n for n in mat.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    return mat


def _mesh_object(scene, name, build, materials, smooth=True):
    import bmesh
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    build(bm)
    for face in bm.faces:
        face.smooth = smooth
    bm.to_mesh(mesh)
    bm.free()
    for mat in materials:
        mesh.materials.append(mat)
    ob = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(ob)
    return ob


def _light_points(scene, name, points, mat):
    """Many small spheres in one mesh. points: (x, y, z, radius)"""
    import bmesh
    from mathutils import Matrix

    def build(bm):
        for x, y, z, r in points:
            bmesh.ops.create_icosphere(
                bm, subdivisions=1, radius=r, matrix=Matrix.Translation((x, y, z)))
    return _mesh_object(scene, name, build, [mat])


def create(kind='NIGHT'):
    """The camera sits at the origin and looks along +Y, focus is at 2 m."""
    scene = bpy.data.scenes.new("Bokeh Lab " + kind.title())
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 256
    scene.cycles.max_bounces = 4
    scene.render.resolution_x = 1280
    scene.render.resolution_y = 720
    scene.view_settings.view_transform = 'AgX'

    world = bpy.data.worlds.new(scene.name)
    if bpy.app.version < (5, 0, 0):
        world.use_nodes = True
    background = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    background.inputs["Color"].default_value = (0.010, 0.014, 0.030, 1.0)
    scene.world = world

    cam = bpy.data.cameras.new("Bokeh Lab Camera")
    cam_ob = bpy.data.objects.new(cam.name, cam)
    cam_ob.rotation_euler = (math.pi / 2, 0.0, 0.0)
    scene.collection.objects.link(cam_ob)
    scene.camera = cam_ob
    cam.lens = 85.0
    cam.dof.use_dof = True
    cam.dof.focus_distance = 2.0
    cam.dof.aperture_fstop = 1.4

    if kind == 'CHART':
        half_x, half_y = 0.2118, 0.1191
        white = _emission("Chart White", (1.0, 1.0, 1.0), 28.0)
        points = []
        for ix in range(-3, 4):
            for iy in range(-2, 3):
                points.append((ix / 3.4 * half_x * 12.0, 12.0, iy / 2.4 * half_y * 12.0, 0.035))
        _light_points(scene, "Chart Lights", points, white)
        return scene

    from mathutils import Vector
    rng = random.Random(7)
    palette = ((1.0, 0.45, 0.12), (1.0, 0.62, 0.28), (1.0, 0.85, 0.6), (0.35, 0.6, 1.0),
               (1.0, 0.16, 0.10), (0.25, 1.0, 0.55), (1.0, 0.3, 0.6))
    weights = (6, 6, 5, 2, 2, 1, 1)
    groups = {i: [] for i in range(len(palette))}
    for _ in range(130):
        y = rng.uniform(7.0, 22.0)
        x = rng.uniform(-0.25, 0.25) * y
        z = rng.triangular(-0.08, 0.14, 0.0) * y
        groups[rng.choices(range(len(palette)), weights)[0]].append(
            (x, y, z, rng.uniform(0.0012, 0.0026) * y))
    for i, points in groups.items():
        if points:
            mat = _emission("City Light %d" % i, palette[i], 22.0)
            _light_points(scene, "City Lights %d" % i, points, mat)

    # Lights in front of the focus plane.
    near = [(rng.choice((-1, 1)) * rng.uniform(0.13, 0.21) * 1.05, 1.05,
             rng.uniform(-0.11, 0.0), 0.0022) for _ in range(5)]
    _light_points(scene, "Foreground Lights", near, _emission("Foreground", (1.0, 0.75, 0.45), 25.0))

    def ground(bm):
        import bmesh
        bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=30.0)
    floor = _mesh_object(scene, "Wet Street", ground, [_surface("Street", (0.02, 0.022, 0.028), 0.22)],
                         False)
    floor.location = (0.0, 25.0, -0.30)

    def figure(bm):
        import bmesh
        bmesh.ops.create_monkey(bm)
    statue = _mesh_object(scene, "Figure", figure, [_surface("Bronze", (0.55, 0.32, 0.16), 0.35)])
    statue.modifiers.new("Subdivision", 'SUBSURF').render_levels = 2
    statue.scale = (0.105,) * 3
    statue.location = (-0.13, 2.05, -0.02)
    statue.rotation_euler = (0.0, 0.0, 0.45)

    def pedestal(bm):
        import bmesh
        bmesh.ops.create_cone(bm, cap_ends=True, segments=64, radius1=0.075, radius2=0.075, depth=0.3)
    base = _mesh_object(scene, "Pedestal", pedestal, [_surface("Stone", (0.25, 0.25, 0.27), 0.6)],
                        False)
    base.location = (-0.13, 2.06, -0.238)

    for name, location, size, energy, color in (
            ("Key", (1.2, 1.0, 0.9), 0.5, 14.0, (1.0, 0.86, 0.72)),
            ("Rim", (-1.4, 3.4, 0.9), 0.4, 22.0, (0.45, 0.65, 1.0))):
        light = bpy.data.lights.new(name, 'AREA')
        light.size = size
        light.energy = energy
        light.color = color
        ob = bpy.data.objects.new(name, light)
        ob.location = location
        # Aim at the figure.
        ob.rotation_euler = (statue.location - Vector(location)).to_track_quat('-Z', 'Y').to_euler()
        scene.collection.objects.link(ob)

    lamp = bpy.data.lights.new("Street Lamp", 'POINT')
    lamp.energy = 60.0
    lamp.color = (1.0, 0.85, 0.65)
    lamp.shadow_soft_size = 0.03
    lamp_ob = bpy.data.objects.new("Street Lamp", lamp)
    lamp_ob.location = (0.85, 8.0, 0.66)
    scene.collection.objects.link(lamp_ob)
    return scene
