/* Scalar advection. Tiles without content (tile_tx == 0) are skipped. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  vec4 r = vec4(0.0);
  if (texelFetch(tile_tx, c / 8, 0).x > 0.0) {
    vec3 q = stop_at_walls(vec3(c) + 0.5, trace(vec3(c) + 0.5, k));
    if (all(greaterThanEqual(q, vec3(0.0))) && all(lessThanEqual(q, vec3(dims)))) {
      r = textureLod(src_tx, q / vec3(dims), 0.0);
      /* Solids hold no smoke. Without this, smoke would vanish along every surface. */
      if (has_solid != 0) { r /= max(1.0 - textureLod(solid_tx, q / vec3(dims), 0.0).x, 0.25); }
    }
  }
  imageStore(out_img, c, r);
}
