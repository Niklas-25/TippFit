/* Conventions
 * - Positions are in voxel units. The centre of cell i sits at i + 0.5.
 * - Velocity [m/s] lives on a staggered (MAC) grid of size n + 1: component a of texel c is the
 *   value on the face between cells c - e_a and c. vel.w is a per-cell divergence source [1/s].
 * - Scalars: x = smoke, y = temperature, z = fuel, w = flame. */

ivec3 axis_i(int a) { return ivec3(a == 0, a == 1, a == 2); }

float hash13(vec3 p)
{
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

float vnoise(vec3 x)
{
  vec3 i = floor(x);
  vec3 f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  float a = mix(mix(hash13(i), hash13(i + vec3(1, 0, 0)), f.x),
                mix(hash13(i + vec3(0, 1, 0)), hash13(i + vec3(1, 1, 0)), f.x), f.y);
  float b = mix(mix(hash13(i + vec3(0, 0, 1)), hash13(i + vec3(1, 0, 1)), f.x),
                mix(hash13(i + vec3(0, 1, 1)), hash13(i + vec3(1, 1, 1)), f.x), f.y);
  return mix(a, b, f.z) * 2.0 - 1.0;
}

float fbm(vec3 p)
{
  return (vnoise(p) + 0.5 * vnoise(p * 2.03 + 17.1) + 0.25 * vnoise(p * 4.01 + 5.7)) / 1.75;
}

vec3 vec_noise(vec3 p)
{
  return vec3(fbm(p), fbm(p + vec3(37.2, 11.5, 71.9)), fbm(p + vec3(91.7, 53.1, 23.3)));
}
