"""Interactive session: a timer or the timeline requests steps, the viewport draw callback runs them.

GPU work happens only inside the draw callback, where Blender guarantees an active context. Scene data is
read only outside of it. No reference to Blender data survives between two calls, only `session_uid`."""
import time
import traceback

import bpy
from bpy.app.handlers import persistent

from . import mesh_sdf, snapshot
from .core import kernel, renderer
from .core.renderer import Renderer
from .core.solver import Solver, estimate_bytes

session = None
last_error = ""
_draw_handle = None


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
        self.frame = 0
        self.scene_frame = None
        self.paused = False
        self.restart = False
        self.fps = 0.0
        self.last_step = 0.0
        self.vram = 0

    def domain(self, scene):
        for ob in scene.objects:
            if ob.session_uid == self.uid:
                return ob if ob.pyroflux.role == 'DOMAIN' else None
        return None

    def reset(self):
        self.pending.clear()
        self.matrices.clear()
        self.frame = 0
        self.restart = True

    def request(self, scene, depsgraph, domain):
        """Queue one frame."""
        fps = scene.render.fps / scene.render.fps_base
        self.pending.append(snapshot.take(scene, depsgraph, domain, self.frame / fps, self.matrices))
        self.frame += 1

    def sync(self, scene, depsgraph, domain):
        self.rp = snapshot.render_params(scene, depsgraph, domain)
        self.viewport_scale = domain.pyroflux.domain.viewport_scale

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

    def draw(self, context):
        import gpu
        if self.solver is None or self.rp is None:
            return
        region, rv3d = context.region, context.region_data
        if self.renderer_dirty and not self.rp.unlit:
            self.renderer.update_light(self.solver, self.rp)
        self.renderer_dirty = False
        s = self.viewport_scale
        self.renderer.march(self.solver, self.rp, rv3d.perspective_matrix, (region.width * s, region.height * s))
        gpu.state.depth_test_set('LESS_EQUAL')
        gpu.state.depth_mask_set(False)
        try:
            self.renderer.draw(self.solver, self.rp)
        finally:
            gpu.state.depth_test_set('NONE')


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
    """Timer of the live mode. Returns the delay until the next call, None ends it."""
    if session is None or session.playback != 'LIVE':
        return None
    try:
        context = bpy.context
        domain = session.domain(context.scene)
        if domain is None:
            stop()
            return None
        depsgraph = context.evaluated_depsgraph_get()
        session.sync(context.scene, depsgraph, domain)
        if not session.paused and not session.pending:  # wait until the last frame has been drawn
            session.request(context.scene, depsgraph, domain)
            tag_redraw()
        return 1.0 / 60.0
    except Exception:
        _fail()
        return None


@persistent
def _on_frame(scene, depsgraph):
    if session is None or session.playback != 'TIMELINE':
        return
    domain = session.domain(scene)
    if domain is None:
        stop()
        return
    try:
        now, last = scene.frame_current, session.scene_frame
        session.sync(scene, depsgraph, domain)
        if last is None or now <= scene.frame_start or now < last:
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
    stop()


def start(domain, playback=None):
    global session, last_error, _draw_handle
    stop()
    last_error = ""
    session = Session(domain, playback or domain.pyroflux.domain.playback)
    if _draw_handle is None:
        _draw_handle = bpy.types.SpaceView3D.draw_handler_add(_draw, (), 'WINDOW', 'POST_VIEW')
    if session.playback == 'LIVE':
        if not bpy.app.timers.is_registered(_tick):
            bpy.app.timers.register(_tick, first_interval=0.0)
    return session


def stop():
    global session
    session = None
    tag_redraw()


def register():
    bpy.app.handlers.frame_change_post.append(_on_frame)
    bpy.app.handlers.load_pre.append(_on_load)


def unregister():
    global session, _draw_handle
    session = None
    if bpy.app.timers.is_registered(_tick):
        bpy.app.timers.unregister(_tick)
    if _draw_handle is not None:
        bpy.types.SpaceView3D.draw_handler_remove(_draw_handle, 'WINDOW')
        _draw_handle = None
    for handlers, fn in ((bpy.app.handlers.frame_change_post, _on_frame), (bpy.app.handlers.load_pre, _on_load)):
        if fn in handlers:
            handlers.remove(fn)
    kernel.clear_cache()
    renderer.clear_cache()
    mesh_sdf.clear_cache()
