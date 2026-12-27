/* Residual of the fine level, averaged onto the coarse level (factor 4 = (2h)^2 / h^2). */
void main()
{
  ivec3 cc = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(cc, dims / 2))) { return; }
  float r = 0.0;
  for (int i = 0; i < 8; i++) {
    ivec3 c = cc * 2 + ivec3(i & 1, (i >> 1) & 1, i >> 2);
    if (is_solid(c)) { continue; }
    float p = texelFetch(p_tx, c, 0).x;
    float l = 0.0;
    float diag = 0.0;
    for (int a = 0; a < 3; a++) {
      for (int s = -1; s <= 1; s += 2) {
        bool nb;
        float w = link(c, a, s, nb);
        diag += w;
        l += w * ((nb ? texelFetch(p_tx, c + axis_i(a) * s, 0).x : 0.0) - p);
      }
    }
    if (diag > 1e-3) { r += texelFetch(rhs_tx, c, 0).x - l; }  /* no equation in a sealed cell */
  }
  imageStore(out_img, cc, vec4(0.5 * r, 0.0, 0.0, 1.0));
}
