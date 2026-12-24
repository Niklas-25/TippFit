/* Buoyancy, vorticity confinement, turbulence, damping and the velocity limit. */
vec3 confinement(ivec3 c)
{
  ivec3 hi = dims - 1;
  c = clamp(c, ivec3(0), hi);
  vec3 g = vec3(
      texelFetch(curl_tx, min(c + ivec3(1, 0, 0), hi), 0).w - texelFetch(curl_tx, max(c - ivec3(1, 0, 0), ivec3(0)), 0).w,
      texelFetch(curl_tx, min(c + ivec3(0, 1, 0), hi), 0).w - texelFetch(curl_tx, max(c - ivec3(0, 1, 0), ivec3(0)), 0).w,
      texelFetch(curl_tx, min(c + ivec3(0, 0, 1), hi), 0).w - texelFetch(curl_tx, max(c - ivec3(0, 0, 1), ivec3(0)), 0).w);
  return cross(g / (length(g) + 1e-4), texelFetch(curl_tx, c, 0).xyz);
}

void main()
{
  ivec3 c = ivec3(gl_GlobalInvocationID);
  if (any(greaterThan(c, dims))) { return; }
  ivec3 hi = dims - 1;
  vec4 v = imageLoad(vel_img, c);
  ivec3 cc = min(c, hi);
  vec4 s0 = texelFetch(scalar_tx, cc, 0);
  vec3 conf = (vorticity > 0.0) ? confinement(c) : vec3(0.0);
  vec3 turb = vec3(0.0);
  if (turbulence > 0.0 && s0.x + s0.y + s0.w > 0.0) {
    turb = turbulence * vec_noise(vec3(c) * turb_freq + vec3(0.0, 0.0, -time * turb_speed));
  }
  for (int a = 0; a < 3; a++) {
    ivec3 e = axis_i(a);
    vec4 s = 0.5 * (s0 + texelFetch(scalar_tx, max(cc - e, ivec3(0)), 0));
    float f = up[a] * (s.y * buoyancy - s.x * weight);
    /* Shredding: hot flames slow down, cool flames speed up, so tongues detach. */
    if (shredding != 0.0 && s.w > 0.0) {
      f += up[a] * shredding * min(s.w, 1.0) * clamp((shred_temp - s.y) * 2.0, -1.0, 1.0);
    }
    f += turb[a] * min(s.x + s.y + s.w, 1.0);
    if (vorticity > 0.0) { f += vorticity * 0.5 * (conf[a] + confinement(c - e)[a]); }
    v[a] += f * dt;
  }
  v.xyz *= exp(-damping * dt);
  float l = length(v.xyz);
  if (l > max_speed) { v.xyz *= max_speed / l; }
  imageStore(vel_img, c, v);
}
