/* Planckian colour (Tanner Helland's fit), t in 1000 K, linear output. */
vec3 blackbody(float t)
{
  float x = clamp(t, 0.8, 12.0) * 10.0;
  vec3 c = vec3(1.0, 0.39008 * log(x) - 0.63184, (x < 19.5) ? 0.0 : 0.54321 * log(x - 10.0) - 1.19625);
  return pow(clamp(c, 0.0, 1.0), vec3(2.2));
}

vec3 flame_color(float flame, float temp)
{
  if (flame <= 1e-3) { return vec3(0.0); }
  float t = clamp((temp - temp_lo) / max(temp_hi - temp_lo, 1e-3), 0.0, 1.0);
  if (use_blackbody != 0) { return blackbody(temp * blackbody_scale) * t * flame * flame_intensity; }
  vec3 c = mix(flame_low, flame_mid, smoothstep(0.0, 0.5, t));
  return mix(c, flame_high, smoothstep(0.5, 1.0, t)) * (0.15 + 0.85 * t) * flame * flame_intensity;
}
