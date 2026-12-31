"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { keep, shade } from "@/registry/empty/hooks/shader"
import { film, studio, table } from "@/registry/empty/hooks/studio"
import { clamp, fit, smooth, tau, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, Engraved, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const fragment = `
precision highp float;
varying vec2 vUv;
uniform vec2 size; uniform vec2 turn; uniform vec3 balls[5]; uniform float loose; uniform float dark;
const float R = 0.34; const float TOP = 2.05; const float RAIL = 0.52; const float BASE = 0.09;
${studio}${film}
float frame(vec3 p) {
  // Two bent rods, one in front and one behind.
  vec2 q = abs(p.xy - vec2(0.0, TOP * 0.5 - 0.4)) - vec2(1.84, TOP * 0.5 + 0.4) + 0.3;
  float outline = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3;
  return length(vec2(outline, abs(p.z) - RAIL)) - 0.045;
}
float foot(vec3 p) {
  vec3 q = abs(p - vec3(0.0, -BASE, 0.0)) - vec3(2.12, BASE, 0.84) + 0.05;
  return length(max(q, 0.0)) + min(max(q.x, max(q.y, q.z)), 0.0) - 0.05;
}
float scene(vec3 p) { return min(p.y > 0.0 ? frame(p) : 9.0, foot(p)); }
float covered(vec3 p, vec3 to, float soft) {
  float s = 0.0;
  for (int i = 0; i < 5; i++) {
    vec3 o = balls[i] - p; float along = dot(o, to);
    if (along > 0.0) s = max(s, smoothstep(R + soft * along, R - soft * along, length(o - to * along)));
  }
  return s;
}
// Which ball a ray meets first. x is how far, y which one.
vec2 meet(vec3 o, vec3 d) {
  vec2 best = vec2(1e3, -1.0);
  for (int i = 0; i < 5; i++) {
    vec3 c = o - balls[i]; float b = dot(c, d); float q = b * b - dot(c, c) + R * R;
    if (q > 0.0) { float t = -b - sqrt(q); if (t > 0.002 && t < best.x) best = vec2(t, float(i)); }
  }
  return best;
}
vec3 centre(float i) { vec3 c = balls[0]; for (int k = 1; k < 5; k++) if (float(k) == i) c = balls[k]; return c; }
// The foot is black lacquer, so it is mostly what it mirrors.
vec3 lacquer(vec3 p, vec3 n, vec3 r, float deep) {
  vec3 key = normalize(vec3(-0.55, 0.8, -0.35));
  float shadow = covered(p, key, 0.22);
  vec3 c = mix(vec3(0.03, 0.031, 0.036), vec3(0.02, 0.021, 0.025), dark);
  vec3 seen = studio(r, 0.12);
  if (deep > 0.5) {
    vec2 m = meet(p, r);
    if (m.y >= 0.0) { vec3 at = p + r * m.x; vec3 mn = normalize(at - centre(m.y)); seen = studio(reflect(r, mn), 0.1) * 0.8; }
  }
  float fres = mix(0.3, 0.42, dark) + 0.5 * pow(1.0 - max(0.0, dot(n, r)), 4.0);
  if (n.y > 0.5) c += dark * vec3(0.05, 0.053, 0.06);
  return c * (1.0 - shadow * 0.5) + seen * fres * (1.0 - shadow * 0.35);
}
vec3 chrome(vec3 p, vec3 n, vec3 v, float blur) {
  vec3 r = reflect(v, n);
  vec3 c = studio(r, blur);
  vec2 m = meet(p, r);
  if (m.y >= 0.0) {
    vec3 at = p + r * m.x; vec3 mn = normalize(at - centre(m.y)); vec3 rr = reflect(r, mn);
    c = studio(rr, 0.02) * 0.86;
    if (rr.y < 0.0) c *= 0.6;
  } else if (r.y < 0.0) {
    vec3 f = p + r * (-p.y / r.y);
    if (abs(f.x) < 2.12 && abs(f.z) < 0.84) c = lacquer(f, vec3(0.0, 1.0, 0.0), reflect(r, vec3(0.0, 1.0, 0.0)), 0.0);
    else c *= mix(1.0, 0.75, dark);
  }
  // In the dark a wide, dim light behind keeps the outlines.
  c += dark * vec3(0.27, 0.28, 0.305) * (smoothstep(-0.1, 0.9, r.y) + 1.1 * pow(1.0 - max(0.0, dot(n, -v)), 2.5));
  return c * (0.84 + 0.16 * pow(1.0 - max(0.0, dot(n, -v)), 5.0));
}
// How far a ray passes from a thread. x is the miss, y how far along the ray.
vec2 thread(vec3 o, vec3 d, vec3 a, vec3 b) {
  vec3 u = b - a; vec3 w = a - o; float uu = dot(u, u); float ud = dot(u, d);
  float s = clamp((dot(w, d) * ud - dot(w, u)) / max(uu - ud * ud, 1e-5), 0.0, 1.0);
  vec3 q = a + u * s; float t = dot(q - o, d);
  return vec2(length(o + d * t - q), t);
}
void main() {
  float unit = min(size.x / 1.4, size.y * 1.04);
  vec2 uv = (vUv - 0.5) * size / unit;
  float a = -0.32 + turn.x * 0.3; float h = 0.25 + turn.y * 0.14;
  vec3 eye = vec3(0.0, 0.95, 0.0) + 7.6 * vec3(sin(a) * cos(h), sin(h), cos(a) * cos(h));
  vec3 look = normalize(vec3(0.0, 0.9, 0.0) - eye);
  vec3 right = normalize(cross(look, vec3(0.0, 1.0, 0.0))); vec3 up = cross(right, look);
  vec3 ray = normalize(look * 2.15 + right * uv.x + up * uv.y);
  float pixel = 1.0 / unit / 2.15;
  vec4 result = vec4(0.0);
  // The shadow on the table.
  if (ray.y < 0.0) {
    vec3 g = eye + ray * ((-2.0 * BASE - 0.01 - eye.y) / ray.y);
    vec2 q = abs(g.xz - vec2(0.1, 0.06)) - vec2(2.02, 0.74);
    float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0);
    result.a = (smoothstep(0.7, -0.15, d) * 0.3 + smoothstep(0.16, -0.05, d) * 0.35) * mix(0.75, 1.0, dark);
  }
  float t = 5.0; float near = 1e3; float hit = 0.0; float at = 5.0;
  for (int i = 0; i < 72; i++) {
    float d = scene(eye + ray * t);
    if (d < near * t * pixel) { near = d / (t * pixel); at = t; }
    if (d < 0.0006 * t) { hit = 1.0; break; }
    t += d * 0.95; if (t > 11.0) break;
  }
  vec2 m = meet(eye, ray);
  float edge = hit > 0.5 ? 1.0 : clamp(1.0 - near * 0.9, 0.0, 1.0);
  if (edge > 0.0) {
    vec3 p = eye + ray * (hit > 0.5 ? t : at); vec2 e = vec2(0.0012, 0.0);
    vec3 n = normalize(vec3(scene(p + e.xyy) - scene(p - e.xyy), scene(p + e.yxy) - scene(p - e.yxy), scene(p + e.yyx) - scene(p - e.yyx)));
    bool rod = p.y > 0.0 && frame(p) < foot(p);
    result = mix(result, vec4(rod ? chrome(p, n, ray, 0.22) : lacquer(p, n, reflect(ray, n), 1.0), 1.0), edge);
  }
  float depth = hit > 0.5 ? t : 1e3;
  // The balls, with soft edges.
  for (int i = 0; i < 5; i++) {
    vec3 o = eye - balls[i]; float b = dot(o, ray); float q = dot(o, o) - b * b; float miss = sqrt(max(q, 0.0)) - R;
    float cover = clamp(0.5 - miss / (-b * pixel), 0.0, 1.0);
    float tb = -b - sqrt(max(R * R - q, 0.0));
    if (cover > 0.0 && tb < depth && (m.y < 0.0 || m.x > tb - 0.004)) {
      vec3 p = eye + ray * tb; vec3 n = normalize(p - balls[i]);
      vec3 c = chrome(p, n, ray, 0.0);
      c *= 1.0 - 0.35 * smoothstep(-0.2, -1.0, n.y);
      result = mix(result, vec4(c, 1.0), cover);
      if (cover > 0.5) depth = tb;
    }
  }
  // Two threads to each ball. Where the ball is gone they hang on their own.
  for (int i = 0; i < 5; i++) for (int k = 0; k < 2; k++) {
    float side = k == 0 ? -1.0 : 1.0; float x = (float(i) - 2.0) * 2.0 * R;
    vec3 from = vec3(x, TOP, side * RAIL); vec3 to = balls[i] + vec3(0.0, R * 0.98, side * 0.02);
    if (i == 2) to = mix(to, vec3(x + 0.05 * side, TOP - 1.02 + 0.16 * side, side * RAIL * 0.97), loose);
    vec2 d = thread(eye, ray, from, to);
    float cover = clamp(0.5 + (0.0085 - d.x) / (d.y * pixel), 0.0, 1.0) * min(1.0, 0.45 + 0.0075 / (d.y * pixel));
    if (d.y < depth + 0.02) result = mix(result, vec4(mix(vec3(0.3, 0.31, 0.33), vec3(0.66, 0.68, 0.72), dark), 1.0), cover * 0.9);
  }
  vec3 col = film(result.rgb);
  gl_FragColor = vec4(col * result.a, result.a);
}
`
const [R, TOP, LONG] = [0.34, 2.05, 1.31]
const HIGH = 0.48
const RATE = tau / 1.9

function Picture({ online }: { online: boolean }) {
  const box = React.useRef<HTMLDivElement>(null)
  const [missing, setMissing] = React.useState(false)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  // `phase` runs through one swing to the left and one to the right. `held` is the time since somebody pulled the ball up.
  const s = React.useRef({ phase: 0, size: HIGH, taps: 0, held: 0, from: 0, drop: online ? 1 : 0, whole: online, tx: 0, ty: 0 }).current
  React.useEffect(() => keep(box.current!), [])

  usePicture(box, (dt, finger, calm) => {
    const el = canvas.current
    const c = el?.getContext("2d")
    if (!el || !c) return
    fit(el, Math.min(2, Math.sqrt(460000 / (el.clientWidth * el.clientHeight || 1))))
    let swing = 0
    if (calm) {
      swing = online ? 0 : -HIGH
      Object.assign(s, { drop: online ? 1 : 0, whole: online, tx: 0, ty: 0 })
    } else {
      // When it has come to rest, a change of `online` sets it going too.
      const asleep = !s.held && s.size < 0.05 && online !== s.whole
      if (s.taps !== finger.tapped || asleep) Object.assign(s, { taps: finger.tapped, held: 0.001, from: Math.min(0, -s.size * Math.sin(s.phase)) })
      if (s.held) {
        // A press lifts the first ball and lets it go.
        s.held += dt
        swing = s.from + (-HIGH - s.from) * smooth(0, 0.42, s.held)
        if (s.held > 0.55) Object.assign(s, { held: 0, phase: tau / 4, size: HIGH })
      } else {
        s.phase = (s.phase + RATE * dt) % tau
        s.size *= Math.exp(-dt / 11)
        swing = -s.size * Math.sin(s.phase)
      }
      // The missing ball comes and goes while the first one is up on the left, so nothing is in its way.
      const free = s.held > 0 || s.phase < tau / 2
      if (online !== s.whole && (free || (s.drop > 0 && s.drop < 1))) {
        s.drop = clamp(s.drop + (online ? 1.5 : -1.5) * dt)
        if (s.drop === (online ? 1 : 0)) s.whole = online
      }
      const ease = 1 - Math.exp(-dt * 5)
      s.tx += ((finger.over ? finger.x * 2 - 1 : 0) - s.tx) * ease
      s.ty += ((finger.over ? finger.y * 2 - 1 : 0) - s.ty) * ease
    }
    // The first ball swings on the left. On the right it is the second one, into the gap, or the last one when all are there.
    const moves = swing < 0 ? 0 : s.whole ? 4 : 1
    const balls = [0, 1, 2, 3, 4].flatMap((i) => {
      const a = i === moves ? swing : 0
      return [(i - 2) * 2 * R + Math.sin(a) * LONG, TOP - Math.cos(a) * LONG + (i === 2 ? (1 - s.drop * s.drop * (3 - 2 * s.drop)) * 3.4 : 0), 0]
    })
    const dark = document.documentElement.classList.contains("dark") ? 1 : 0
    const shot = shade(fragment, el.width, el.height, { size: [el.width, el.height], turn: [clamp(s.tx, -1, 1), clamp(s.ty, -1, 1)], balls, loose: 1 - smooth(0.55, 1, s.drop), dark })
    if (!shot) return setMissing(true)
    c.clearRect(0, 0, el.width, el.height)
    c.drawImage(...shot, 0, 0, el.width, el.height)
    // The swing dies away in the end, and then nothing is drawn.
    return !s.held && s.size < 0.006 && online === s.whole && !finger.over && Math.abs(s.tx) + Math.abs(s.ty) < 0.004
  }, online)
  return (
    <div ref={box} className={cn("size-full touch-pan-y", table)}>
      <canvas ref={canvas} aria-hidden="true" hidden={missing} className="size-full" />
      {missing && <Engraved>{online ? "Connected" : "No connection"}</Engraved>}
    </div>
  )
}

export interface CradleProps extends EmptyStateProps {
  /** Puts the missing ball back, and the swing gets through to the other side. */
  online?: boolean
}

/** Offline: a Newton's cradle with its middle ball gone. Each swing reaches into the gap and gets nowhere. A press pulls the first ball up again. */
export function Cradle({ online = false, ...props }: CradleProps) {
  return <EmptyState alt={online ? "A Newton’s cradle with all its balls" : "A Newton’s cradle with its middle ball missing"} picture={<Picture online={online} />} {...props} />
}
