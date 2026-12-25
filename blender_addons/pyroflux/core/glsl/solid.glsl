/* `hollow` keeps only a shell of the surface, `shell` thickens it [voxels]. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID) + origin;
  if (any(greaterThanEqual(c, dims))) { return; }
  vec3 x = vec3(c) + 0.5;
  vec3 p = (to_local * vec4(x, 1.0)).xyz;
  float d = shape_sdf(p);
  if ((hollow != 0 ? abs(d) : d) > shell) { return; }
  vec3 v = (x - (motion * vec4(x, 1.0)).xyz) * motion_scale;
  if (shape == 5) { v += (from_local * vec4(mesh_velocity(p), 0.0)).xyz; }
  float l = length(v);
  if (l > max_speed) { v *= max_speed / l; }
  imageStore(solid_img, c, vec4(v, 1.0));
}
