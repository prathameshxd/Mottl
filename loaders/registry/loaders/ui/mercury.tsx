"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { keep, rgb, shade } from "@/registry/loaders/hooks/shader"
import { clamp, mix, smooth, spring, tau, useLoader, type LoaderProps, type Scene } from "@/registry/loaders/hooks/use-loader"

/** How much of the scene fits across the canvas. */
const ACROSS = 3.3
const DROPS = 5

const fragment = /* glsl */ `
precision highp float;
uniform vec4 drops[${DROPS}];
uniform float core, tick, time;
uniform vec3 floor_;
varying vec2 vUv;

float melt(float a, float b, float k) {
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k / 6.0;
}
float stroke(vec3 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  return length(vec3(p.xy - a - ab * clamp(dot(p.xy - a, ab) / dot(ab, ab), 0.0, 1.0), p.z));
}
// How far a point is from the metal.
float metal(vec3 p) {
  float d = length(p) - core;
  for (int i = 0; i < ${DROPS}; i++) d = melt(d, length(p - drops[i].xyz) - drops[i].w, 0.62);
  if (tick > 0.0) d = mix(d, melt(stroke(p, vec2(-0.72, 0.02), vec2(-0.2, -0.5)), stroke(p, vec2(-0.2, -0.5), vec2(0.78, 0.6)), 0.16) - 0.2, tick);
  return d;
}
vec3 slope(vec3 p) {
  vec2 e = vec2(0.002, -0.002);
  return normalize(e.xyy * metal(p + e.xyy) + e.yyx * metal(p + e.yyx) + e.yxy * metal(p + e.yxy) + e.xxx * metal(p + e.xxx));
}
// A bright studio with a dark horizon, which is what makes metal look like metal.
vec3 room(vec3 d) {
  float y = d.y + 0.08 * sin(d.x * 3.0 + time * 0.4) + 0.04 * sin(d.x * 8.0);
  vec3 sky = mix(vec3(0.97, 0.98, 1.0), vec3(0.5, 0.55, 0.65), smoothstep(0.05, 0.9, y));
  vec3 ground = mix(vec3(0.02, 0.02, 0.03), floor_ * 0.8, smoothstep(-0.05, -0.75, y));
  return mix(ground, sky, smoothstep(-0.05, 0.06, y)) + smoothstep(0.1, 0.02, abs(d.x + 0.45)) * smoothstep(0.1, 0.5, y) * 0.8;
}
void main() {
  vec3 p = vec3((vUv - 0.5) * ${ACROSS.toFixed(1)}, 2.2);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = metal(p);
    if (d < 0.002) { hit = true; break; }
    p.z -= d * 0.92;
    if (p.z < -2.2) break;
  }
  gl_FragColor = vec4(0.0);
  if (!hit) return;
  vec3 n = slope(p);
  float face = max(0.0, n.z);
  vec3 c = mix(room(reflect(vec3(0.0, 0.0, -1.0), n)), vec3(0.95, 0.97, 1.0), pow(1.0 - face, 5.0) * 0.6);
  // The outermost pixel fades, or the outline looks like stairs.
  gl_FragColor = vec4(min(c, 1.0), 1.0) * clamp(face * face * 26.0, 0.0, 1.0);
}`

const scene = (color: string): Scene => ({ c, w, h, t, p, known, end, out }) => {
  const size = Math.min(w, h)
  const s = t * 1.25 + 1.4
  // Each part of the wait, one more drop falls into the big one.
  const home = Array.from({ length: DROPS }, (_, i) => (known || end ? smooth(i / DROPS, (i + 1) / DROPS, p) : 0))
  const shake = end ? 0.09 * Math.exp(-end * 5) * Math.sin(end * 26) : 0
  const tick = spring(clamp((end - 0.45) / 0.9))
  const gone = 1 - smooth(0, 1, out)
  const core = (mix(0.44, 0.7, home.reduce((a, b) => a + b, 0) / DROPS) + 0.05 * Math.sin(s * 2.2) * (1 - tick) + shake) * gone
  const drops = home.flatMap((at, i) => {
    const f = (i * tau) / DROPS
    const far = (0.62 + 0.36 * Math.sin(s * 1.5 + f * 2)) * 1.12 * (1 - at)
    return [Math.cos(s * 1.15 + f) * far, Math.sin(s * 1.15 + f) * 0.86 * far, Math.sin(s * 0.9 + f * 1.7) * 0.5 * far, (0.2 + 0.05 * Math.sin(f * 3)) * gone]
  })
  const pixels = Math.min(720, Math.max(8, Math.round(size * c.getTransform().a)))
  const shot = shade(fragment, pixels, pixels, { drops, core, tick, time: s, floor_: rgb(color) })
  c.translate(w / 2, h / 2)
  if (shot) return c.drawImage(...shot, -size / 2, -size / 2, size, size)
  // Without WebGL the drops are flat.
  const k = size / ACROSS
  const steel = c.createLinearGradient(0, -k, 0, k)
  steel.addColorStop(0, "#8b93a5")
  steel.addColorStop(0.46, "#f4f6fa")
  steel.addColorStop(0.52, "#1c1d24")
  steel.addColorStop(1, color)
  c.fillStyle = steel
  for (const [x, y, r] of [[0, 0, core], ...home.map((_, i) => [drops[i * 4], drops[i * 4 + 1], drops[i * 4 + 3]])]) {
    c.beginPath()
    c.arc(x * k, -y * k, Math.max(0, r) * k, 0, tau)
    c.fill()
  }
}

/** Drops of liquid metal that run together and tear apart. At the end they are one, and it pours itself into a tick. */
export function Mercury({ progress, done, label, onFinished, color = "#8f7bff", className, ...props }: LoaderProps & { /** The floor that the metal mirrors. */ color?: string }) {
  const make = React.useCallback(() => scene(color), [color])
  const { box, canvas } = useLoader(make, { progress, done, label, onFinished }, { ending: 1.7, still: { t: 2, p: 0.5 } })
  React.useEffect(() => keep(canvas.ref.current!), [canvas.ref])
  return (
    <div data-slot="mercury" {...box} className={cn("relative size-64", className)} {...props}>
      <canvas {...canvas} />
    </div>
  )
}
