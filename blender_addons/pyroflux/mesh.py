"""Triangles of evaluated objects, ready for the GPU distance fields."""
import math
import zlib

import numpy as np
from mathutils import Vector

from .core.params import MeshData

MAX_TRIS = 24_000
_cache = {}  # content -> MeshData


def clear_cache():
    _cache.clear()


def read(ob_eval, memo=None):
    """(coordinates [n, 3], triangles [m, 3], content key) in object space, or None without faces.

    `memo`: results of this frame, objects with the same mesh are read only once."""
    if memo is not None and ob_eval.type == 'MESH':
        pointer = ob_eval.data.as_pointer()
        if pointer not in memo:
            memo[pointer] = read(ob_eval)
        return memo[pointer]
    try:
        mesh = ob_eval.to_mesh()
    except RuntimeError:  # object types without geometry
        return None
    if mesh is None:
        return None
    try:
        n, m = len(mesh.vertices), len(mesh.loop_triangles)
        if n == 0 or m == 0:
            return None
        co = np.empty(n * 3, dtype=np.float32)
        mesh.vertices.foreach_get("co", co)
        tris = np.empty(m * 3, dtype=np.int32)
        mesh.loop_triangles.foreach_get("vertices", tris)
    finally:
        ob_eval.to_mesh_clear()
    if not np.isfinite(co).all():
        return None
    key = (n, m, zlib.crc32(co), zlib.adler32(co), zlib.crc32(tris))
    return co.reshape(-1, 3), tris.reshape(-1, 3), key


def _simplify(co, tris, cell):
    """Merge vertices in a grid until few enough triangles are left. A closed surface stays closed."""
    points, faces = co, tris
    while len(faces) > MAX_TRIS:
        ids = np.floor((co - co.min(0)) / cell).astype(np.int64)
        _, first, inverse = np.unique(ids[:, 0] | ids[:, 1] << 21 | ids[:, 2] << 42, return_index=True,
                                      return_inverse=True)
        points, faces = co[first], inverse.reshape(-1)[tris]
        faces = faces[(faces[:, 0] != faces[:, 1]) & (faces[:, 1] != faces[:, 2]) & (faces[:, 2] != faces[:, 0])]
        cell *= 1.4
    return points, faces


def is_closed(tris):
    """Every edge is used equally often in both directions."""
    a, b = tris.reshape(-1), np.roll(tris, -1, axis=1).reshape(-1)
    n = int(tris.max()) + 1
    lo, hi = np.minimum(a, b).astype(np.int64), np.maximum(a, b)
    _, index = np.unique(lo * n + hi, return_inverse=True)
    return not np.bincount(index.reshape(-1), weights=np.where(a < b, 1.0, -1.0)).any()


def build(raw, scale, voxel, previous=None, fps=24.0):
    """(MeshData, uniform scale) of a result of `read`. `previous`: that of the last frame, for deforming meshes."""
    co, tris, key = raw
    scale = np.array(scale, dtype=np.float32)
    velocity, uniform = None, 1.0
    if previous is not None and previous[2] != key and previous[0].shape == co.shape:
        delta = (co - previous[0]) * scale * fps
        if np.abs(delta).max() > 1e-4:
            velocity = delta
    if velocity is None and np.abs(scale / scale[0] - 1.0).max() < 1e-4 and scale[0] > 1e-6:
        uniform = float(scale[0])
        scale = np.ones(3, dtype=np.float32)
        voxel = voxel / 2.0 ** round(math.log2(uniform))  # similar sizes share one resolution
    key = (*key, *(round(float(s), 6) for s in scale), round(voxel, 7))
    if velocity is not None:
        key = (*key, previous[2])
    if key in _cache:
        _cache[key] = data = _cache.pop(key)
        return data, uniform
    co = co * scale
    lo, hi = co.min(0), co.max(0)
    closed = is_closed(tris)
    if velocity is not None:
        co = np.hstack([co, velocity])
    if len(tris) > MAX_TRIS:
        points, faces = _simplify(co[:, :3], tris, max(voxel * 0.7, float((hi - lo).max()) / 128))
        if velocity is not None:  # pick the velocity of the kept vertices
            order = {tuple(p): i for i, p in enumerate(co[:, :3].tolist())}
            co = np.hstack([points, co[[order[tuple(p)] for p in points.tolist()], 3:]])
        else:
            co = points
        tris = faces
    if not len(tris):
        return None, uniform
    corners = co[tris]
    a, b, c = np.moveaxis(corners[..., :3].astype(np.float64), 1, 0)
    normals = np.cross(b - a, c - a)
    area = float(np.linalg.norm(normals, axis=1).sum()) * 0.5
    # A plate of thickness t has the volume t / 2 * area. The bounds would miss the thin wall of a pipe or bowl.
    thickness = 2.0 * abs(float(np.einsum('ij,ij->', a - lo, normals)) / 6.0) / max(area, 1e-12) if closed else 0.0
    data = MeshData(key, corners[..., :3], corners[..., 3:].mean(1) if velocity is not None else None,
                    Vector(lo), Vector(hi), closed, voxel, thickness)
    while len(_cache) >= 256:
        _cache.pop(next(iter(_cache)))
    _cache[key] = data
    return data, uniform


def contains(data, point):
    """Winding number test, `point` in the space of the triangles."""
    if not data.closed or any(p < a or p > b for p, a, b in zip(point, data.lo, data.hi)):
        return False
    a, b, c = np.moveaxis(data.tris - np.array(point, dtype=np.float32), 1, 0).astype(np.float64)
    la, lb, lc = (np.linalg.norm(v, axis=1) for v in (a, b, c))
    num = np.einsum('ij,ij->i', a, np.cross(b, c))
    den = (la * lb * lc + np.einsum('ij,ij->i', a, b) * lc + np.einsum('ij,ij->i', b, c) * la +
           np.einsum('ij,ij->i', c, a) * lb)
    return abs(np.arctan2(num, den).sum()) > 0.6 * 2 * np.pi
