/* Semi-Lagrangian velocity advection, one trace per staggered component. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThan(c, dims))) { return; }
  vec3 r = vec3(0.0);
  for (int a = 0; a < 3; a++) {
    ivec3 e = axis_i(a);
    if (any(greaterThanEqual(c, dims + e))) { continue; }
    vec3 p = vec3(c) + 0.5 - 0.5 * vec3(e);
    vec3 q = stop_at_walls(p, trace(p, k));
    if (from_outside(q)) { continue; }
    q = clamp(q, vec3(0.0), vec3(dims));
    vec3 uv = (q + 0.5 * vec3(e)) / vec3(textureSize(src_tx, 0));
    r[a] = textureLod(src_tx, uv, 0.0)[a];
  }
  imageStore(out_img, c, vec4(r, 0.0));
}
