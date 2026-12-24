/* Boundary conditions. Domain sides are closed (no flow) or open (pressure 0 on the face). */
bool is_solid(ivec3 c) { return has_solid != 0 && texelFetch(solid_tx, c, 0).x > 0.5; }

/* Weight of the neighbour c + s * e_a in the Laplacian; `nb` is false when its pressure is 0. */
float link(ivec3 c, int a, int s, out bool nb)
{
  ivec3 o = c + axis_i(a) * s;
  nb = false;
  if (o[a] < 0) { return closed_lo[a] != 0 ? 0.0 : 2.0; }
  if (o[a] >= dims[a]) { return closed_hi[a] != 0 ? 0.0 : 2.0; }
  if (is_solid(o)) { return 0.0; }
  nb = true;
  return 1.0;
}
