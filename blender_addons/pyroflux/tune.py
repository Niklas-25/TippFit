"""Find the resolution that this computer can simulate at the wanted rate."""
import platform
import subprocess
import time

import bpy
import gpu

from . import snapshot
from .core.solver import Solver, estimate_bytes

GIB = 2 ** 30
# Fallback when the driver tool is missing: (part of the name, GiB). Cards sold with different sizes
# are listed with the smaller one.
KNOWN = (('5090', 32), ('4090', 24), ('3090', 24), ('5080', 16), ('4080', 16), ('5070 Ti', 16), ('5070', 12),
         ('4070 Ti SUPER', 16), ('4070', 12), ('5060', 8), ('4060', 8), ('3060', 8))
SHARE = 0.45  # part of the memory for the simulation. Cycles, EEVEE and the desktop need the rest.
MAX_RESOLUTION = 512


def gpu_memory():
    """(name of the GPU, memory in bytes, True when measured)."""
    name = gpu.platform.renderer_get()
    if 'NVIDIA' in (gpu.platform.vendor_get() + name).upper():
        flags = {'creationflags': subprocess.CREATE_NO_WINDOW} if platform.system() == 'Windows' else {}
        try:
            out = subprocess.run(['nvidia-smi', '--query-gpu=name,memory.total', '--format=csv,noheader,nounits'],
                                 capture_output=True, text=True, timeout=5, **flags).stdout
            rows = [line.rsplit(',', 1) for line in out.strip().splitlines() if ',' in line]
            sizes = [int(mib) * 2 ** 20 for card, mib in rows if card.strip().replace('NVIDIA ', '') in name]
            if sizes:
                return name, min(sizes), True
        except (OSError, ValueError, subprocess.SubprocessError):
            pass
    return name, next((size for key, size in KNOWN if key in name), 4) * GIB, False


def measure(frame, frames=12, limit=6.0):
    """Seconds per frame. Stops early on slow hardware."""
    solver = Solver(frame.grid)
    for _ in range(4):  # compile the shaders and fill the domain a little
        solver.step(frame)
    solver.finish()
    start, count = time.perf_counter(), 0
    while count < frames and time.perf_counter() - start < limit:
        solver.step(frame)
        count += 1
        if count % 4 == 0:
            solver.finish()
    solver.finish()
    return (time.perf_counter() - start) / count


def fits(grid, frame, budget):
    return estimate_bytes(grid.cells, frame.sim.vel_advection == 'SHARP', bool(frame.colliders)) <= budget


def auto(scene, depsgraph, domain, fps, share=0.7):
    """(resolution, milliseconds per frame, memory in bytes). `share`: part of the frame time for the solver."""
    _name, memory, _measured = gpu_memory()
    budget = memory * SHARE
    dom = domain.evaluated_get(depsgraph)
    target = share / fps

    def frame_for(resolution):
        frame = snapshot.take(scene, depsgraph, domain, 0.0, {})
        frame.grid = snapshot.domain_grid(dom, resolution)
        return frame

    def largest(cells):
        best = 48
        for resolution in range(48, MAX_RESOLUTION + 1, 16):
            grid = snapshot.domain_grid(dom, resolution)
            if grid.cells <= cells and fits(grid, frame, budget):
                best = resolution
        return best

    resolution = 96
    for _ in range(4):
        frame = frame_for(resolution)
        seconds = measure(frame)
        # A small grid does not use the whole GPU, so the estimate improves as the grid grows.
        better = largest(frame.grid.cells * min(target / seconds, 8.0))
        if better == resolution or (better > resolution and seconds > target * 0.9):
            break
        resolution = better
    else:
        frame = frame_for(resolution)
        seconds = measure(frame)
        while seconds > target * 1.1 and resolution > 48:
            resolution -= 16
            frame = frame_for(resolution)
            seconds = measure(frame)
    return resolution, seconds * 1000.0, estimate_bytes(frame.grid.cells, frame.sim.vel_advection == 'SHARP',
                                                        bool(frame.colliders))


def cycles_devices():
    """Devices of Cycles, best first: (names of the ticked GPUs, True when the CPU is ticked, too)."""
    addon = bpy.context.preferences.addons.get('cycles')
    if addon is None or addon.preferences.compute_device_type == 'NONE':
        return [], False
    kind = addon.preferences.compute_device_type
    used = [d for d in addon.preferences.devices if d.use and d.type in {kind, 'CPU'}]
    gpus = [d.name for d in used if d.type != 'CPU']
    return gpus, bool(gpus) and len(gpus) < len(used)


def use_gpu():
    """Tick only the graphics cards in the preferences of Cycles. Returns the backend, None without a usable card."""
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'HIP', 'METAL', 'ONEAPI', 'CUDA'):  # OptiX is faster than CUDA on the same card
        try:
            prefs.compute_device_type = kind
        except TypeError:  # not on this system
            continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices:
                d.use = d.type == kind
            bpy.context.preferences.is_dirty = True  # saved on exit
            return kind
    prefs.compute_device_type = 'NONE'
    return None


def slow_settings(scene):
    """What makes a render of this scene slower than necessary, as texts for the panel."""
    if not hasattr(scene, 'cycles') or scene.render.engine != 'CYCLES':
        return []
    gpus, hybrid = cycles_devices()
    found = []
    if not gpus:
        found.append("Cycles has no graphics card enabled")
    elif scene.cycles.device != 'GPU':
        found.append("Cycles renders on the CPU")
    if hybrid:
        found.append("The CPU is ticked, too, and slows the GPU down")
    if scene.cycles.samples >= 2048:
        found.append(f"{scene.cycles.samples} samples, 256 are enough with denoising")
    if scene.cycles.volume_bounces > 1:
        found.append(f"{scene.cycles.volume_bounces} volume bounces, 1 is enough")
    return found


def renderer_settings(scene):
    """Fast Cycles settings for fire as a light source. Returns the names of the changed ones."""
    if not hasattr(scene, 'cycles'):  # the add-on that brings Cycles is off
        return []
    changed = []
    c, r = scene.cycles, scene.render
    gpu_ready = bool(cycles_devices()[0])

    def untouched(name):
        return getattr(c, name) == c.bl_rna.properties[name].default

    wanted = [(r, 'engine', 'CYCLES'), (c, 'use_light_tree', True), (c, 'use_denoising', True),
              (c, 'volume_bounces', 1),  # the fire lights the smoke around it. Every further bounce costs as much again
              (r, 'use_persistent_data', True)]  # objects that do not move stay in memory during an animation
    # Blender's defaults are far more than a denoised picture needs. What the user has chosen stays.
    wanted += [(c, name, value) for name, value in (('samples', 256), ('adaptive_threshold', 0.03),
                                                    ('preview_samples', 128), ('use_preview_denoising', True))
               if untouched(name)]
    view = scene.view_settings
    if view.view_transform == 'AgX' and view.look == 'None':  # the default, it turns bright flames pale pink
        wanted += [(view, 'view_transform', 'Filmic'), (view, 'look', 'High Contrast')]
    if gpu_ready:
        wanted += [(c, 'device', 'GPU'), (c, 'denoising_use_gpu', True), (c, 'preview_denoising_use_gpu', True)]
    for holder, name, value in wanted:
        if getattr(holder, name) != value:
            setattr(holder, name, value)
            changed.append(name)
    return changed
