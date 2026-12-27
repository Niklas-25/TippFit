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
    if (blast > 0.0) { b = min(b, 1.0 / blast); }  /* The flow cannot follow more than twice the volume per step. */
    s.z -= b;
    /* Hotter than about 2600 K nothing burns in air, no matter how much fuel there is. */
    float room = max(2.6 - s.y, 1e-3);
    s.y += room * (1.0 - exp(-b * heat / room));
    /* Soot grows on soot: fresh fuel burns blue at first, further up the flame turns yellow. */
    s.w += b * flame_gain * mix(1.0, min(0.1 + s.w * 15.0, 1.0), blue_base);
    s.x += b * burn_smoke;
    /* Burnt fuel becomes gas. It pushes everything away (see divergence.glsl) and thins out what has not burnt yet,
     * so V / V0 = 1 + blast * fuel: the amount of fuel decides about the size of an explosion. */
    if (blast > 0.0) {
      float growth = blast * b;
      s.z /= 1.0 + growth;
      vec4 v = imageLoad(vel_img, c);
      v.w += growth / dt;
      imageStore(vel_img, c, v);
    }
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
