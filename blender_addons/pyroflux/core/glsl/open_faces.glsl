/* Open share of the faces of a coarse cell: the mean of the four fine faces it consists of. */
float fine(ivec3 f, int a)
{
  if (from_mask == 0) { return texelFetch(src_tx, f, 0)[a]; }
  ivec3 e = axis_i(a);
  bool lo = f[a] > 0 && texelFetch(src_tx, f - e, 0).x > 0.5;
  bool hi = f[a] < dims[a] * 2 && texelFetch(src_tx, f, 0).x > 0.5;
  return lo || hi ? 0.0 : 1.0;
}
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThan(c, dims))) { return; }
  vec3 w = vec3(0.0);
  for (int a = 0; a < 3; a++) {
    ivec3 e = axis_i(a);
    if (any(greaterThanEqual(c, dims + e))) { continue; }
    ivec3 u = axis_i((a + 1) % 3);
    ivec3 v = axis_i((a + 2) % 3);
    for (int i = 0; i < 4; i++) { w[a] += 0.25 * fine(c * 2 + u * (i & 1) + v * (i >> 1), a); }
  }
  imageStore(out_img, c, vec4(w, 0.0));
}
