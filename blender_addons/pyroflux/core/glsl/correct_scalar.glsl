/* MacCormack correction with a local min/max limiter. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  vec4 r = vec4(0.0);
  if (texelFetch(tile_tx, c / 8, 0).x > 0.0) {
    vec3 p = vec3(c) + 0.5;
    vec4 fwd = texelFetch(fwd_tx, c, 0);
    vec3 q = trace(p, k);
    vec3 back = trace(p, -k);
    r = fwd;
    /* No correction where a wall ends one of the ways. */
    bool inside = q == stop_at_walls(p, q) && back == stop_at_walls(p, back) &&
                  all(greaterThan(min(q, back), vec3(0.5))) && all(lessThan(max(q, back), vec3(dims) - 0.5));
    if (inside) {
      ivec3 b = ivec3(floor(q - 0.5));
      vec4 lo = vec4(1e30);
      vec4 hi = vec4(-1e30);
      for (int i = 0; i < 8; i++) {
        vec4 s = texelFetch(src_tx, clamp(b + ivec3(i & 1, (i >> 1) & 1, i >> 2), ivec3(0), dims - 1), 0);
        lo = min(lo, s);
        hi = max(hi, s);
      }
      vec4 v = textureLod(fwd_tx, back / vec3(dims), 0.0);
      r = clamp(fwd + 0.5 * (texelFetch(src_tx, c, 0) - v), lo, hi);
    }
  }
  imageStore(out_img, c, r);
}
