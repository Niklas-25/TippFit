/* xyz = velocity of the nearest triangle, w = signed distance [m]. Open surfaces stay positive. */
void main()
{
  ivec3 g = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(g, dims))) { return; }
  vec4 acc = texelFetch(acc_tx, g, 0);
  int t = int(acc.z);
  vec3 v = texelFetch(tri_tx, ivec2((t % 256) * 4 + 3, t / 256), 0).xyz;
  imageStore(out_img, g, vec4(v, sqrt(acc.x) * (abs(acc.y) > 0.6 ? -1.0 : 1.0)));
}
