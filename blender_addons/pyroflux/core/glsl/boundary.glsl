/* Boundary conditions. Domain sides are closed (no flow) or open (pressure 0 on the face).
 * `coarse` 0: solid_tx holds the obstacles of the finest level. Otherwise it holds the open share (0..1) of the
 * faces between c - e_a and c in component a, so that walls thinner than a coarse cell stay closed. */
bool is_solid(ivec3 c) { return has_solid != 0 && coarse == 0 && texelFetch(solid_tx, c, 0).x > 0.5; }

/* Weight of the neighbour c + s * e_a in the Laplacian; `nb` is false when its pressure is 0. */
float link(ivec3 c, int a, int s, out bool nb)
{
  ivec3 o = c + axis_i(a) * s;
  float w = 1.0;
  if (has_solid != 0 && coarse != 0) { w = texelFetch(solid_tx, s > 0 ? o : c, 0)[a]; }
  nb = false;
  if (o[a] < 0) { return closed_lo[a] != 0 ? 0.0 : 2.0 * w; }
  if (o[a] >= dims[a]) { return closed_hi[a] != 0 ? 0.0 : 2.0 * w; }
  if (is_solid(o)) { return 0.0; }
  nb = w > 0.0;
  return w;
}
