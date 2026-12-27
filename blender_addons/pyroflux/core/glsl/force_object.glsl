/* One force object: 0 line, 1 point, 2 toroidal, 3 noise, 4 drag, 5 wind, 6 harmonic,
 * 7 like line, but the distance counts from the object itself (Blender's wind and vortex).
 * push / twist / repel act along the axis, around it and away from it.
 * Falloff: `power_law` 0 is (1 - d / radius) ^ falloff, 1 is Blender's (1 + d - d_min) ^ -falloff [m]. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID) + origin;
  if (any(greaterThan(c, dims))) { return; }
  vec4 v = imageLoad(vel_img, c);
  ivec3 cc = min(c, dims - 1);
  vec3 np = vec3(c) * noise_freq + vec3(seed * 13.7, seed * 7.1, seed * 3.3 - time * noise_speed);
  vec3 noise = (type == 3) ? vec_noise(np) : vec3(0.0);
  float gain = (chaos > 0.0) ? max(1.0 + chaos * 2.0 * fbm(np + 51.3), 0.0) : 1.0;
  if (mask > 0.0) {
    vec4 s = texelFetch(scalar_tx, cc, 0);
    gain *= mix(1.0, min(s.x + s.y + s.w, 1.0), mask);
  }
  if (gain <= 0.0) { return; }
  for (int a = 0; a < 3; a++) {
    vec3 r = vec3(c) + 0.5 - 0.5 * vec3(axis_i(a)) - center;
    vec3 f = vec3(0.0);
    float d = length(r);
    if (type == 0) {
      vec3 q = r - axis * dot(r, axis);
      d = length(q);
      q /= max(d, 1.0);
      f = axis * push + cross(axis, q) * twist + q * repel;
    }
    else if (type == 1) { f = r / max(d, 1.0) * repel; }
    else if (type == 2) {
      float z = dot(r, axis);
      vec3 q = r - axis * z;
      vec3 e = q / max(length(q), 1e-3);
      vec3 o = r - e * ring;
      d = length(o);
      o /= max(d, 1.0);
      vec3 tangent = cross(axis, e);
      f = cross(tangent, o) * push + tangent * twist + o * repel;
    }
    else if (type == 3) { f = noise * push; }
    else if (type == 7) {
      vec3 q = r - axis * dot(r, axis);
      q /= max(length(q), 1.0);
      f = axis * push + cross(axis, q) * twist + q * repel;
    }
    else if (type == 6) { f = -r * h * push; }
    float w = gain;
    if (power_law != 0) {
      if (radius > 0.0 && d > radius) { w = 0.0; }
      w *= pow(1.0 + max(d - min_distance, 0.0) * h, -falloff);
    }
    else if (radius > 0.0) { w *= pow(clamp(1.0 - d / radius, 0.0, 1.0), falloff); }
    if (type == 4) { v[a] *= exp(-max(push, 0.0) * w * dt); }
    else if (type == 5) { v[a] = mix(v[a], axis[a] * push, 1.0 - exp(-4.0 * dt * w)); }
    else {
      /* The flow approaches the speed limit instead of accelerating forever. Faster flow is left alone. */
      float top = speed_limit * sqrt(w);
      float dir = sign(f[a]);
      if (type == 3 || speed_limit <= 0.0) { v[a] += f[a] * w * dt; }
      else if (v[a] * dir < top) {
        v[a] = dir * top + (v[a] - dir * top) * exp(-abs(f[a]) / speed_limit * sqrt(w) * dt);
      }
    }
  }
  imageStore(vel_img, c, v);
}
