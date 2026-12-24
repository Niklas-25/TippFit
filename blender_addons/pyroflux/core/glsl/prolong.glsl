/* Add the trilinearly interpolated coarse correction. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  ivec3 hi = dims / 2 - 1;
  ivec3 b = c / 2;
  ivec3 o = (c & 1) * 2 - 1;
  float v = 0.0;
  for (int i = 0; i < 8; i++) {
    ivec3 k = ivec3(i & 1, (i >> 1) & 1, i >> 2);
    vec3 w = mix(vec3(0.75), vec3(0.25), vec3(k));
    v += w.x * w.y * w.z * texelFetch(coarse_tx, clamp(b + o * k, ivec3(0), hi), 0).x;
  }
  imageStore(p_img, c, vec4(imageLoad(p_img, c).x + v, 0.0, 0.0, 1.0));
}
