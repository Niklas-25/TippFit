/* Molecular and small scale turbulent mixing of heat, fuel and flame, and the heat that glowing soot radiates away. */
const float EDDIES = 0.02;

/* Part of the radiation at p that leaves the fire. Thick flames are opaque: only their surface cools, turns dark and
 * shows the hot inside in its cracks. `absorption` of soot and smoke per voxel. */
float escaping(vec3 p)
{
  if (absorption <= 0.0) { return 1.0; }
  float way = clamp(1.0 / absorption, 1.0, 16.0);  /* mean free path in voxels */
  float open = 0.0;
  for (int i = 0; i < 6; i++) {
    vec3 d = vec3(axis_i(i / 2)) * float((i & 1) * 2 - 1) * way;
    vec4 s = textureLod(src_tx, (p + 0.5 * d) / vec3(dims), 0.0) + textureLod(src_tx, (p + 1.5 * d) / vec3(dims), 0.0) +
             textureLod(src_tx, (p + 3.0 * d) / vec3(dims), 0.0) * 2.0;
    open += exp(-absorption * way * (s.x + s.w)) / 6.0;
  }
  return open;
}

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
    /* Exact solution of T' = -radiation T^4. */
    if (radiation > 0.0 && r.y > 0.3) {
      r.y /= pow(1.0 + 3.0 * radiation * escaping(vec3(c) + 0.5) * r.y * r.y * r.y, 1.0 / 3.0);
    }
  }
  imageStore(out_img, c, r);
}
