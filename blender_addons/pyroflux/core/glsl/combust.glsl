/* Combustion model. Temperature is stored in units of 1000 K.
 * Hot fuel that is mixed with air burns into heat, flame (glowing soot) and some smoke. Flame that
 * cools below the extinction temperature turns into smoke. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(c, dims))) { return; }
  vec4 s = max(imageLoad(scalar_img, c), vec4(0.0));
  if (s.x + s.y + s.z + s.w <= 0.0) { return; }
  if (has_solid != 0 && texelFetch(solid_tx, c, 0).x > 0.5) {
    imageStore(scalar_img, c, vec4(0.0));
    return;
  }
  if (s.z > 0.0) {
    float b = burning(s.y, s.z, ignition, needs_air);
    b = s.z * (1.0 - exp(-burn_rate * dt * b / s.z));
    s.z -= b;
    s.y += b * heat;
    /* Soot grows on soot: fresh fuel burns blue at first, further up the flame turns yellow. */
    s.w += b * flame_gain * mix(1.0, min(0.1 + s.w * 15.0, 1.0), blue_base);
    s.x += b * burn_smoke;
  }
  if (s.y < extinction) {
    float lost = s.w * (1.0 - exp(-8.0 * dt));
    s.w -= lost;
    s.x += lost * soot;
  }
  /* Glowing soot radiates its heat away, exact solution of T' = -radiation T^4. */
  s.y /= pow(1.0 + 3.0 * radiation * dt * s.y * s.y * s.y, 1.0 / 3.0);
  s = max(s * keep - loss * dt, vec4(0.0));
  s = min(s, vec4(16.0));
  /* Flush tiny values so that empty tiles become inactive again. */
  s = mix(s, vec4(0.0), lessThan(s, vec4(1e-3)));
  imageStore(scalar_img, c, s);
}
