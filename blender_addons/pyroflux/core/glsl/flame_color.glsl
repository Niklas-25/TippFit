/* Planckian colour (Tanner Helland's fit), t in 1000 K, linear output. */
vec3 blackbody(float t)
{
  float x = clamp(t, 0.8, 12.0) * 10.0;
  vec3 c = vec3(1.0, 0.39008 * log(x) - 0.63184, (x < 19.5) ? 0.0 : 0.54321 * log(x - 10.0) - 1.19625);
  return pow(clamp(c, 0.0, 1.0), vec3(2.2));
}

/* Light of glowing soot, and the weak blue light of the burning fuel itself. `s`: smoke, temperature, fuel, flame */
vec3 flame_color(vec4 s)
{
  /* Blue light comes from rich gas that burns before the soot forms, lights.py has the same numbers. */
  vec3 fuel = vec3(0.0);
  if (fuel_glow > 0.0 && s.z > 0.0) {
    float b = burning(s.y, s.z, ignition, needs_air);
    fuel = fuel_color * fuel_glow * b * min(4.0 * b, 1.0) * exp(-10.0 * s.w);
  }
  float t = clamp((s.y - temp_lo) / max(temp_hi - temp_lo, 1e-3), 0.0, 1.0);
  float glow = (s.w > 1e-3) ? s.w * pow(t, glow_contrast) : 0.0;
  if (use_blackbody != 0) { return (blackbody(s.y * blackbody_scale) * glow + fuel) * flame_intensity; }
  vec3 c = mix(flame_low, flame_mid, smoothstep(0.0, 0.5, t));
  return (mix(c, flame_high, smoothstep(0.5, 1.0, t)) * glow + fuel) * flame_intensity;
}
