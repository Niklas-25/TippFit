/* True when air at q came in through an open side. The air outside is at rest. If it took over the velocity of the
 * side instead, nothing would slow down a wind across the whole domain. */
bool from_outside(vec3 q)
{
  return any(lessThan(q + vec3(closed_lo) * 1e6, vec3(0.0))) ||
         any(greaterThan(q - vec3(closed_hi) * 1e6, vec3(dims)));
}
