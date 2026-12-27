/* Trilinear sample of the cells without an obstacle, otherwise smoke would vanish along every surface. A cell that a
 * moving obstacle has just covered may still hold hot gas. It must not count, or the heat next to it grows without end. */
vec4 open_cells(vec3 q)
{
  vec3 t = fract(q - 0.5);
  ivec3 low = ivec3(floor(q - 0.5));
  vec4 sum = vec4(0.0);
  float weights = 0.0;
  for (int i = 0; i < 8; i++) {
    ivec3 o = ivec3(i & 1, (i >> 1) & 1, i >> 2);
    ivec3 n = clamp(low + o, ivec3(0), dims - 1);
    vec3 w = mix(1.0 - t, t, vec3(o));
    float open = w.x * w.y * w.z * (1.0 - texelFetch(solid_tx, n, 0).x);
    sum += texelFetch(src_tx, n, 0) * open;
    weights += open;
  }
  return sum / max(weights, 0.25);
}

/* Scalar advection. Tiles without content (tile_tx == 0) are skipped. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  vec4 r = vec4(0.0);
  if (texelFetch(tile_tx, c / 8, 0).x > 0.0) {
    vec3 q = stop_at_walls(vec3(c) + 0.5, trace(vec3(c) + 0.5, k));
    if (all(greaterThanEqual(q, vec3(0.0))) && all(lessThanEqual(q, vec3(dims)))) {
      r = has_solid != 0 && textureLod(solid_tx, q / vec3(dims), 0.0).x > 0.0 ? open_cells(q) :
                                                                                textureLod(src_tx, q / vec3(dims), 0.0);
    }
  }
  imageStore(out_img, c, r);
}
