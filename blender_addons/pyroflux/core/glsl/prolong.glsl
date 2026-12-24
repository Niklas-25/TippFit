/* Add the trilinearly interpolated coarse correction. Never through a wall: the two sides have
 * nothing to do with each other, and the solver would diverge in narrow rooms. */
float open_to(ivec3 b, ivec3 o, int a)  /* share of the face from b towards o[a] */
{
  return texelFetch(weight_tx, b + (o[a] > 0 ? axis_i(a) : ivec3(0)), 0)[a];
}
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  ivec3 hi = dims / 2 - 1;
  ivec3 b = c / 2;
  ivec3 o = (c & 1) * 2 - 1;
  float v = 0.0;
  for (int i = 0; i < 8; i++) {
    ivec3 k = ivec3(i & 1, (i >> 1) & 1, i >> 2);
    vec3 w = mix(vec3(0.75), vec3(0.25), vec3(k));
    ivec3 q = b;
    for (int a = 0; a < 3; a++) {
      if (k[a] == 0) { continue; }
      ivec3 n = q + axis_i(a) * o[a];
      if (n[a] < 0 || n[a] > hi[a]) { continue; }
      if (has_solid != 0 && open_to(q, o, a) < 0.5) { continue; }
      q = n;
    }
    v += w.x * w.y * w.z * texelFetch(coarse_tx, q, 0).x;
  }
  imageStore(p_img, c, vec4(imageLoad(p_img, c).x + v, 0.0, 0.0, 1.0));
}
