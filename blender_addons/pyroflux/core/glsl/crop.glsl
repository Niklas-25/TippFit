/* Copy a box of voxels for the readback. `stride` 2 averages blocks of 2^3 voxels. `velocity` != 0 writes the cell centred velocity instead. */
void main()
{
  ivec3 g = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(g, size))) { return; }
  ivec3 c = g * stride + origin;
  vec4 r = (stride == 1) ? texelFetch(src_tx, c, 0) :
           textureLod(src_tx, (vec3(c) + 0.5 * float(stride)) / vec3(textureSize(src_tx, 0)), 0.0);
  if (velocity != 0) {
    r = vec4(0.5 * (r.x + texelFetch(src_tx, c + ivec3(1, 0, 0), 0).x),
             0.5 * (r.y + texelFetch(src_tx, c + ivec3(0, 1, 0), 0).y),
             0.5 * (r.z + texelFetch(src_tx, c + ivec3(0, 0, 1), 0).z), 0.0);
  }
  imageStore(out_img, g, r);
}
