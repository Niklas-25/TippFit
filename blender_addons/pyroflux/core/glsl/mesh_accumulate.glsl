/* Adds a batch of triangles: x = squared distance, y = winding number, z = nearest triangle.
 * Triangles take four texels: three corners [m] and the velocity [m/s]. */
vec3 corner(int t, int k) { return texelFetch(tri_tx, ivec2((t % 256) * 4 + k, t / 256), 0).xyz; }

float dist2(vec3 p, vec3 a, vec3 b, vec3 c)
{
  vec3 ba = b - a, pa = p - a, cb = c - b, pb = p - b, ac = a - c, pc = p - c;
  vec3 n = cross(ba, ac);
  if (sign(dot(cross(ba, n), pa)) + sign(dot(cross(cb, n), pb)) + sign(dot(cross(ac, n), pc)) < 2.0) {
    vec3 x = ba * clamp(dot(ba, pa) / max(dot(ba, ba), 1e-20), 0.0, 1.0) - pa;
    vec3 y = cb * clamp(dot(cb, pb) / max(dot(cb, cb), 1e-20), 0.0, 1.0) - pb;
    vec3 z = ac * clamp(dot(ac, pc) / max(dot(ac, ac), 1e-20), 0.0, 1.0) - pc;
    return min(dot(x, x), min(dot(y, y), dot(z, z)));
  }
  float d = dot(n, pa);
  return d * d / max(dot(n, n), 1e-30);
}

void main()
{
  ivec3 g = ivec3(gl_GlobalInvocationID);
  if (any(greaterThanEqual(g, dims))) { return; }
  vec3 p = lo + (vec3(g) + 0.5) * cell;
  vec4 acc = (first == 0) ? vec4(1e20, 0.0, 0.0, 0.0) : imageLoad(acc_img, g);
  for (int t = first; t < first + count; t++) {
    vec3 a = corner(t, 0);
    vec3 b = corner(t, 1);
    vec3 c = corner(t, 2);
    float d = dist2(p, a, b, c);
    if (d < acc.x) { acc.x = d; acc.z = float(t); }
    a -= p;
    b -= p;
    c -= p;
    float la = length(a), lb = length(b), lc = length(c);
    float num = dot(a, cross(b, c));
    float den = la * lb * lc + dot(a, b) * lc + dot(b, c) * la + dot(c, a) * lb;
    if (abs(num) > 1e-20) { acc.y += atan(num, den) / 6.28318530718; }
  }
  imageStore(acc_img, g, acc);
}
