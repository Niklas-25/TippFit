float sdf_at(vec3 x) { return shape_sdf((to_local * vec4(x, 1.0)).xyz); }

/* Noise swells an emitter far beyond its shape. True when a wall separates that part, x, from the shape. */
bool behind_wall(vec3 x, float d)
{
  if (has_solid == 0 || d < 2.0) { return false; }
  vec3 way = vec3(0.0);
  for (int a = 0; a < 3; a++) {
    vec3 e = vec3(axis_i(a));
    way[a] = sdf_at(x - e) - sdf_at(x + e);
  }
  way = normalize(way + 1e-6);
  for (float t = 1.0; t < min(d - 1.5, 64.0); t += 0.7) {
    if (texelFetch(solid_tx, clamp(ivec3(floor(x + way * t)), ivec3(0), dims - 1), 0).x > 0.5) { return true; }
  }
  return false;
}

/* In-place emission, dispatched only over the bounds of the emitter. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID) + origin;
  if (any(greaterThanEqual(c, dims))) { return; }
  vec3 x = vec3(c) + 0.5;
  float d = sdf_at(x);
  float outside = d;
  if (surface > 0.0) { d = abs(d) - surface; }
  if (noise_amount > 0.0) {
    d += noise_amount * fbm(x * noise_freq + vec3(0.0, 0.0, -time * 3.0) + 13.7) *
         (surface > 0.0 ? 2.0 * surface : max(ext.x, max(ext.y, ext.z)));
  }
  /* The soft edge must not reach the middle of a small emitter: it would never get hot enough to ignite. */
  float inner = max(-0.5 - softness, 0.87 - (surface > 0.0 ? surface : depth));
  float m = smoothstep(max(0.5, inner + 0.5), inner, d);
  if (m <= 0.0 || (noise_amount > 0.0 && behind_wall(x, outside))) { return; }
  vec4 s = imageLoad(scalar_img, c);
  /* Smoke and fuel follow `mode`: 0 replace, 1 add per second, 2 add up to `limit`. */
  vec2 a = amount.xz * m;
  if (mode == 0) { s.xz = max(s.xz, a); }
  else if (mode == 1) { s.xz += a * dt; }
  else { s.xz = max(s.xz, min(s.xz + a * dt, vec2(limit * m))); }
  /* Only the core is hot. The fuel around it burns when the flames reach it. */
  s.y = max(s.y, amount.y * (core < 1.0 ? 1.0 - smoothstep(0.6 * core, core, 1.0 + d / max(depth, 1.0)) : m));
  imageStore(scalar_img, c, s);
  vec4 v = imageLoad(vel_img, c);
  vec3 target = velocity + inherit * (x - (motion * vec4(x, 1.0)).xyz) * motion_scale;
  if (use_velocity != 0) { v.xyz = mix(v.xyz, target, m); }
  v.w += pressure * m;
  imageStore(vel_img, c, v);
}
