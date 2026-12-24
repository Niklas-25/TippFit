"""PyroFlux: real-time GPU fire and smoke simulation for Blender."""
# Support "Reload Scripts" while developing.
if "props" in locals():
    import importlib
    from .core import kernel, params, renderer, solver
    for _m in (params, kernel, solver, renderer, presets, props, mesh_sdf, snapshot, runtime, export, ops, ui):
        importlib.reload(_m)
else:
    from . import presets, props, mesh_sdf, snapshot, runtime, export, ops, ui

_modules = (props, runtime, ops, ui)


def register():
    for m in _modules:
        m.register()


def unregister():
    for m in reversed(_modules):
        m.unregister()
