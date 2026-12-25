/* The way from p to q ends in front of the first wall. Fast flows cover several voxels per step and would
 * otherwise carry fire through it. */
vec3 stop_at_walls(vec3 p, vec3 q)
{
  float way = length(q - p);
  if (has_solid == 0 || way <= 1.0 || texelFetch(solid_tx, clamp(ivec3(floor(p)), ivec3(0), dims - 1), 0).x > 0.5) {
    return q;
  }
  int steps = int(ceil(min(way, 64.0) * 1.5));
  vec3 free = p;
  for (int i = 1; i <= steps; i++) {
    vec3 s = mix(p, q, float(i) / float(steps));
    if (texelFetch(solid_tx, clamp(ivec3(floor(s)), ivec3(0), dims - 1), 0).x > 0.5) { return free; }
    free = s;
  }
  return q;
}
