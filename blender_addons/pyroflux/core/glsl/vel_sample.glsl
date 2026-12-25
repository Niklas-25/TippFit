vec3 vel_at(vec3 p)
{
  vec3 s = 1.0 / vec3(textureSize(vel_tx, 0));
  return vec3(textureLod(vel_tx, (p + vec3(0.5, 0.0, 0.0)) * s, 0.0).x,
              textureLod(vel_tx, (p + vec3(0.0, 0.5, 0.0)) * s, 0.0).y,
              textureLod(vel_tx, (p + vec3(0.0, 0.0, 0.5)) * s, 0.0).z);
}
/* Midpoint back-trace. `k` is dt / voxel size, negative to trace forward. */
vec3 trace(vec3 p, float k)
{
  vec3 mid = p - 0.5 * k * vel_at(p);
  return p - k * vel_at(mid);
}
