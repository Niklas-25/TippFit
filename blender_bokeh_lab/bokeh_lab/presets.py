# SPDX-License-Identifier: GPL-3.0-or-later
"""Lens presets. Only values that differ from the shader defaults are listed.

The presets imitate the character of well known lens types, they are not measurements.
"""

import json
import os
import re

import bpy

# identifier: (name, description, camera, parameters). Camera is the focal length and f-stop of the
# real lens, or None if the look does not belong to a particular lens.
LENSES = {
    "NEUTRAL": ("Neutral", "Perfect thin lens", None, {}),
    "MODERN": ("Modern Prime", "Well corrected lens: rounded blades, mild cat's eye", (50.0, 1.4), {
        "blades": 11, "roundness": 0.85, "cats_eye": 0.45, "rim": 0.04, "onion": 0.08,
        "loca": 0.02, "vignette": 0.12}),
    "HELIOS": ("Swirly 58 mm", "Double Gauss like the Helios 44-2: strong swirl", (58.0, 2.0), {
        "blades": 8, "roundness": 1.0, "cats_eye": 0.95, "swirl": 0.75, "spherical": 0.7,
        "rim": 0.08, "loca": 0.05, "field_curvature": 0.1, "vignette": 0.2,
        "lateral_ca": 0.0008}),
    "PETZVAL": ("Petzval 85 mm", "Historic portrait lens: sharp center, heavily swirling corners",
                (85.0, 2.2), {
        "cats_eye": 1.15, "swirl": 1.6, "field_curvature": 0.35, "spherical": 0.4,
        "vignette": 0.45, "loca": 0.06, "loca_type": 0.6}),
    "TRIOPLAN": ("Soap Bubble 100 mm", "Triplet like the Trioplan: bubbles with a bright rim",
                 (100.0, 2.8), {
        "blades": 15, "roundness": 1.0, "rim": 0.32, "rim_width": 0.09, "spherical": 1.6,
        "cats_eye": 0.35, "loca": 0.04}),
    "MIRROR": ("Mirror 500 mm", "Catadioptric lens: donut bokeh", (500.0, 8.0), {
        "obstruction": 0.52, "rim": 0.12, "rim_width": 0.1, "cats_eye": 0.3}),
    "STF": ("Smooth Portrait (STF)", "Apodization filter: bokeh without edges", (135.0, 2.8), {
        "apodization": 0.55, "cats_eye": 0.2}),
    "ONION": ("Aspherical Zoom", "Molded aspheres: onion rings and polygonal bokeh", (50.0, 2.8), {
        "blades": 7, "roundness": 0.35, "onion": 0.45, "onion_rings": 8.0, "cats_eye": 0.7,
        "lateral_ca": 0.002, "distortion": 0.04}),
    "NOCTURNE": ("Fast 50 mm f/0.95", "Extreme speed: green and magenta fringes, glow", (50.0, 0.95), {
        "blades": 10, "roundness": 0.9, "loca": 0.16, "cats_eye": 0.8,
        "spherical": 0.8, "coma": 0.35, "vignette": 0.35, "rim": 0.06}),
    "ANA_BLUE": ("Anamorphic 2x Blue", "Oval bokeh, blue streaks, waterfall background", (50.0, 2.0), {
        "squeeze": 2.0, "anamorphic_astigmatism": 0.06, "cats_eye": 0.5, "distortion": 0.06,
        "lateral_ca": 0.0015, "streak": 1.0, "ghosts": 0.5, "ghost_count": 8,
        "ghost_tint": (0.35, 0.6, 1.0), "ghost_variation": 0.25, "veil": 0.3}),
    "ANA_GOLD": ("Anamorphic 1.5x Gold", "Warm streaks and gentle ovals", (40.0, 2.0), {
        "squeeze": 1.5, "cats_eye": 0.4, "distortion": 0.03, "streak": 0.8,
        "streak_tint": (1.0, 0.5, 0.15), "ghosts": 0.6, "ghost_tint": (1.0, 0.65, 0.35),
        "ghost_variation": 0.3, "halo": 0.3, "veil": 0.4}),
    "VINTAGE": ("Uncoated Vintage", "Flares, haze and warm ghosts", (50.0, 2.0), {
        "blades": 6, "roundness": 0.2, "spherical": 1.0, "cats_eye": 0.6, "loca": 0.08,
        "loca_type": 0.4, "mist": 0.03, "mist_size": 0.04, "ghosts": 1.0, "ghost_count": 14,
        "ghost_tint": (1.0, 0.75, 0.5), "starburst": 0.6, "veil": 1.0, "dust": 0.25,
        "vignette": 0.3}),
    "SCIFI": ("Science Fiction", "Many ghosts, long spikes and a halo", None, {
        "blades": 8, "ghosts": 1.4, "ghost_count": 20, "ghost_dispersion": 1.0,
        "ghost_variation": 0.9, "starburst": 1.4, "starburst_size": 1.6, "streak": 0.8,
        "streak_length": 1.5, "halo": 0.8, "lateral_ca": 0.002}),
    "TOY": ("Toy Camera", "Plastic lens: strong colour fringes and dark corners", (60.0, 8.0), {
        "blades": 5, "lateral_ca": 0.012, "loca": 0.14, "loca_type": 0.1, "distortion": 0.12,
        "field_curvature": 0.6, "swirl": 0.5, "spherical": 1.2, "coma": 0.6, "vignette": 0.9,
        "dust": 0.3, "mist": 0.05}),
    "DREAM": ("Dreamy Soft Focus", "Spherical aberration and diffusion filter", (85.0, 1.8), {
        "spherical": -1.2, "mist": 0.28, "mist_size": 0.06, "apodization": 0.25}),
    "TILT": ("Tilt (Miniature)", "Tilted focus plane", (45.0, 2.8), {"tilt_y": 2.0, "blades": 9,
                                                             "roundness": 0.6}),
    "DIOPTER": ("Split Diopter", "One side of the image focuses closer", None, {
        "diopter": 0.5, "diopter_softness": 0.08, "cats_eye": 0.3}),
    "HEART": ("Heart Bokeh", "Heart shaped aperture", None, {"shape": 1}),
    "STAR": ("Star Bokeh", "Star shaped aperture", None, {"shape": 2, "blades": 5}),
    "SNOW": ("Snowflake Bokeh", "Snowflake shaped aperture", None, {"shape": 4}),
}

USER_PREFIX = "USER:"


def user_directory():
    try:
        return bpy.utils.extension_path_user(__package__, path="presets", create=True)
    except (AttributeError, ValueError):
        # Installed as legacy add-on.
        path = os.path.join(bpy.utils.user_resource('CONFIG'), "bokeh_lab_presets")
        os.makedirs(path, exist_ok=True)
        return path


def _user_file(name):
    safe = re.sub(r"[^\w\- ]", "_", name).strip()
    if not safe:
        raise ValueError("Empty name")
    return os.path.join(user_directory(), safe + ".json")


def user_presets():
    try:
        directory = user_directory()
        return sorted(f[:-5] for f in os.listdir(directory) if f.endswith(".json"))
    except OSError:
        return []


def save_user(name, camera, values):
    path = _user_file(name)
    with open(path, "w", encoding="utf-8") as file:
        json.dump({"camera": camera, "parameters": values}, file, indent=2)
    return os.path.basename(path)[:-5]


def delete_user(name):
    os.remove(_user_file(name))


def load(identifier):
    """Camera settings (focal length, f-stop) or None, and parameters of a preset."""
    if identifier.startswith(USER_PREFIX):
        with open(_user_file(identifier[len(USER_PREFIX):]), encoding="utf-8") as file:
            data = json.load(file)
        return data.get("camera"), data.get("parameters", {})
    _name, _description, camera, values = LENSES[identifier]
    return camera, values
