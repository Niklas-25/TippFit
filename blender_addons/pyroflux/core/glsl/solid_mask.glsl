/* Obstacle flag of the finest level. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  imageStore(out_img, c, vec4(texelFetch(src_tx, c, 0).w, 0.0, 0.0, 1.0));
}
