"""Signed distance fields of evaluated meshes."""
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree

_cache = {}


def clear_cache():
    _cache.clear()


def mesh_sdf(ob_eval, scale, uid, resolution=32):
    """Returns (key, sdf[z, y, x] in metres, centre, half extents) in the scaled object space, or None.

    The result is cached by the vertex positions, so rigid motion is free and deformation is picked up."""
    mesh = ob_eval.to_mesh()
    try:
        n = len(mesh.vertices)
        mesh.calc_loop_triangles()
        if n == 0 or not mesh.loop_triangles:
            return None
        co = np.empty(n * 3, dtype=np.float32)
        mesh.vertices.foreach_get("co", co)
        key = (uid, hash(co.tobytes()), tuple(round(s, 6) for s in scale), resolution)
        hit = _cache.get(uid)
        if hit and hit[0] == key:
            return hit
        tris = np.empty(len(mesh.loop_triangles) * 3, dtype=np.int32)
        mesh.loop_triangles.foreach_get("vertices", tris)
    finally:
        ob_eval.to_mesh_clear()

    co = co.reshape(-1, 3) * np.array(scale, dtype=np.float32)
    tree = BVHTree.FromPolygons(co.tolist(), tris.reshape(-1, 3).tolist(), all_triangles=True)
    lo, hi = co.min(0), co.max(0)
    cell = max(float((hi - lo).max()), 1e-4) / resolution
    dims = np.maximum(np.ceil((hi - lo) / cell).astype(int) + 4, 5)
    center = (lo + hi) * 0.5
    half = dims * cell * 0.5
    axes = [center[a] - half[a] + (np.arange(dims[a]) + 0.5) * cell for a in range(3)]
    sdf = np.empty((dims[2], dims[1], dims[0]), dtype=np.float32)
    ray = Vector((1.0, 0.0, 0.0))
    start = float(lo[0] - cell)
    # A tiny offset keeps rays off edges that are aligned with the grid.
    eps = cell * 1.37e-3
    find, cast = tree.find_nearest, tree.ray_cast
    for k, z in enumerate(axes[2]):
        for j, y in enumerate(axes[1]):
            row = sdf[k, j]
            for i, x in enumerate(axes[0]):
                row[i] = find((x, y, z))[3]
            hits = []
            pos = Vector((start, y + eps, z + eps * 0.7))
            for _ in range(256):
                loc = cast(pos, ray)[0]
                if loc is None:
                    break
                hits.append(loc.x)
                pos.x = loc.x + cell * 1e-3
            if hits and len(hits) % 2 == 0:  # an odd count means an open surface
                inside = np.searchsorted(hits, axes[0]) % 2 == 1
                row[inside] *= -1.0
    result = (key, sdf, Vector(center), Vector(half))
    _cache[uid] = result
    return result
