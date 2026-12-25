/* pos = xyz voxel position, w = remaining life [s]; vel = xyz [m/s], w = initial life. */
void main()
{
  ivec2 c = ivec2(gl_GlobalInvocationID.xy);
  if (any(greaterThanEqual(c, imageSize(pos_img)))) { return; }
  vec4 p = imageLoad(pos_img, c);
  vec4 v = imageLoad(spark_vel_img, c);
  vec3 seed = vec3(c, float(frame % 4096) * 1.37);
  if (p.w <= 0.0) {
    if (hash13(seed + 9.1) < birth) {
      for (int i = 0; i < 6; i++) {
        vec3 q = vec3(hash13(seed + float(i) * 3.1), hash13(seed + float(i) * 5.3 + 40.0),
                      hash13(seed + float(i) * 7.7 + 80.0)) * vec3(dims);
        if (texelFetch(scalar_tx, min(ivec3(q), dims - 1), 0).w > 0.25) {
          vec3 r = vec3(hash13(seed + 101.0), hash13(seed + 202.0), hash13(seed + 303.0)) * 2.0 - 1.0;
          float l = life * (0.4 + 0.6 * hash13(seed + 404.0));
          p = vec4(q, l);
          v = vec4(vel_at(q) + r * speed, l);
          break;
        }
      }
    }
  }
  else {
    vec3 air = vel_at(clamp(p.xyz, vec3(0.0), vec3(dims)));
    v.xyz += (air - v.xyz) * (1.0 - exp(-drag * dt)) - up * gravity * dt;
    p.xyz += v.xyz * dt / h;
    p.w -= dt;
    if (any(lessThan(p.xyz, vec3(0.0))) || any(greaterThan(p.xyz, vec3(dims)))) { p.w = 0.0; }
  }
  imageStore(pos_img, c, p);
  imageStore(spark_vel_img, c, v);
}
