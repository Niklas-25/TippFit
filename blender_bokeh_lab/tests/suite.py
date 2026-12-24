# SPDX-License-Identifier: GPL-3.0-or-later
"""Tests, run inside Blender:

    blender -b --factory-startup -P suite.py -- [group ...]
"""

import math
import os
import sys
import tempfile
import time
import traceback

import bpy
import numpy as np

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)
import bokeh_lab  # noqa: E402
from bokeh_lab import core, flares, i18n, presets, testscene, ui  # noqa: E402

TMP = tempfile.mkdtemp(prefix="bokeh_lab_test_")
GROUPS = {}


def test(group):
    def wrap(func):
        GROUPS.setdefault(group, []).append(func)
        return func
    return wrap


# ---------------------------------------------------------------- helpers

def new_scene(background=0.0, lens=50.0, res=(96, 64), samples=64):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if not hasattr(bpy.types.Camera, "bokeh_lab"):
        bokeh_lab.register()
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.use_adaptive_sampling = False
    scene.cycles.pixel_filter_type = 'BOX'
    scene.render.resolution_x, scene.render.resolution_y = res
    world = bpy.data.worlds.new("World")
    if bpy.app.version < (5, 0, 0):
        world.use_nodes = True
    node = next(n for n in world.node_tree.nodes if n.type == 'BACKGROUND')
    node.inputs["Color"].default_value = (background,) * 3 + (1.0,)
    scene.world = world
    cam = bpy.data.cameras.new("Cam")
    ob = bpy.data.objects.new("Cam", cam)
    ob.rotation_euler = (math.pi / 2, 0, 0)
    scene.collection.objects.link(ob)
    scene.camera = ob
    cam.lens = lens
    cam.dof.use_dof = True
    cam.dof.focus_distance = 2.0
    cam.dof.aperture_fstop = 1.4
    return scene, cam


def render(scene=None):
    scene = scene or bpy.context.scene
    path = os.path.join(TMP, "render.exr")
    settings = scene.render.image_settings
    settings.file_format = 'OPEN_EXR'
    settings.color_mode = 'RGBA'
    settings.color_depth = '32'
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True, scene=scene.name)
    image = bpy.data.images.load(path, check_existing=False)
    image.colorspace_settings.name = 'Non-Color'
    w, h = image.size
    pixels = np.empty(w * h * 4, dtype=np.float32)
    image.pixels.foreach_get(pixels)
    bpy.data.images.remove(image)
    return pixels.reshape(h, w, 4).astype(float)


def lights(points, strength=50.0, color=(1, 1, 1), name="Lights"):
    mat = testscene._emission(name, color, strength)
    return testscene._light_points(bpy.context.scene, name, points, mat)


def close(a, b, tolerance, what=""):
    assert abs(a - b) <= tolerance, "%s: %.5g, expected %.5g +- %.3g" % (what, a, b, tolerance)


def moments(img):
    """Centroid and covariance of the brightness in pixels."""
    lum = img[..., :3].sum(2)
    y, x = np.mgrid[:lum.shape[0], :lum.shape[1]]
    total = lum.sum()
    cx, cy = (lum * x).sum() / total, (lum * y).sum() / total
    dx, dy = x - cx, y - cy
    cov = np.array([[(lum * dx * dx).sum(), (lum * dx * dy).sum()],
                    [(lum * dx * dy).sum(), (lum * dy * dy).sum()]]) / total
    return (cx, cy), cov


def radial(img, center, bins, r_max, channel=None):
    values = img[..., channel] if channel is not None else img[..., :3].mean(2)
    y, x = np.mgrid[:values.shape[0], :values.shape[1]]
    r = np.hypot(x - center[0], y - center[1])
    return np.array([values[(r >= a) & (r < b)].mean() for a, b in
                     zip(np.linspace(0, r_max, bins + 1)[:-1], np.linspace(0, r_max, bins + 1)[1:])])


# ------------------------------------------------- comparison with Blender's camera

def _checker_scene(**kwargs):
    scene, cam = new_scene(background=0.05, **kwargs)
    rng = np.random.default_rng(3)
    for i in range(14):
        y = rng.uniform(1.0, 14.0)
        lights([(rng.uniform(-0.4, 0.4) * y, y, rng.uniform(-0.3, 0.3) * y, 0.05 * y)],
               rng.uniform(0.3, 1.5), tuple(rng.uniform(0.2, 1, 3)), "L%d" % i)
    return scene, cam


def _compare(scene, cam, tolerance, what):
    cam.type = 'PERSP'
    reference = render()
    core.enable(cam)
    ours = render()
    core.disable(cam)
    error = np.abs(ours - reference)[..., :3].mean()
    assert reference[..., :3].std() > 0.05, "reference image is empty"
    assert error < tolerance, "%s: mean error %.4f" % (what, error)


@test("reference")
def matches_perspective_without_dof():
    scene, cam = _checker_scene(samples=32)
    core.enable(cam)
    core.disable(cam)
    cam.dof.use_dof = False
    for fit in ('AUTO', 'HORIZONTAL', 'VERTICAL'):
        for res in ((96, 54), (54, 96)):
            cam.sensor_fit = fit
            scene.render.resolution_x, scene.render.resolution_y = res
            _compare(scene, cam, 0.012, "%s %s" % (fit, res))


@test("reference")
def matches_perspective_with_shift_and_pixel_aspect():
    scene, cam = _checker_scene(samples=32)
    core.enable(cam)
    core.disable(cam)
    cam.dof.use_dof = False
    cam.shift_x, cam.shift_y = 0.12, -0.08
    _compare(scene, cam, 0.012, "shift landscape")
    scene.render.resolution_x, scene.render.resolution_y = 54, 96
    _compare(scene, cam, 0.012, "shift portrait")
    cam.shift_x = cam.shift_y = 0.0
    scene.render.resolution_x, scene.render.resolution_y = 96, 54
    scene.render.pixel_aspect_x = 1.5
    _compare(scene, cam, 0.012, "pixel aspect")


@test("reference")
def matches_perspective_with_dof():
    for lens, fstop in ((50.0, 0.5), (100.0, 1.4)):
        scene, cam = _checker_scene(lens=lens, samples=256)
        cam.dof.aperture_fstop = fstop
        _compare(scene, cam, 0.012, "dof %s mm" % lens)


@test("reference")
def native_aperture_ratio():
    scene, cam = _checker_scene(lens=100.0, samples=256)
    cam.dof.aperture_ratio = 2.0
    _compare(scene, cam, 0.012, "aperture ratio")


# ------------------------------------------------------------- energy

def _corner_and_center(img):
    h, w = img.shape[:2]
    return img[h // 2 - 4:h // 2 + 4, w // 2 - 4:w // 2 + 4, :3].mean((0, 1)), \
        img[:3, :3, :3].mean((0, 1))


@test("energy")
def exposure_is_preserved():
    """In front of a uniform background no effect may change brightness or colour."""
    scene, cam = new_scene(background=1.0, res=(48, 32), samples=256)
    core.enable(cam)
    cases = {
        "rim": {"rim": 0.6}, "apodization": {"apodization": 0.8}, "donut": {"obstruction": 0.6},
        "onion": {"onion": 1.0}, "polygon": {"blades": 5}, "round": {"blades": 6, "roundness": .5},
        "concave": {"blades": 6, "roundness": -1.0}, "heart": {"shape": 1},
        "star": {"shape": 2, "blades": 5}, "cross": {"shape": 3}, "snow": {"shape": 4},
        "flower": {"shape": 5, "blades": 6}, "loca": {"loca": 0.5}, "lateral": {"lateral_ca": .05},
        "swirl": {"swirl": 2.0}, "spherical": {"spherical": 3.0, "coma": 1.0},
        "mist": {"mist": 0.5}, "anamorphic": {"squeeze": 2.0, "anamorphic_astigmatism": 0.3},
        "tilt": {"tilt_x": 3.0, "diopter": 2.0}, "distortion": {"distortion": 0.3},
        "compensated": {"cats_eye": 1.0, "cats_eye_compensation": 1.0},
    }
    for name, values in cases.items():
        core.apply_lens(cam, values)
        rgb = render()[..., :3].mean((0, 1))
        for c in range(3):
            close(rgb[c], 1.0, 0.012, "%s channel %d" % (name, c))


@test("energy")
def cats_eye_darkens_like_the_overlap_of_two_discs():
    scene, cam = new_scene(background=1.0, res=(48, 32), samples=512)
    core.enable(cam)
    core.apply_lens(cam, {"cats_eye": 1.0})
    center, corner = _corner_and_center(render())
    # Mean image height of the 3x3 pixels in the corner.
    ys, xs = np.mgrid[0:3, 0:3]
    d = np.hypot((xs + .5 - 24), (ys + .5 - 16)) / math.hypot(24, 16)
    overlap = 2 / math.pi * (np.arccos(d / 2) - d / 2 * np.sqrt(1 - d * d / 4))
    close(corner.mean(), overlap.mean(), 0.02, "corner")
    assert center.mean() > 0.85


# ------------------------------------------------------------- bokeh shapes

def _single_bokeh(values, position=(0, 12, 0, 0.02), res=(96, 96), samples=512, fstop=1.4,
                  strength=100.0):
    """One ball, at f/1.4 with a radius of 16 pixels."""
    scene, cam = new_scene(lens=200.0, res=res, samples=samples)
    cam.dof.aperture_fstop = fstop
    lights([position], strength)
    core.enable(cam)
    core.apply_lens(cam, values)
    return render()


# Bokeh radius in pixels: f^2/(2N) (1/F - 1/z) / sensor * pixels
def _expected_radius(z=12.0, lens=0.2, fstop=1.4, res=96, focus=2.0):
    return lens * lens / (2 * fstop) * abs(1 / focus - 1 / z) / 0.036 * res


@test("shapes")
def disc_has_the_size_of_the_formula():
    img = _single_bokeh({})
    _, cov = moments(img)
    # A uniform disc with radius R has a variance of R^2/4 per axis.
    r = 2 * math.sqrt(cov.trace() / 2)
    # The light is itself a disc.
    light = 0.02 / 12 * 0.2 / 0.036 * 96
    close(r, math.hypot(_expected_radius(), light), 0.25, "radius")


@test("shapes")
def soap_bubble_rim_and_donut():
    r = _expected_radius()
    img = _single_bokeh({"rim": 0.5, "rim_width": 0.12}, samples=1024)
    profile = radial(img, (47.5, 47.5), 10, r)
    assert max(profile[8:]) > 1.8 * profile[2], "no rim: %s" % profile
    img = _single_bokeh({"obstruction": 0.6})
    profile = radial(img, (47.5, 47.5), 10, r)
    assert profile[0] < 0.02 * profile[7], "center is not dark: %s" % profile
    img = _single_bokeh({"apodization": 0.8})
    profile = radial(img, (47.5, 47.5), 10, r)
    assert profile[0] > 3 * profile[8], "no gradient: %s" % profile


@test("aberrations")
def spherical_aberration_flips_at_the_focus_plane():
    near = (0, 1.1, 0, 0.002)
    far = (0, 12, 0, 0.02)

    def edge_ratio(position):
        img = _single_bokeh({"spherical": 1.8}, position, samples=1024)
        _, cov = moments(img)
        r = 2 * math.sqrt(cov.trace() / 2)
        profile = radial(img, (47.5, 47.5), 8, r)
        return profile[6] / profile[1]
    background, foreground = edge_ratio(far), edge_ratio(near)
    assert background > 1.2, "background has no hard edge: %.2f" % background
    assert foreground < 0.8, "foreground is not soft: %.2f" % foreground


@test("aberrations")
def longitudinal_ca_changes_colour_across_focus():
    def fringe(position):
        img = _single_bokeh({"loca": 0.25, "loca_type": 1.0}, position, samples=2048)
        size = [np.sqrt(moments(np.repeat(img[..., c:c + 1], 3, 2))[1].trace()) for c in range(3)]
        return size[1] / (0.5 * (size[0] + size[2]))
    behind, front = fringe((0, 12, 0, 0.02)), fringe((0, 1.1, 0, 0.002))
    assert behind > 1.08, "no green edge behind focus: %.3f" % behind
    assert front < 0.95, "no magenta edge in front of focus: %.3f" % front


@test("shapes")
def anamorphic_bokeh_is_oval():
    img = _single_bokeh({"squeeze": 2.0}, position=(0, 12, 0, 0.015), strength=170, samples=1024)
    _, cov = moments(img)
    close(math.sqrt(cov[1, 1] / cov[0, 0]), 2.0, 0.12, "height / width")


@test("aberrations")
def swirl_is_tangential():
    def model(x, z):
        """The cat's eye computed directly for each pixel."""
        row, column = np.mgrid[:96, :96]
        slope_x = (column - 47.5) * 0.036 / 96 / 0.2
        slope_y = (row - 47.5) * 0.036 / 96 / 0.2
        corner = 0.09 * math.sqrt(2)
        blur = 0.2 / 2.8 / 2.0 * (10 / 12)
        px, py = (slope_x - x) / blur, (slope_y - z) / blur
        inside = (np.hypot(px, py) < 1) & (
            np.hypot(px + 1.5 * slope_x / corner, py + 1.5 * slope_y / corner) < 1)
        return np.repeat(inside[..., None], 4, 2).astype(float)

    def ratio(img, x, z):
        _, cov = moments(img)
        direction = np.array([x, z]) / math.hypot(x, z)
        tangent = np.array([-direction[1], direction[0]])
        return math.sqrt((tangent @ cov @ tangent) / (direction @ cov @ direction))
    for x, z in ((0.055, 0.0), (0.0, 0.055), (0.04, 0.04)):
        position = (x * 12, 12, z * 12, 0.02)
        img = _single_bokeh({"cats_eye": 1.5}, position)
        close(ratio(img, x, z), ratio(model(x, z), x, z), 0.07, "cat's eye at %s" % ((x, z),))
        img = _single_bokeh({"swirl": 2.0}, position)
        assert ratio(img, x, z) > 1.2, "swirl at %s" % ((x, z),)


@test("shapes")
def heart_is_upright_behind_and_flipped_in_front():
    def skew(position):
        img = _single_bokeh({"shape": 1}, position)
        lum = img[..., :3].sum(2)
        rows = np.nonzero(lum.sum(1) > lum.sum() * 1e-3)[0]
        # EXR rows are read bottom up. The lower tip is narrow, the top is wide.
        width = (lum > lum.max() * 0.2).sum(1)
        return width[rows[-1] - 4] - width[rows[0] + 4]
    assert skew((0, 12, 0, 0.02)) > 3
    assert skew((0, 1.1, 0, 0.002)) < -3


@test("shapes")
def image_aperture():
    path = os.path.join(TMP, "aperture.png")
    image = bpy.data.images.new("A", 64, 64)
    px = np.zeros((64, 64, 4), np.float32)
    px[..., 3] = 1
    px[:, 32:, :3] = 1  # only the right half lets light through
    image.pixels.foreach_set(px.ravel())
    image.filepath_raw = path
    image.file_format = 'PNG'
    image.save()
    scene, cam = new_scene(background=1.0, res=(48, 32), samples=256)
    core.enable(cam)
    assert bpy.ops.bokeh_lab.load_image(filepath=path) == {'FINISHED'}
    close(render()[..., :3].mean(), 1.0, 0.015, "exposure")
    img = _single_bokeh({"shape": 6, "aperture_image": path, "image_gain": 2.0})
    (cx, _), _ = moments(img)
    assert cx > 47.5 + 0.3 * _expected_radius(), "wrong half: %.1f" % cx


@test("aberrations")
def split_diopter_and_tilt_move_the_focus():
    def size(values, position):
        return moments(_single_bokeh(values, position, samples=256))[1].trace()
    left, right = (-0.045 * 1.2, 1.2, 0, 0.002), (0.045 * 1.2, 1.2, 0, 0.002)
    # 1/1.2 - 1/2 = 0.333 dpt brings an object at 1.2 m into focus.
    values = {"diopter": 1 / 1.2 - 1 / 2, "diopter_softness": 0.0}
    assert size(values, right) < 0.05 * size(values, left)
    assert size({"tilt_x": 5.0}, right) < size({}, right) < size({"tilt_x": 5.0}, left)


# ------------------------------------------------------------- flares

FLARES = {"ghosts": 1.0, "starburst": 1.0, "blades": 6, "streak": 0.5, "halo": 0.5, "veil": 1.0}


def _flare_scene(kind='POINT', location=(1.0, 6.0, 0.8), samples=64, res=(96, 64), size=0.05):
    scene, cam = new_scene(res=res, samples=samples)
    light = bpy.data.lights.new("Lamp", kind)
    light.energy = 100.0
    if kind == 'POINT':
        light.shadow_soft_size = size
    ob = bpy.data.objects.new("Lamp", light)
    ob.location = location
    scene.collection.objects.link(ob)
    core.enable(cam)
    core.apply_lens(cam, FLARES)
    ob.select_set(True)
    assert bpy.ops.bokeh_lab.add_sources() == {'FINISHED'}
    return scene, cam, ob


@test("flares")
def flares_are_additive_and_split_correctly():
    scene, cam, _ob = _flare_scene(samples=512)
    parts = []
    for mode in (0, 1, 2):
        core.set_params(cam, {"output_mode": mode})
        parts.append(render()[..., :3])
    both, image, flare = (p.mean() for p in parts)
    assert flare > 1e-4, "no flares"
    close(both, image + flare, 0.02 * both, "image + flares")


@test("flares")
def flares_disappear_behind_objects():
    scene, cam, _ob = _flare_scene()
    core.set_params(cam, {"output_mode": 2})
    visible = render()[..., :3].mean()
    bpy.ops.mesh.primitive_cube_add(size=0.6, location=(0.5, 3.0, 0.4))
    hidden = render()[..., :3].mean()
    assert visible > 1e-4 and hidden < 0.01 * visible, (visible, hidden)


@test("flares")
def flares_from_outside_the_frame_and_not_from_behind():
    scene, cam, ob = _flare_scene(location=(3.0, 6.0, 0.0))
    core.set_params(cam, {"output_mode": 2})
    assert render()[..., :3].mean() > 1e-5, "light outside of the frame creates no flare"
    # Also checks that the drivers follow the light.
    ob.location = (0.5, -6.0, 0.0)
    assert render()[..., :3].max() == 0.0, "light behind the camera creates a flare"


@test("flares")
def flare_energy_is_independent_of_the_lamp_size():
    values = []
    for size in (0.02, 0.1):
        scene, cam, _ob = _flare_scene(size=size, samples=128)
        core.set_params(cam, {"output_mode": 2})
        values.append(render()[..., :3].mean())
    close(values[1] / values[0], 1.0, 0.04, "ratio")


@test("flares")
def proxies_are_as_bright_as_the_lamps():
    """Light a floor with the lamp, then only with its proxy."""
    for kind in ('POINT', 'AREA', 'SUN'):
        scene, cam = new_scene(res=(32, 32), samples=512)
        cam.dof.use_dof = False
        scene.camera.location = (0, 0, 3)
        scene.camera.rotation_euler = (0, 0, 0)
        scene.cycles.max_bounces = 1
        bpy.ops.mesh.primitive_plane_add(size=50, location=(0, 0, 0))
        light = bpy.data.lights.new("Lamp", kind)
        light.energy = 5.0 if kind == 'SUN' else 200.0
        light.color = (1.0, 0.5, 0.25)
        if kind == 'POINT':
            light.shadow_soft_size = 0.3
        elif kind == 'AREA':
            light.shape, light.size, light.size_y = 'RECTANGLE', 1.0, 0.5
        else:
            light.angle = 0.3
        ob = bpy.data.objects.new("Lamp", light)
        ob.location = (0.0, 0.0, 0.0 if kind == 'SUN' else 4.0)
        scene.collection.objects.link(ob)
        bpy.context.view_layer.update()
        reference = render()[..., :3].mean((0, 1))
        proxy = flares.create_proxy(ob, 60.0, scene.collection)
        both = render()[..., :3].mean((0, 1))
        assert np.allclose(both, reference, rtol=0.02), "%s: proxy changes the lighting" % kind
        for flag in ("diffuse", "glossy", "transmission", "volume_scatter", "shadow"):
            setattr(proxy, "visible_" + flag, True)
        # Hide the lamp only from the render, the drivers keep reading it.
        ob.hide_render = True
        alone = render()[..., :3].mean((0, 1))
        assert np.allclose(alone, reference, rtol=0.015), "%s: %s instead of %s" % (
            kind, alone, reference)


@test("flares")
def eight_sources_and_removal():
    scene, cam = new_scene(res=(48, 32), samples=16)
    core.enable(cam)
    core.apply_lens(cam, FLARES)
    core.set_params(cam, {"output_mode": 2})
    for i in range(9):
        ob = lights([(0, 0, 0, 0.05)], 100.0, name="S%d" % i)
        ob.location = (0.3 * (i - 4), 5.0, 0.2)
        ob.select_set(True)
    bpy.ops.bokeh_lab.add_sources()
    assert len(cam.bokeh_lab.sources) == 8 and core.get(cam, "light_count") == 8
    full = render()[..., :3].mean()
    for index in range(4):
        cam.bokeh_lab.sources[index].enabled = False
    half = render()[..., :3].mean()
    assert 0.3 * full < half < 0.7 * full, (full, half)
    for _ in range(8):
        bpy.ops.bokeh_lab.remove_source(index=0)
    assert core.get(cam, "light_count") == 0
    assert render()[..., :3].max() == 0.0
    drivers = {d.data_path for d in cam.animation_data.drivers}
    assert drivers == set(core.DRIVEN.values()), drivers


@test("flares")
def refresh_keeps_other_cameras_working():
    scene, cam, ob = _flare_scene(samples=16)
    second = bpy.data.cameras.new("Second")
    core.enable(second)
    second.bokeh_lab.sources.add().object = ob
    second_ob = bpy.data.objects.new("Second", second)
    scene.collection.objects.link(second_ob)
    flares.rebuild(second, bpy.context)
    meshes, materials = len(bpy.data.meshes), len(bpy.data.materials)
    ob.data.shadow_soft_size = 0.2
    assert bpy.ops.bokeh_lab.refresh_sources() == {'FINISHED'}
    bpy.context.view_layer.update()
    for camera in (cam, second):
        row = core.get(camera, "lights_a")[:4]
        assert np.allclose(row, (1.0, 6.0, 0.8, 0.2), atol=0.005), (camera.name, row)
    assert (len(bpy.data.meshes), len(bpy.data.materials)) == (meshes, materials)


@test("flares")
def object_with_origin_outside_gets_an_anchor():
    scene, cam = new_scene(res=(48, 32), samples=16)
    core.enable(cam)
    core.apply_lens(cam, FLARES)
    core.set_params(cam, {"output_mode": 2})
    ob = lights([(0.5, 6.0, 0.3, 0.05)], 100.0)
    ob.select_set(True)
    bpy.ops.bokeh_lab.add_sources()
    assert render()[..., :3].mean() > 1e-5
    bpy.ops.bokeh_lab.remove_source(index=0)
    assert not ob.children


# ------------------------------------------------------------- integration

@test("addon")
def presets_are_valid():
    _scene, cam = new_scene(res=(24, 16), samples=4)
    core.enable(cam)
    names = set(core.lens_param_names(cam))
    for key, (_name, _description, camera, values) in presets.LENSES.items():
        assert set(values) <= names, (key, set(values) - names)
        # Selecting is enough, no button needed.
        cam.bokeh_lab.preset = key
        assert ui.original_values(cam) == camera
        for name, value in values.items():
            meta = core.params(cam).id_properties_ui(name).as_dict()
            if isinstance(value, (int, float)) and "min" in meta:
                assert meta["min"] <= value <= meta["max"], (key, name)
        stored = core.lens_values(cam)
        assert set(stored) == set(values), (key, set(stored) ^ set(values))
        img = render()
        assert np.isfinite(img).all(), key


@test("addon")
def defaults_match_the_shader():
    _scene, cam = new_scene()
    core.enable(cam)
    cam.lens = 50.0
    defaults = core.shader_defaults()
    assert set(defaults) == set(core.params(cam).keys())
    for name, value in defaults.items():
        assert np.array_equal(core.get(cam, name), value) or np.allclose(
            core.get(cam, name), value), name
        if isinstance(value, float):
            shown = core.params(cam).id_properties_ui(name).as_dict()["default"]
            close(shown, value, 1e-6, name)
    for name, count in (("shape", 7), ("output_mode", 3)):
        core.set_params(cam, {name: 1})
        items = core.params(cam).id_properties_ui(name).as_dict().get("items", ())
        assert len(items) == count, (name, items)
        missing = [item[1] for item in items if item[1] not in i18n.GERMAN]
        assert not missing, missing
    assert core.params(cam).id_properties_ui("rotation").as_dict()["subtype"] == 'ANGLE'
    core.set_params(cam, {"streak_tint": (1, 0, 0), "squeeze": 3.0})
    core.reset(cam)
    assert np.allclose(core.get(cam, "streak_tint"), (0.15, 0.4, 1.0))
    assert core.get(cam, "squeeze") == 1.0


@test("addon")
def user_presets():
    _scene, cam = new_scene()
    core.enable(cam)
    core.apply_lens(cam, {"swirl": 1.25, "ghost_tint": (0.1, 0.2, 0.3), "blades": 7})
    cam.dof.aperture_fstop = 2.8
    presets.user_directory = lambda: TMP
    try:
        assert bpy.ops.bokeh_lab.save_preset(name="Test/Lens ä") == {'FINISHED'}
        assert cam.bokeh_lab.preset == "USER:Test_Lens ä", cam.bokeh_lab.preset
        bpy.ops.bokeh_lab.apply_preset(preset="NEUTRAL")
        assert core.get(cam, "swirl") == 0.0
        cam.bokeh_lab.preset = "USER:Test_Lens ä"
        close(core.get(cam, "swirl"), 1.25, 1e-6)
        assert core.get(cam, "blades") == 7
        close(core.get(cam, "ghost_tint")[2], 0.3, 1e-6)
        cam.dof.aperture_fstop = 8.0
        assert bpy.ops.bokeh_lab.original_camera() == {'FINISHED'}
        close(cam.dof.aperture_fstop, 2.8, 1e-5)
        assert bpy.ops.bokeh_lab.save_preset(name="A Lens") == {'FINISHED'}
        cam.bokeh_lab.preset = "USER:Test_Lens ä"
        presets.delete_user("A Lens")
        assert cam.bokeh_lab.preset == "USER:Test_Lens ä", "selection moved"
        assert bpy.ops.bokeh_lab.delete_preset() == {'FINISHED'}
        assert not presets.user_presets()
    finally:
        import importlib
        importlib.reload(presets)


@test("addon")
def enable_disable_keeps_everything():
    _scene, cam = new_scene(lens=73.0)
    assert bpy.ops.bokeh_lab.enable() == {'FINISHED'}
    core.set_params(cam, {"swirl": 1.5, "focal_length": 91.0})
    bpy.context.view_layer.update()
    close(cam.lens, 91.0, 1e-4, "lens follows the shader")
    assert bpy.ops.bokeh_lab.disable() == {'FINISHED'}
    assert cam.type == 'PERSP' and not cam.animation_data.drivers
    close(cam.lens, 91.0, 1e-4)
    cam.lens = 35.0
    bpy.ops.bokeh_lab.enable()
    close(core.get(cam, "swirl"), 1.5, 1e-6)
    close(core.get(cam, "focal_length"), 35.0, 1e-4)


@test("addon")
def lens_changes_look_and_never_the_camera():
    scene, cam = new_scene(lens=35.0)
    core.enable(cam)
    cam.dof.aperture_fstop = 4.0
    cam.dof.focus_distance = 3.0
    cam.bokeh_lab.preset = "HELIOS"
    close(core.get(cam, "swirl"), 0.75, 1e-6, "look is applied")
    bpy.context.view_layer.update()
    assert np.allclose((cam.lens, cam.dof.aperture_fstop, cam.dof.focus_distance), (35, 4, 3))
    assert bpy.ops.bokeh_lab.original_camera() == {'FINISHED'}
    bpy.context.view_layer.update()
    assert np.allclose((cam.lens, cam.dof.aperture_fstop), (58, 2))
    core.set_params(cam, {"swirl": 0.0})
    assert bpy.ops.bokeh_lab.apply_preset() == {'FINISHED'}
    close(core.get(cam, "swirl"), 0.75, 1e-6, "reset")


@test("addon")
def focus_button_and_blur_hint():
    scene, cam = new_scene(lens=50.0)
    core.enable(cam)
    target = lights([(0, 0, 0, 0.1)])
    target.location = (0.5, 4.0, 0.2)
    bpy.context.view_layer.update()
    assert bpy.ops.bokeh_lab.focus_selected() == {'CANCELLED'}
    target.select_set(True)
    assert bpy.ops.bokeh_lab.focus_selected() == {'FINISHED'}
    assert cam.dof.focus_object == target
    close(core.focus_distance(cam, scene.camera), 4.0, 1e-4)
    # f^2 / (N F) / sensor width
    close(core.background_blur(cam, scene.camera), 0.05 ** 2 / (1.4 * 4.0) / 0.036, 1e-5)
    cam.dof.use_dof = False
    assert core.background_blur(cam) == 0.0


@test("addon")
def picker_shows_translated_names():
    view = bpy.context.preferences.view
    old = view.language, view.use_translate_interface
    view.language = "de" if "de" in bpy.app.translations.locales else "de_DE"
    view.use_translate_interface = True
    names = {item[0]: item[1] for item in ui.preset_items(None, None)}
    view.language, view.use_translate_interface = old
    assert names["TRIOPLAN"] == "Seifenblasen", names["TRIOPLAN"]


@test("addon")
def details_appear_with_their_effect():
    _scene, cam = new_scene()
    core.enable(cam)
    assert set(ui.DETAILS) | set(ui.DETAILS.values()) <= set(core.params(cam).keys())
    assert not ui.is_visible(cam, "ghost_count") and ui.is_visible(cam, "ghosts")
    core.set_params(cam, {"ghosts": 1.0, "shape": 1})
    assert ui.is_visible(cam, "ghost_count") and not ui.is_visible(cam, "blades")


@test("addon")
def animated_zoom_survives():
    scene, cam = new_scene()
    for frame, value in ((1, 20.0), (11, 120.0)):
        cam.lens = value
        cam.keyframe_insert("lens", frame=frame)

    def lens(frame):
        scene.frame_set(frame)
        return cam.lens
    expected = [lens(f) for f in (1, 6, 11)]
    assert expected[2] > expected[0] + 90
    core.enable(cam)
    assert np.allclose([lens(f) for f in (1, 6, 11)], expected), "after enabling"
    core.disable(cam)
    assert np.allclose([lens(f) for f in (1, 6, 11)], expected), "after disabling"


@test("addon")
def keyframes_work():
    scene, cam = new_scene(res=(48, 32), samples=32)
    lights([(0, 12, 0, 0.3)], 10.0)
    core.enable(cam)
    for frame, value in ((1, 20.0), (10, 200.0)):
        core.params(cam)["focal_length"] = value
        assert cam.keyframe_insert('cycles_custom["focal_length"]', frame=frame)
    result = []
    for frame in (1, 10):
        scene.frame_set(frame)
        result.append(render()[..., :3].mean())
    assert result[1] > 5 * result[0], result


@test("addon")
def file_renders_without_the_addon():
    scene, cam, _ob = _flare_scene(samples=32)
    core.apply_lens(cam, {**FLARES, "swirl": 1.0, "loca": 0.1})
    expected = render()
    path = os.path.join(TMP, "file.blend")
    bpy.ops.wm.save_as_mainfile(filepath=path)
    bokeh_lab.unregister()
    try:
        bpy.ops.wm.open_mainfile(filepath=path)
        assert not hasattr(bpy.types.Camera, "bokeh_lab")
        actual = render()
    finally:
        bokeh_lab.register()
    assert np.abs(actual - expected).max() < 1e-4


@test("addon")
def transparent_film():
    scene, cam = new_scene(res=(48, 32), samples=128)
    scene.render.film_transparent = True
    core.enable(cam)
    core.apply_lens(cam, {"loca": 0.2, "mist": 0.2, "blades": 5, "rim": 0.3})
    assert abs(render()[..., 3]).max() < 0.02, "empty image is not transparent"


@test("addon")
def test_scenes_and_panels():
    for kind in ('NIGHT', 'CHART'):
        new_scene()
        assert bpy.ops.bokeh_lab.test_scene(kind=kind) == {'FINISHED'}
    for cls in ui.classes:
        assert cls.is_registered, cls
    _scene, cam = new_scene()
    core.enable(cam)
    names = set(core.params(cam).keys())
    shown = {e[0] for _s, _t, rows in ui.SECTIONS for e in rows if e}
    shown |= {e[0] for e in ui.FLARE_ROWS if e} | {"focal_length", "output_mode"}
    hidden = core.MANAGED | {"aperture_image", "image_gain"}
    assert shown | hidden == names, (shown | hidden) ^ names
    assert ui.preset_items(None, None)


@test("addon")
def german_translation_is_complete():
    _scene, cam = new_scene()
    core.enable(cam)
    texts = {title for _s, title, _r in ui.SECTIONS} | {"Lens Flares"}
    texts |= {e[1] for _s, _t, rows in ui.SECTIONS for e in rows if e}
    texts |= {e[1] for e in ui.FLARE_ROWS if e}
    for name in core.params(cam).keys():
        if name not in core.MANAGED:
            texts.add(core.params(cam).id_properties_ui(name).as_dict().get("description", ""))
    from bokeh_lab import ops
    for cls in ops.classes:
        texts |= {cls.bl_label, cls.bl_description}
    for name, description, _camera, _values in presets.LENSES.values():
        texts |= {name, description}
    # Texts written directly into the layout.
    import re
    with open(ui.__file__, encoding="utf-8") as file:
        texts |= set(re.findall(r'(?:text=|iface\()"([^"]+)"', file.read()))
    texts.discard("")
    missing = sorted(t for t in texts if t not in i18n.GERMAN)
    assert not missing, "missing: %s" % missing


@test("addon")
def german_is_shown():
    codes = bpy.app.translations.locales
    if not codes:
        return  # built without translations
    view = bpy.context.preferences.view
    language = next(c for c in ("de_DE", "de") if c in codes)
    view.language = language
    try:
        # Blender's own translations win, so ambiguous words need unique labels.
        for text in ("Soap Bubble Rim", "Blade Count", "Ghost Spread", "Lens Shift X",
                     "Barrel / Pincushion", "Cat's Eye", "Onion Rings", "Bokeh Character"):
            assert bpy.app.translations.pgettext_iface(text) == i18n.GERMAN[text], text
    finally:
        view.language = 'en_US'


@test("energy")
def shader_is_fast_enough():
    """No shape or lens may cost more than a few microseconds per sample."""
    scene, cam = new_scene(background=0.5, res=(160, 90), samples=16)
    count = 160 * 90 * 16

    def seconds():
        render()
        start = time.process_time()
        render()
        return time.process_time() - start
    native = seconds()
    core.enable(cam)
    for key in ("HEART", "STAR", "VINTAGE", "TOY", "ONION"):
        core.apply_lens(cam, presets.LENSES[key][3])
        cost = (seconds() - native) / count * 1e6
        assert cost < 6.0, "%s costs %.1f us per sample" % (key, cost)


@test("addon")
def register_twice():
    for _ in range(2):
        bokeh_lab.unregister()
        bokeh_lab.register()


def main():
    args = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    names = args or list(GROUPS)
    bokeh_lab.register()
    failed = 0
    for group in names:
        for func in GROUPS[group]:
            start = time.time()
            try:
                func()
                print("PASS  %s.%s (%.1f s)" % (group, func.__name__, time.time() - start), flush=True)
            except Exception as ex:
                failed += 1
                print("FAIL  %s.%s: %s" % (group, func.__name__, ex), flush=True)
                if not isinstance(ex, AssertionError):
                    traceback.print_exc()
    print("RESULT %s failed=%d" % (bpy.app.version_string, failed), flush=True)
    sys.stdout.flush()
    os._exit(1 if failed else 0)


main()
