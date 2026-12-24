/* In-place emission, dispatched only over the bounds of the emitter. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID) + origin;
  if (any(greaterThanEqual(c, dims))) { return; }
  vec3 x = vec3(c) + 0.5;
  float d = shape_sdf((to_local * vec4(x, 1.0)).xyz);
  if (surface > 0.0) { d = abs(d) - surface; }
  if (noise_amount > 0.0) {
    d += noise_amount * fbm(x * noise_freq + vec3(0.0, 0.0, -time * 3.0) + 13.7) *
         (surface > 0.0 ? 2.0 * surface : max(ext.x, max(ext.y, ext.z)));
  }
  float m = smoothstep(0.5, -0.5 - softness, d);
  if (m <= 0.0) { return; }
  vec4 s = imageLoad(scalar_img, c);
  /* Smoke and fuel follow `mode`: 0 replace, 1 add per second, 2 add up to `limit`. */
  vec2 a = amount.xz * m;
  if (mode == 0) { s.xz = max(s.xz, a); }
  else if (mode == 1) { s.xz += a * dt; }
  else { s.xz = max(s.xz, min(s.xz + a * dt, vec2(limit * m))); }
  s.y = max(s.y, amount.y * m);
  imageStore(scalar_img, c, s);
  vec4 v = imageLoad(vel_img, c);
  vec3 target = velocity + inherit * (x - (motion * vec4(x, 1.0)).xyz) * motion_scale;
  if (use_velocity != 0) { v.xyz = mix(v.xyz, target, m); }
  v.w += pressure * m;
  imageStore(vel_img, c, v);
}
