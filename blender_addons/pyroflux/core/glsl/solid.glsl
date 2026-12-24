void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID) + origin;
  if (any(greaterThanEqual(c, dims))) { return; }
  vec3 x = vec3(c) + 0.5;
  if (shape_sdf((to_local * vec4(x, 1.0)).xyz) > 0.0) { return; }
  imageStore(solid_img, c, vec4((x - (motion * vec4(x, 1.0)).xyz) * motion_scale, 1.0));
}
