/* Molecular and small scale turbulent mixing of heat, fuel and flame. */
const float EDDIES = 0.02;

void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  vec4 r = vec4(0.0);
  if (texelFetch(tile_tx, c / 8, 0).x > 0.0) {
    r = texelFetch(src_tx, c, 0);
    if (has_solid == 0 || texelFetch(solid_tx, c, 0).x < 0.5) {
      vec4 sum = vec4(0.0);
      for (int i = 0; i < 6; i++) {
        ivec3 n = c + axis_i(i / 2) * ((i & 1) * 2 - 1);
        if (any(lessThan(n, ivec3(0))) || any(greaterThanEqual(n, dims))) { continue; }
        if (has_solid != 0 && texelFetch(solid_tx, n, 0).x > 0.5) { continue; }
        sum += texelFetch(src_tx, n, 0) - r;
      }
      /* Eddies smaller than a voxel mix in proportion to the speed of the flow. */
      float eddies = EDDIES * length(texelFetch(vel_tx, c, 0).xyz) * k;
      r += vec4(0.0, 1.0, 1.0, 1.0) * min(amount + eddies, 0.16) * sum;
    }
  }
  imageStore(out_img, c, r);
}
