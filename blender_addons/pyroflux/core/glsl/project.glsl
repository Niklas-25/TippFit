void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThan(c, dims))) { return; }
  vec4 v = imageLoad(vel_img, c);
  for (int a = 0; a < 3; a++) {
    ivec3 e = axis_i(a);
    if (any(greaterThanEqual(c, dims + e))) { v[a] = 0.0; continue; }
    bool lo = c[a] == 0;
    bool hi = c[a] == dims[a];
    if ((lo && closed_lo[a] != 0) || (hi && closed_hi[a] != 0)) { v[a] = 0.0; continue; }
    if (!hi && is_solid(c)) { v[a] = texelFetch(solid_vel_tx, c, 0)[a]; continue; }
    if (!lo && is_solid(c - e)) { v[a] = texelFetch(solid_vel_tx, c - e, 0)[a]; continue; }
    float p1 = hi ? 0.0 : texelFetch(p_tx, c, 0).x;
    float p0 = lo ? 0.0 : texelFetch(p_tx, c - e, 0).x;
    v[a] -= (p1 - p0) * ((lo || hi) ? 2.0 : 1.0);
  }
  v.w = 0.0;
  imageStore(vel_img, c, v);
}
