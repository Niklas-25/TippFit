/* Red-black Gauss-Seidel. The dispatch covers half of x, every invocation is a cell of `color`. */
void main()
{
  ivec3 g = ivec3(gl_GlobalInvocationID);
  ivec3 c = ivec3(g.x * 2 + ((g.y + g.z + color) & 1), g.y, g.z);
  if (any(greaterThanEqual(c, dims))) { return; }
  float p = 0.0;
  if (!is_solid(c)) {
    float sum = 0.0;
    float diag = 0.0;
    for (int a = 0; a < 3; a++) {
      for (int s = -1; s <= 1; s += 2) {
        bool nb;
        float w = link(c, a, s, nb);
        diag += w;
        if (nb) { sum += w * imageLoad(p_img, c + axis_i(a) * s).x; }
      }
    }
    if (diag > 1e-3) { p = (sum - texelFetch(rhs_tx, c, 0).x) / diag; }
  }
  imageStore(p_img, c, vec4(p, 0.0, 0.0, 1.0));
}
