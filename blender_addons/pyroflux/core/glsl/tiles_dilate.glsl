void main()
{
  ivec3 t = ivec3(gl_GlobalInvocationID);
  ivec3 n = dims / 8;
  if (any(greaterThanEqual(t, n))) { return; }
  float m = 0.0;
  for (int i = 0; i < 27; i++) {
    ivec3 o = t + ivec3(i % 3, (i / 3) % 3, i / 9) - 1;
    if (all(greaterThanEqual(o, ivec3(0))) && all(lessThan(o, n))) { m = max(m, texelFetch(src_tx, o, 0).x); }
  }
  imageStore(out_img, t, vec4(m, 0.0, 0.0, 1.0));
}
