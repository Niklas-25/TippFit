"""Interactive session: a timer or the timeline requests steps, the viewport draw callback runs them.

GPU work happens only inside the draw callback, where Blender guarantees an active context. Scene data is
read only outside of it. No reference to Blender data survives between two calls, only `session_uid`.

EEVEE, Cycles and Workbench see the simulation as a real volume object: the draw callback writes the current
state to a temporary VDB file, the timer assigns it to the object."""
import itertools
import os
import tempfile
import time
import traceback

import bpy
from bpy.app.handlers import persistent

from . import export, lights, material, mesh, nodes, snapshot, sparks
from .core import kernel, renderer
from .core.renderer import Renderer
from .core.solver import Solver, estimate_bytes

session = None
last_error = ""
_draw_handle = None
_counter = itertools.count()
_engines = {}  # render engine of each scene, to notice changes
RESCAN = 15  # frames after which resting obstacles are looked up again in any case


class Session:
    def __init__(self, domain, playback):
        self.uid = domain.session_uid
        self.playback = playback
        self.solver = None
        self.renderer = Renderer()
        self.renderer_dirty = True
        self.rp = None
        self.viewport_scale = 1.0
        self.pending = []
        self.matrices = {}
        self.colliders = None  # obstacles of the last frame, None after a change in the scene
        self.values = None
        self.next_time = 0.0
        self.files = []  # temporary volumes, the last one is shown
        self.ready = None  # written, but not shown yet
        self.lamps = []  # light of the fire in the last file
        self.sparks = None  # see sparks.read
        self.lamp_key = None  # settings of the lamps
        self.exported = -1  # simulation frame in the last file
        self.export_due = 0.0
        self.export_ms = 0.0
        self.frame = 0
        self.scene_frame = None
        self.paused = False
        self.restart = False
        self.empty = False  # the timeline is before the start frame
        self.fps = 0.0
        self.last_step = 0.0
        self.vram = 0

    def domain(self, scene):
        for ob in scene.objects:
            if ob.session_uid == self.uid:
                return ob if ob.pyroflux.role == 'DOMAIN' else None
        return None

    def clear(self):
        """Empty until the simulation starts."""
        self.reset()
        self.ready, self.export_due = None, 0.0
        self.scene_frame = None
        self.empty = True

    def reset(self):
        self.empty = False
        self.pending.clear()
        self.matrices.clear()
        self.colliders = None
        self.frame = 0
        self.exported = -1
        self.restart = True

    def request(self, scene, depsgraph, domain):
        """Queue one frame."""
        self.empty = False
        fps = scene.render.fps / scene.render.fps_base
        reuse = self.colliders if self.playback == 'LIVE' and self.frame % RESCAN else None
        frame = snapshot.take(scene, depsgraph, domain, self.frame / fps, self.matrices, reuse)
        if reuse is None:
            self.colliders = snapshot.at_rest(frame.colliders)
        self.pending.append(frame)
        self.frame += 1

    def sync(self, scene, depsgraph, domain):
        now = self.frame * scene.render.fps_base / scene.render.fps
        self.values = snapshot.settings(domain, now)
        self.rp = snapshot.render_params(scene, depsgraph, domain, now)
        self.viewport_scale = self.values.viewport_scale
        key = (self.values.use_lamps, lights.color_key(self.values))
        if key != self.lamp_key:  # also while paused
            self.lamp_key, self.exported = key, -1
        material.sync(domain, self.values)

    # Called from the draw callback only.
    def simulate(self):
        if self.restart:
            self.solver = None
            self.restart = False
        for frame in self.pending:
            grid = frame.grid
            if self.solver is None or self.solver.dims != grid.dims:
                self.solver = Solver(grid)
                self.renderer = Renderer()
            self.solver.grid = grid
            self.solver.step(frame)
            now = time.perf_counter()
            if self.last_step:
                self.fps += 0.1 * (1.0 / max(now - self.last_step, 1e-4) - self.fps)
            self.last_step = now
            self.vram = estimate_bytes(grid.cells, frame.sim.vel_advection == 'SHARP', bool(frame.colliders))
        if self.pending:
            self.pending.clear()
            self.renderer_dirty = True
        self.export()

    def export(self, force=False):
        """Write the current state for the renderers. Takes at most a part of the time, see `export_due`."""
        if self.solver is None or self.values is None or not (self.values.render_sync or force):
            return
        now = time.perf_counter()
        if not force and (self.ready or self.exported == self.solver.frame or
                          (now < self.export_due and not self.paused)):
            return
        # Always a new name: Blender caches volumes by file name and would show the old content. The cache frees
        # old entries itself (Preferences > System > Memory Cache Limit).
        path = os.path.join(tempfile.gettempdir() if not bpy.app.tempdir else bpy.app.tempdir,
                            f"pyroflux_{os.getpid()}_{next(_counter)}.vdb")
        half = self.values.render_scale == 'HALF' and not self.paused and not force
        data, to_world = export.write_vdb(path, self.solver, stride=2 if half else 1,
                                          burning=self.values)
        self.lamps = lights.lamps(data, to_world, self.values, self.lamps)
        self.sparks = sparks.read(self.solver, self.values.spark_trail / 24.0)
        self.files.append(path)
        self.ready, self.exported = path, self.solver.frame
        done = time.perf_counter()
        self.export_ms = (done - now) * 1000.0
        # Half of the time while a renderer shows the volume, a fifth otherwise to keep F12 up to date.
        self.export_due = done + (done - now) * (1.0 if engine_views() else 4.0)

    def show(self, domain):
        """Hand the last file to the volume object. Not allowed while drawing."""
        if self.empty:
            volume = domain.pyroflux.domain.volume
            if volume is not None and volume.data.filepath:
                material.show_file(domain, "", (), None)
            while self.files:
                remove_file(self.files.pop())
            return
        if not self.files:
            return
        self.ready = None
        volume = domain.pyroflux.domain.volume
        if volume is None or volume.data.filepath != self.files[-1]:  # also after undo or a deleted object
            material.show_file(domain, self.files[-1], self.lamps, self.sparks)
        while len(self.files) > 2:  # the previous file may still be read
            remove_file(self.files.pop(0))

    def draw(self, context):
        import gpu
        if self.solver is None or self.rp is None:
            return
        region, rv3d = context.region, context.region_data
        by_engine = self.values.render_sync and self.exported >= 0 and is_engine_view(context.space_data, context.scene)
        if self.renderer_dirty and not self.rp.unlit and not by_engine:
            self.renderer.update_light(self.solver, self.rp)
            self.renderer_dirty = False
        s = self.viewport_scale
        if not by_engine:
            self.renderer.march(self.solver, self.rp, rv3d.perspective_matrix, (region.width * s, region.height * s))
        gpu.state.depth_test_set('LESS_EQUAL')
        gpu.state.depth_mask_set(False)
        try:
            self.renderer.draw(self.solver, self.rp, rv3d.perspective_matrix, only_sparks=by_engine)
        finally:
            gpu.state.depth_test_set('NONE')


def is_engine_view(space, scene):
    """True when a render engine draws the volume object in this 3D viewport."""
    kind = space.shading.type
    return kind == 'MATERIAL' or (kind == 'RENDERED' and scene.render.engine != 'BLENDER_WORKBENCH')


def engine_views():
    return any(area.type == 'VIEW_3D' and is_engine_view(area.spaces.active, window.scene)
               for window in bpy.context.window_manager.windows for area in window.screen.areas)


def remove_file(path):
    try:
        os.remove(path)
    except OSError:  # Windows keeps files locked that are being read. Blender clears the folder on exit.
        pass


def tag_redraw():
    for window in bpy.context.window_manager.windows:
        for area in window.screen.areas:
            if area.type == 'VIEW_3D':
                area.tag_redraw()


def _fail():
    """Stop instead of raising again on every redraw."""
    global last_error, session
    last_error = traceback.format_exc()
    print("PyroFlux stopped:\n" + last_error)
    session = None


def _draw():
    if session is None:
        return
    try:
        session.simulate()
        session.draw(bpy.context)
    except Exception:
        _fail()


def _tick():
    """Timer of a running session. Returns the delay until the next call, None ends it."""
    if session is None:
        return None
    if bpy.app.is_job_running('RENDER'):  # leave the scene alone
        return 0.25
    try:
        context = bpy.context
        domain = session.domain(context.scene)
        if domain is None:
            stop()
            return None
        session.show(domain)
        depsgraph = context.evaluated_depsgraph_get()
        session.sync(context.scene, depsgraph, domain)
        now = time.perf_counter()
        if session.playback == 'LIVE' and not session.paused:
            if not session.pending and now >= session.next_time:  # wait until the last frame has been drawn
                session.request(context.scene, depsgraph, domain)
                # Real time at most. When the GPU is slower, the simulation runs in slow motion.
                period = context.scene.render.fps_base / context.scene.render.fps
                session.next_time = max(session.next_time + period, now)
                tag_redraw()
            return min(max(session.next_time - time.perf_counter(), 0.001), 0.05)
        if session.solver is not None and session.exported != session.solver.frame:
            tag_redraw()  # the renderers still need the last state
        return 0.05
    except Exception:
        _fail()
        return None


@persistent
def _on_depsgraph(scene, depsgraph):
    """Objects have to be read again after any change that is not our own."""
    if bpy.app.is_job_running('RENDER'):
        return
    if _engines.get(scene.session_uid, scene.render.engine) != scene.render.engine and session is None:
        material.sync_all()  # EEVEE needs lamps, Cycles does not
    _engines[scene.session_uid] = scene.render.engine
    if session is None:
        if any(isinstance(u.id, bpy.types.NodeTree) and u.id.bl_idname == nodes.TREE for u in depsgraph.updates):
            material.sync_all()  # links changed
        return
    if session.colliders is None:
        return
    for update in depsgraph.updates:
        ob = update.id
        own = isinstance(ob, (bpy.types.Volume, bpy.types.Light, bpy.types.Material, bpy.types.NodeTree, bpy.types.Scene)) or \
            (isinstance(ob, bpy.types.Object) and ob.type in {'VOLUME', 'LIGHT'}) or \
            isinstance(ob, (bpy.types.Object, bpy.types.Mesh)) and ob.get(sparks.TAG)
        if not own:
            session.colliders = None
            return


@persistent
def _on_frame(scene, depsgraph):
    if bpy.app.is_job_running('RENDER'):  # no GPU and no safe access to the scene from the render thread
        return
    if session is None:
        material.sync_all()  # animated shading
        return
    session.colliders = None
    if session.playback != 'TIMELINE':
        return
    domain = session.domain(scene)
    if domain is None:
        stop()
        return
    try:
        now, last, first = scene.frame_current, session.scene_frame, snapshot.first_frame(scene, domain)
        if now < first and domain.pyroflux.domain.start_frame:
            session.clear()
            session.sync(scene, depsgraph, domain)
            tag_redraw()
            return
        session.sync(scene, depsgraph, domain)
        if last is None and now > first and session.empty:
            last = first - 1  # jumped over the start
        if last is None or now <= first or now < last:
            session.reset()
            session.request(scene, depsgraph, domain)
        elif now > last:
            # Dropped frames are caught up with a few steps, a simulation cannot jump further.
            for _ in range(min(now - last, 4)):
                session.request(scene, depsgraph, domain)
        session.scene_frame = now
        tag_redraw()
    except Exception:
        _fail()


@persistent
def _on_load(*_args):
    global session
    session = None


@persistent
def _on_loaded(*_args):
    """Temporary volumes of an earlier run are gone. Show the bake instead, or nothing."""
    for scene in bpy.data.scenes:
        for ob in scene.objects:
            volume = ob.pyroflux.domain.volume if ob.pyroflux.role == 'DOMAIN' else None
            if volume is None or not volume.data.is_editable or 'pyroflux_' not in os.path.basename(volume.data.filepath):
                continue
            if not os.path.exists(bpy.path.abspath(volume.data.filepath)) and not material.show_bake(ob):
                volume.data.filepath = ""
                lights.show(ob, ())
                sparks.show(ob, None)
    material.sync_all()  # materials of older versions


_workbench = []


@persistent
def _on_render(scene, *_args):
    """Workbench cannot show emission. Final renders get at least the grey volume."""
    if scene.render.engine != 'BLENDER_WORKBENCH':
        return
    for ob in scene.objects:
        volume = ob.pyroflux.domain.volume if ob.pyroflux.role == 'DOMAIN' else None
        if volume is not None and volume.data.is_editable and volume.data.display.density <= 1e-4:
            volume.data.display.density = max(ob.pyroflux.domain.density, 1.0)
            _workbench.append(volume.data.name)


@persistent
def _on_rendered(*_args):
    while _workbench:
        volume = bpy.data.volumes.get(_workbench.pop())
        if volume is not None:
            volume.display.density = material.WORKBENCH_HIDDEN


_handlers = (('frame_change_post', _on_frame), ('depsgraph_update_post', _on_depsgraph), ('load_pre', _on_load),
             ('load_post', _on_loaded), ('render_init', _on_render), ('render_complete', _on_rendered),
             ('render_cancel', _on_rendered))


def start(domain, playback=None):
    global session, last_error, _draw_handle
    stop()
    last_error = ""
    session = Session(domain, playback or domain.pyroflux.domain.playback)
    if _draw_handle is None:
        _draw_handle = bpy.types.SpaceView3D.draw_handler_add(_draw, (), 'WINDOW', 'POST_VIEW')
    if domain.pyroflux.domain.render_sync:
        material.ensure_volume(domain)
    if not bpy.app.timers.is_registered(_tick):
        bpy.app.timers.register(_tick, first_interval=0.0)
    return session


def stop(show_bake=True):
    """End the session. The volume returns to the bake, or keeps the last state."""
    global session
    if session is not None:
        domain = session.domain(bpy.context.scene)
        if domain is not None and show_bake and domain.pyroflux.domain.volume is not None:
            if not material.show_bake(domain):
                session.show(domain)
    session = None
    tag_redraw()


def register():
    for name, fn in _handlers:
        getattr(bpy.app.handlers, name).append(fn)


def unregister():
    global session, _draw_handle
    session = None
    if bpy.app.timers.is_registered(_tick):
        bpy.app.timers.unregister(_tick)
    if _draw_handle is not None:
        bpy.types.SpaceView3D.draw_handler_remove(_draw_handle, 'WINDOW')
        _draw_handle = None
    for name, fn in _handlers:
        handlers = getattr(bpy.app.handlers, name)
        if fn in handlers:
            handlers.remove(fn)
    kernel.clear_cache()
    renderer.clear_cache()
    mesh.clear_cache()
