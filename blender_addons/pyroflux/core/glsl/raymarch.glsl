/* Front to back raymarching into a 2D image. Colour is premultiplied scene linear. */
void main()
{
  ivec2 px = ivec2(gl_GlobalInvocationID.xy);
  if (any(greaterThanEqual(px, size))) { return; }
  vec2 ndc = (vec2(px) + 0.5) / vec2(size) * 2.0 - 1.0;
  vec4 a = ndc_to_voxel * vec4(ndc, -1.0, 1.0);
  vec4 b = ndc_to_voxel * vec4(ndc, 1.0, 1.0);
  vec3 ro = a.xyz / a.w;
  vec3 rd = normalize(b.xyz / b.w - ro);
  rd = mix(rd, vec3(1e-6), lessThan(abs(rd), vec3(1e-6)));
  vec3 inv = 1.0 / rd;
  vec3 t0 = -ro * inv;
  vec3 t1 = (vec3(dims) - ro) * inv;
  vec3 tmin = min(t0, t1);
  vec3 tmax = max(t0, t1);
  float tn = max(max(tmin.x, max(tmin.y, tmin.z)), 0.0);
  float tf = min(tmax.x, min(tmax.y, tmax.z));
  vec3 col = vec3(0.0);
  float trans = 1.0;
  float zsum = 0.0;
  float wsum = 0.0;
  float ign = fract(52.9829189 * fract(dot(vec2(px), vec2(0.06711056, 0.00583715))));
  float t = tn + ign * step_size;
  for (int i = 0; i < 2048 && t < tf && trans > 0.004; i++) {
    vec3 p = ro + rd * t;
    ivec3 tile = clamp(ivec3(p) / 8, ivec3(0), dims / 8 - 1);
    if (texelFetch(tile_tx, tile, 0).x == 0.0) {
      vec3 e = (vec3(tile) * 8.0 + vec3(greaterThan(rd, vec3(0.0))) * 8.0 - ro) * inv;
      float leave = min(e.x, min(e.y, e.z)) - t;
      t += (floor(max(leave, 0.0) / step_size) + 1.0) * step_size;
      continue;
    }
    vec3 uv = p / vec3(dims);
    vec4 s = textureLod(scalar_tx, uv, 0.0);
    float smoke = s.x * density * h;
    float sigma = smoke + s.w * flame_opacity * h;  /* soot in the flame only absorbs */
    vec3 em = flame_color(s) * h;
    if (sigma + s.w + s.z > 1e-4) {
      float ab = 1.0 - exp(-sigma * step_size);
      vec4 li = (unlit != 0) ? vec4(0.8) : textureLod(light_tx, uv, 0.0);
      vec3 c = smoke_color * (li.rgb + ambient * li.w) * ab * smoke / max(sigma, 1e-9) + em * step_size;
      col += trans * c;
      float w = trans * max(ab, min(dot(em, vec3(0.3)) * step_size, 1.0));
      zsum += w * t;
      wsum += w;
      trans *= 1.0 - ab;
    }
    t += step_size;
  }
  vec4 clip = voxel_to_ndc * vec4(ro + rd * (wsum > 0.0 ? zsum / wsum : tf), 1.0);
  imageStore(color_img, px, vec4(col, 1.0 - trans));
  imageStore(depth_img, px, vec4(wsum > 0.0 ? clamp(clip.z / clip.w * 0.5 + 0.5, 0.0, 1.0) : 1.0, 0.0, 0.0, 1.0));
}
