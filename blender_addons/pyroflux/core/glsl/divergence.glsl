float face(ivec3 c, int a)
{
  ivec3 e = axis_i(a);
  if (c[a] == 0 && closed_lo[a] != 0) { return 0.0; }
  if (c[a] == dims[a] && closed_hi[a] != 0) { return 0.0; }
  if (has_solid != 0) {
    if (c[a] < dims[a] && is_solid(c)) { return texelFetch(solid_vel_tx, c, 0)[a]; }
    if (c[a] > 0 && is_solid(c - e)) { return texelFetch(solid_vel_tx, c - e, 0)[a]; }
  }
  return texelFetch(vel_tx, c, 0)[a];
}
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  float d = 0.0;
  if (!is_solid(c)) {
    for (int a = 0; a < 3; a++) { d += face(c + axis_i(a), a) - face(c, a); }
    d -= h * (texelFetch(vel_tx, c, 0).w + expansion * texelFetch(scalar_tx, c, 0).w);
  }
  imageStore(out_img, c, vec4(d, 0.0, 0.0, 1.0));
}
