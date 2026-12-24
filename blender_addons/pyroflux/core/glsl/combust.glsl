/* Combustion model. Temperature is stored in units of 1000 K.
 * Fuel above the ignition temperature burns into heat, flame and some smoke. Flame that cools
 * below the extinction temperature turns into smoke. */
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
  if (s.y > ignition && s.z > 0.0) {
    float b = s.z * (1.0 - exp(-burn_rate * dt));
    s.z -= b;
    s.y += b * heat;
    s.w += b * flame_gain;
    s.x += b * burn_smoke;
  }
  if (s.y < extinction) {
    float lost = s.w * (1.0 - exp(-8.0 * dt));
    s.w -= lost;
    s.x += lost * soot;
  }
  s = max(s * keep - loss * dt, vec4(0.0));
  s = min(s, vec4(16.0));
  /* Flush tiny values so that empty tiles become inactive again. */
  s = mix(s, vec4(0.0), lessThan(s, vec4(1e-3)));
  imageStore(scalar_img, c, s);
}
