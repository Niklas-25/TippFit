/* Fuel [1/s] that burns, relative to the burn rate. Pure fuel lacks air: it burns best where the two mix. */
float burning(float temp, float fuel, float ignition, float needs_air)
{
  float hot = smoothstep(0.8 * ignition, 1.2 * ignition, temp);
  float rich = 2.0 * needs_air * fuel;
  return hot * fuel / (1.0 + rich * rich);
}
