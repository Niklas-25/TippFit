/* One force object: 0 line, 1 point, 2 toroidal, 3 noise, 4 drag, 5 wind.
 * push / twist / repel follow the axis, around it and away from it. */
void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID) + origin;
  if (any(greaterThan(c, dims))) { return; }
  vec4 v = imageLoad(vel_img, c);
  vec3 noise = vec3(0.0);
  if (type == 3) {
    noise = vec_noise(vec3(c) * noise_freq + vec3(seed * 13.7, seed * 7.1, seed * 3.3 - time * noise_speed));
  }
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
    float w = 1.0;
    if (radius > 0.0) { w = pow(clamp(1.0 - d / radius, 0.0, 1.0), falloff); }
    if (type == 4) { v[a] *= exp(-max(push, 0.0) * w * dt); }
    else if (type == 5) { v[a] = mix(v[a], axis[a] * push, (1.0 - exp(-4.0 * dt)) * w); }
    else { v[a] += f[a] * w * dt; }
  }
  imageStore(vel_img, c, v);
}
