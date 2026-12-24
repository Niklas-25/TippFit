/* Signed distance [voxels] to the emitter / collider / shape. `ext` = half extents in voxels. */
float shape_sdf(vec3 p)
{
  vec3 e = max(ext, vec3(0.5));
  if (shape == 0) { /* ellipsoid */
    float k0 = length(p / e);
    float k1 = length(p / (e * e));
    return (k1 < 1e-6) ? -min(e.x, min(e.y, e.z)) : k0 * (k0 - 1.0) / k1;
  }
  if (shape == 1) { /* box */
    vec3 d = abs(p) - e;
    return length(max(d, vec3(0.0))) + min(max(d.x, max(d.y, d.z)), 0.0);
  }
  if (shape == 2) { /* cylinder */
    float r = (length(p.xy / e.xy) - 1.0) * min(e.x, e.y);
    vec2 d = vec2(r, abs(p.z) - e.z);
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
  }
  if (shape == 3) { /* cone, tip at +z */
    float t = clamp(0.5 - 0.5 * p.z / e.z, 0.0, 1.0);
    float r = (length(p.xy / e.xy) - t) * min(e.x, e.y);
    vec2 d = vec2(r, abs(p.z) - e.z);
    return length(max(d, vec2(0.0))) + min(max(d.x, d.y), 0.0);
  }
  if (shape == 4) { /* torus, tube radius = z extent */
    float r = max(min(e.x, e.y) - e.z, 0.5);
    return length(vec2(length(p.xy) - r, p.z)) - e.z;
  }
  /* mesh: baked distance field covering the bounds */
  vec3 q = clamp(p, -e, e);
  return textureLod(sdf_tx, q / e * 0.5 + 0.5, 0.0).w * sdf_scale + length(p - q);
}

vec3 mesh_velocity(vec3 p)
{
  vec3 e = max(ext, vec3(0.5));
  return textureLod(sdf_tx, clamp(p, -e, e) / e * 0.5 + 0.5, 0.0).xyz;
}
