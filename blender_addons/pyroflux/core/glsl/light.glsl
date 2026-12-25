/* Half resolution light volume: rgb = scene lights + glow of the fire, w = sky visibility. */
vec4 field(vec3 p) { return textureLod(scalar_tx, p / vec3(dims), 0.0); }
bool outside(vec3 p) { return any(lessThan(p, vec3(0.0))) || any(greaterThan(p, vec3(dims))); }

void main()
{
  ivec3 g = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(g, dims / 2))) { return; }
  if (texelFetch(tile_tx, g / 4, 0).x == 0.0) {
    imageStore(out_img, g, vec4(0.0, 0.0, 0.0, 1.0));
    return;
  }
  vec3 p = vec3(g) * 2.0 + 1.0;
  float ext = density * h;
  vec3 sum = vec3(0.0);
  for (int l = 0; l < light_count; l++) {
    vec4 lp = light_pos[l];
    vec3 d = lp.xyz;
    float reach = 1e6;
    float atten = 1.0;
    if (lp.w > 0.5) {
      d = lp.xyz - p;
      reach = length(d);
      d /= max(reach, 1e-3);
      float m = max(reach * h, 0.1);
      atten = 1.0 / (m * m);
    }
    float tau = 0.0;
    float st = 2.0;
    float t = 1.5;
    for (int i = 0; i < shadow_steps; i++) {
      vec3 q = p + d * t;
      if (t > reach || outside(q)) { break; }
      vec4 f = field(q);
      tau += (f.x + f.w * flame_opacity / max(density, 1e-3)) * st;
      t += st;
      st *= 1.12;
    }
    /* Two octaves approximate multiple scattering in dense smoke. */
    tau *= ext * shadow;
    sum += light_col[l].rgb * atten * (0.75 * exp(-tau) + 0.25 * exp(-0.25 * tau));
  }
  float sky = 0.0;
  vec3 glow = vec3(0.0);
  for (int i = 0; i < 14; i++) {
    /* 6 faces and 8 corners of a cube */
    vec3 d = (i < 6) ? vec3(axis_i(i / 2)) * float((i & 1) * 2 - 1) :
                       normalize(vec3(i & 1, (i >> 1) & 1, ((i - 6) >> 2) & 1) * 2.0 - 1.0);
    float tau = 0.0;
    float t = 2.0;
    float st = 2.5;
    for (int s = 0; s < 6; s++) {
      vec3 q = p + d * t;
      if (outside(q)) { break; }
      vec4 f = field(q);
      tau += (f.x * ext + f.w * flame_opacity * h) * st;
      glow += flame_color(f) * exp(-tau) * st * h / (1.0 + t * h * 4.0);
      t += st;
      st *= 1.5;
    }
    sky += exp(-tau);
  }
  sum += glow * fire_light / 14.0;
  imageStore(out_img, g, vec4(sum, sky / 14.0));
}
