/* One texel per 8^3 block: 1 when the block holds any smoke, heat, fuel or flame. */
void main()
{
  ivec3 t = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(t, dims / 8))) { return; }
  float m = 0.0;
  for (int z = 0; z < 8 && m == 0.0; z++) {
    for (int y = 0; y < 8 && m == 0.0; y++) {
      for (int x = 0; x < 8; x++) {
        if (dot(texelFetch(scalar_tx, t * 8 + ivec3(x, y, z), 0), vec4(1.0)) > 0.0) { m = 1.0; break; }
      }
    }
  }
  imageStore(out_img, t, vec4(m, 0.0, 0.0, 1.0));
}
