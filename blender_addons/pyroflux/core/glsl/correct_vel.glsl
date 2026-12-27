/* MacCormack correction for velocity: src = field, fwd = advected field. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThan(c, dims))) { return; }
  ivec3 size = textureSize(src_tx, 0);
  vec3 r = vec3(0.0);
  vec3 fwd = texelFetch(fwd_tx, c, 0).xyz;
  vec3 old = texelFetch(src_tx, c, 0).xyz;
  for (int a = 0; a < 3; a++) {
    ivec3 e = axis_i(a);
    if (any(greaterThanEqual(c, dims + e))) { continue; }
    vec3 p = vec3(c) + 0.5 - 0.5 * vec3(e);
    vec3 q = trace(p, k);
    if (from_outside(q)) { continue; }
    vec3 back = trace(p, -k);
    if (q != stop_at_walls(p, q) || back != stop_at_walls(p, back)) {  /* the correction would look behind a wall */
      r[a] = fwd[a];
      continue;
    }
    back = clamp(back, vec3(0.0), vec3(dims));
    float v = textureLod(fwd_tx, (back + 0.5 * vec3(e)) / vec3(size), 0.0)[a];
    q = clamp(q, vec3(0.0), vec3(dims)) + 0.5 * vec3(e) - 0.5;
    ivec3 b = ivec3(floor(q));
    float lo = 1e30;
    float hi = -1e30;
    for (int i = 0; i < 8; i++) {
      ivec3 o = clamp(b + ivec3(i & 1, (i >> 1) & 1, i >> 2), ivec3(0), size - 1);
      float s = texelFetch(src_tx, o, 0)[a];
      lo = min(lo, s);
      hi = max(hi, s);
    }
    r[a] = clamp(fwd[a] + 0.5 * (old[a] - v), lo, hi);
  }
  imageStore(out_img, c, vec4(r, 0.0));
}
