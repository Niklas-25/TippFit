/* Vorticity confinement force per cell. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  ivec3 hi = dims - 1;
  vec3 g;
  for (int a = 0; a < 3; a++) {
    ivec3 e = axis_i(a);
    g[a] = texelFetch(curl_tx, min(c + e, hi), 0).w - texelFetch(curl_tx, max(c - e, ivec3(0)), 0).w;
  }
  imageStore(out_img, c, vec4(cross(g / (length(g) + 1e-4), texelFetch(curl_tx, c, 0).xyz), 0.0));
}
