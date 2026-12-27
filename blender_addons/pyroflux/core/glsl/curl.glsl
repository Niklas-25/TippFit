void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  vec3 p = vec3(c) + 0.5;
  vec3 dx = vel_at(p + vec3(1, 0, 0)) - vel_at(p - vec3(1, 0, 0));
  vec3 dy = vel_at(p + vec3(0, 1, 0)) - vel_at(p - vec3(0, 1, 0));
  vec3 dz = vel_at(p + vec3(0, 0, 1)) - vel_at(p - vec3(0, 0, 1));
  vec3 w = 0.5 * vec3(dy.z - dz.y, dz.x - dx.z, dx.y - dy.x);
  imageStore(out_img, c, vec4(w, length(w)));
}
