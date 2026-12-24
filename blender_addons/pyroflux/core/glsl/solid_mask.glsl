/* `ratio` 1 copies the solid flag, 2 coarsens it for the next multigrid level. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  float n = 0.0;
  if (ratio == 1) { n = texelFetch(src_tx, c, 0).w; }
  else {
    for (int i = 0; i < 8; i++) {
      n += texelFetch(src_tx, c * 2 + ivec3(i & 1, (i >> 1) & 1, i >> 2), 0).x;
    }
    n = (n >= 4.0) ? 1.0 : 0.0;
  }
  imageStore(out_img, c, vec4(n, 0.0, 0.0, 1.0));
}
