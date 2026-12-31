/**
 * The room that the metal objects are photographed in: a bright softbox up on the left, a strip light on the right
 * and a dark flag in front. `dark` is 0 or 1. What is polished mirrors it, and that is what makes it look like metal.
 */
export const studio = `
float softbox(vec3 d, vec3 to, vec3 side, vec2 half_, float blur) {
  vec3 up = cross(side, to);
  float z = dot(d, to); if (z <= 0.0) return 0.0;
  vec2 p = abs(vec2(dot(d, side), dot(d, up)) / z) - half_;
  return smoothstep(blur, -blur, max(p.x, p.y));
}
vec3 studio(vec3 d, float blur) {
  vec3 base = mix(vec3(0.62, 0.63, 0.65), vec3(0.055, 0.058, 0.066), dark);
  vec3 sky = mix(vec3(0.93), vec3(0.17, 0.18, 0.2), dark);
  vec3 c = mix(base, sky, smoothstep(-0.2, 0.9, d.y));
  c *= mix(1.0, 0.5, smoothstep(0.35, -0.5, d.z) * 0.8);
  c += vec3(1.0, 0.985, 0.96) * 2.3 * softbox(d, normalize(vec3(-0.55, 0.8, -0.35)), normalize(vec3(0.8, 0.55, 0.0)), vec2(0.5, 0.34), 0.03 + blur);
  c += vec3(0.9, 0.95, 1.0) * 1.2 * softbox(d, normalize(vec3(0.95, 0.35, 0.2)), vec3(0.0, 1.0, 0.0), vec2(0.8, 0.09), 0.02 + blur);
  c -= 0.42 * softbox(d, normalize(vec3(0.2, 0.32, 1.0)), vec3(1.0, 0.0, 0.0), vec2(0.95, 0.24), 0.34 + blur);
  return max(c, 0.0);
}
`

/** Highlights roll off softly, as on film. */
export const film = `
vec3 film(vec3 c) { return mix(c, 1.0 - exp(-c * 1.5), smoothstep(0.6, 1.3, max(c.r, max(c.g, c.b)))); }
`

/** The table under the objects, in light and dark. */
export const table = "bg-[linear-gradient(oklch(0.965_0.002_100),oklch(0.91_0.003_100))] dark:bg-[linear-gradient(oklch(0.2_0.004_260),oklch(0.14_0.004_260))]"
