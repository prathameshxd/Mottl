"use client"

import * as React from "react"

import { cn } from "@/lib/utils"
import { forget, keep, shade, type Layer } from "@/registry/empty/hooks/shader"
import { film, studio, table } from "@/registry/empty/hooks/studio"
import { clamp, fit, usePicture } from "@/registry/empty/hooks/use-picture"
import { EmptyState, Engraved, type EmptyStateProps } from "@/registry/empty/ui/empty-state"

const fragment = `
precision highp float;
varying vec2 vUv;
uniform vec2 size; uniform vec3 ball; uniform vec2 tilt; uniform float dark; uniform sampler2D text; uniform float far;
const float S = 1.9; const float D = 0.40; const float R = 1.56; const float B = 0.27; const float DEEP = 0.5;
const vec3 C = vec3(0.0, S - D, 0.0);
float smax(float a, float b, float k) { float h = clamp(0.5 - 0.5 * (b - a) / k, 0.0, 1.0); return mix(b, a, h) + k * h * (1.0 - h); }
float dish(vec3 p) {
  vec2 q = vec2(length(p.xz) - R + 0.05, abs(p.y + DEEP * 0.5) - DEEP * 0.5 + 0.05);
  float body = min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - 0.05;
  // It stands on a smaller foot, so there is a line of shadow under it.
  return smax(body, S - length(p - C), 0.045);
}
${studio}${film}float hidden(vec3 p, vec3 to, float soft) {
  // How much of a light the ball covers.
  vec3 o = ball - p; float along = dot(o, to); if (along < 0.0) return 0.0;
  float miss = length(o - to * along);
  return smoothstep(B + soft * along, B - soft * along, miss);
}
vec3 metal(vec3 p, vec3 n, vec3 v) {
  float r = length(p.xz);
  // Turned on a lathe: fine rings, so the light gathers in two fans.
  vec3 around = normalize(vec3(-p.z, 0.0, p.x) + 1e-4);
  float rings = sin(r * 420.0) * 0.5 + sin(r * 173.0) * 0.5;
  float fine = clamp(far, 0.0, 1.0);
  vec3 key = normalize(vec3(-0.55, 0.8, -0.35)); vec3 low = normalize(vec3(0.95, 0.42, 0.2));
  vec3 h1 = normalize(key + v); vec3 h2 = normalize(low + v);
  float a1 = dot(around, h1); float a2 = dot(around, h2);
  float g1 = pow(max(0.0, 1.0 - a1 * a1), 70.0) * smoothstep(0.0, 0.5, dot(n, h1));
  float g2 = pow(max(0.0, 1.0 - a2 * a2), 110.0) * smoothstep(0.0, 0.5, dot(n, h2));
  float cover = hidden(p + n * 0.01, key, 0.32);
  vec3 color = mix(vec3(0.735, 0.74, 0.75), vec3(0.115, 0.12, 0.132), dark);
  float diffuse = 0.42 + 0.58 * max(0.0, dot(n, key)) * (1.0 - cover * 0.85);
  vec3 c = color * diffuse * mix(1.06, 1.25, dark);
  c += studio(reflect(-v, n), 0.5) * mix(0.14, 0.16, dark) * (1.0 - cover * 0.4);
  c += (g1 * mix(0.42, 0.42, dark) * (1.0 - cover) + g2 * mix(0.2, 0.2, dark)) * (1.0 + rings * 0.14 * fine);
  c *= 1.0 + rings * 0.018 * fine;
  // The ball darkens what is right under it.
  vec3 o = ball - p; float d2 = dot(o, o);
  c *= 1.0 - 0.8 * clamp(max(0.0, dot(n, o / sqrt(d2))) * B * B / d2, 0.0, 1.0);
  return c;
}
float engraved(vec3 p) {
  // The words run along the front of the rim.
  float r = length(p.xz); float a = atan(p.x, p.z);
  vec2 uv = vec2(a * 1.36 / 3.4 + 0.5, 0.5 - (r - 1.365) / 0.425);
  if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return 0.0;
  return texture2D(text, uv).a;
}
void main() {
  vec2 uv = (vUv - 0.5) * size / min(size.x / 1.42, size.y);
  vec3 eye = vec3(0.0, 4.9, 5.5); vec3 look = normalize(vec3(0.0, -0.2, 0.02) - eye);
  vec3 right = normalize(cross(look, vec3(0.0, 1.0, 0.0))); vec3 up = cross(right, look);
  vec3 ray = normalize(look * 2.42 + right * uv.x + up * uv.y);
  // The dish tips, so the world turns the other way.
  mat3 tx = mat3(1.0, 0.0, 0.0, 0.0, cos(tilt.y), -sin(tilt.y), 0.0, sin(tilt.y), cos(tilt.y));
  mat3 tz = mat3(cos(tilt.x), -sin(tilt.x), 0.0, sin(tilt.x), cos(tilt.x), 0.0, 0.0, 0.0, 1.0);
  mat3 T = tx * tz;
  vec3 eyeW = eye; vec3 rayW = ray;
  eye = T * eye; ray = T * ray;
  float pixel = 1.0 / min(size.x / 1.42, size.y) / 2.42;

  vec4 result = vec4(0.0);
  // The table, with the shadow of the dish.
  float tt = (-DEEP - 0.045 - eyeW.y) / rayW.y; vec3 g = eyeW + rayW * tt;
  float gd = length(g.xz - vec2(0.13, 0.1)) - R;
  float contact = smoothstep(0.13, -0.1, length(g.xz) - R) * 0.55;
  float cast_ = smoothstep(0.75, -0.2, gd) * smoothstep(0.75, -0.2, gd) * 0.34;
  result = vec4(vec3(0.0), clamp(contact + cast_, 0.0, 1.0) * mix(0.62, 0.95, dark));

  // March to the dish.
  float t = 4.6; float near = 1e3; float hit = 0.0;
  for (int i = 0; i < 64; i++) {
    float d = dish(eye + ray * t);
    near = min(near, d / (t * pixel));
    if (d < 0.0006 * t) { hit = 1.0; break; }
    t += d * 0.95; if (t > 11.0) break;
  }
  float edge = hit > 0.5 ? 1.0 : clamp(1.0 - near * 0.75, 0.0, 1.0);
  if (edge > 0.0) {
    vec3 p = eye + ray * min(t, 11.0);
    vec2 e = vec2(0.0012, 0.0);
    vec3 n = normalize(vec3(dish(p + e.xyy) - dish(p - e.xyy), dish(p + e.yxy) - dish(p - e.yxy), dish(p + e.yyx) - dish(p - e.yyx)));
    vec3 c;
    if (p.y > -0.03 && length(p.xz) > 1.1) {
      vec2 s = vec2(0.006, 0.0);
      float m = engraved(p);
      vec2 slope = vec2(engraved(p + s.xyy) - engraved(p - s.xyy), engraved(p + s.yyx) - engraved(p - s.yyx));
      n = normalize(n + vec3(slope.x, 0.0, slope.y) * 0.75);
      c = metal(p, n, -ray) * (1.0 - m * mix(0.72, 0.3, dark));
      c += mix(vec3(0.0), vec3(0.75, 0.77, 0.8), dark) * m * 0.62;
    } else c = metal(p, n, -ray);
    // The polished edge.
    c += studio(reflect(ray, n), 0.1) * 0.35 * smoothstep(0.98, 0.7, n.y) * smoothstep(-0.1, 0.3, n.y) * smoothstep(-0.22, -0.02, p.y);
    result = mix(result, vec4(c, 1.0), edge);
  }
  // The ball, exactly.
  vec3 o = eye - ball; float b = dot(o, ray); float q = dot(o, o) - b * b; float miss = sqrt(max(q, 0.0)) - B;
  float cover = clamp(0.5 - miss / (length(o) * pixel), 0.0, 1.0);
  if (cover > 0.0) {
    float tb = -b - sqrt(max(B * B - q, 0.0));
    if (tb < t + 0.02 || hit < 0.5) {
      vec3 p = eye + ray * tb; vec3 n = normalize(p - ball); vec3 r = reflect(ray, n);
      vec3 c;
      // What it mirrors: the dish around it, or the lights.
      vec3 oc = p - C; float bb = dot(oc, r); float th = -bb + sqrt(max(0.0, bb * bb - dot(oc, oc) + S * S));
      vec3 at = p + r * th;
      if (at.y < 0.0) { vec3 dn = normalize(C - at); c = metal(at, dn, -r) * 0.92; }
      else {
        c = studio(r, 0.0);
        if (r.y < 0.0) { vec3 f = p + r * (-p.y / r.y); if (length(f.xz) < R) c = metal(f, vec3(0.0, 1.0, 0.0), -r) * 0.92; }
        // The rim, seen as a fine line.
        c *= 1.0 - 0.35 * smoothstep(0.1, 0.0, abs(at.y));
      }
      float fres = 0.8 + 0.2 * pow(1.0 - max(0.0, dot(n, -ray)), 5.0);
      c *= fres * mix(0.97, 1.05, dark);
      c *= 1.0 - 0.5 * smoothstep(0.1, -0.95, n.y);
      result = mix(result, vec4(c, 1.0), cover);
    }
  }
  vec3 col = film(result.rgb);
  gl_FragColor = vec4(col * result.a, result.a);
}
`
const [S, D, B] = [1.9, 0.4, 0.27]
const TRACK = S - B

function Picture({ words }: { words: string }) {
  const box = React.useRef<HTMLDivElement>(null)
  const [missing, setMissing] = React.useState(false)
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const s = React.useRef({ word: null as string | null, taps: 0, x: 0, z: 0, vx: 0, vz: 0, tx: 0, tz: 0, layer: null as Layer | null, side: 1, drawn: "" }).current
  React.useEffect(() => {
    const stop = keep(box.current!)
    return () => {
      stop()
      if (s.layer) forget(s.layer)
      Object.assign(s, { layer: null, word: null, drawn: "" })
    }
  }, [s])

  usePicture(box, (dt, finger, calm) => {
    const el = canvas.current
    const c = el?.getContext("2d")
    if (!el || !c) return
    const [w, h, k] = fit(el, Math.min(2, Math.sqrt(520000 / (el.clientWidth * el.clientHeight || 1))))
    const layer = (s.layer ??= { canvas: Object.assign(document.createElement("canvas"), { width: 2048, height: 256 }), version: 0 })
    const css = getComputedStyle(el)
    if (s.word !== words) {
      const pen = layer.canvas.getContext("2d")!
      pen.clearRect(0, 0, 2048, 256)
      pen.textAlign = "center"
      pen.textBaseline = "middle"
      pen.fillStyle = "#000"
      let size = 118
      do pen.font = `600 ${size}px ${css.fontFamily}`
      while (pen.measureText(words).width > 1980 && (size -= 4) > 30)
      pen.filter = "blur(0.8px)"
      pen.fillText(words, 1024, 132)
      layer.version++
    }
    if (s.word !== words || s.taps !== finger.tapped) {
      Object.assign(s, { word: words, taps: finger.tapped })
      // Let go at the edge, a little sideways.
      const a = Math.random() * 0.8 + (s.side > 0 ? 2.2 : 0.2)
      s.side *= -1
      Object.assign(s, { x: Math.cos(a) * 0.93, z: -Math.sin(a) * 0.93 })
      const v = 1.55 * s.side
      Object.assign(s, { vx: Math.sin(a) * v, vz: Math.cos(a) * v })
    }
    if (calm) Object.assign(s, { x: 0.16, z: 0.05, vx: 0, vz: 0, tx: 0, tz: 0 })
    else {
      const [gx, gz] = finger.over ? [clamp(finger.x * 2 - 1, -1, 1) * 0.12, clamp(finger.y * 2 - 1, -1, 1) * 0.12] : [0, 0]
      const ease = 1 - Math.exp(-dt * 6)
      s.tx += (gx - s.tx) * ease
      s.tz += (gz - s.tz) * ease
      for (let left = dt; left > 0; left -= 0.004) {
        const step = Math.min(left, 0.004)
        const g = 7.4
        s.vx += (-g * (s.x / TRACK) + g * s.tx * 1.5) * step
        s.vz += (-g * (s.z / TRACK) + g * s.tz * 1.5) * step
        const v = Math.hypot(s.vx, s.vz)
        // It rolls: a little loss all the time, and a grip at the very end.
        const loss = Math.exp(-step * (0.6 + (v < 0.12 ? 1.6 : 0)))
        s.vx *= loss
        s.vz *= loss
        s.x += s.vx * step
        s.z += s.vz * step
        const r = Math.hypot(s.x, s.z)
        if (r > 0.98) {
          const [nx, nz] = [s.x / r, s.z / r]
          const out = s.vx * nx + s.vz * nz
          if (out > 0) { s.vx -= nx * out * 1.4; s.vz -= nz * out * 1.4 }
          Object.assign(s, { x: nx * 0.98, z: nz * 0.98 })
        }
      }
    }
    const y = S - D - Math.sqrt(TRACK * TRACK - s.x * s.x - s.z * s.z)
    const dark = document.documentElement.classList.contains("dark") ? 1 : 0
    // Once everything lies still there is nothing new to draw.
    const now = [s.x, s.z, s.tx, s.tz].map((n) => n.toFixed(4)) + `${dark} ${el.width} ${el.height} ${layer.version}`
    if (now === s.drawn) return
    s.drawn = now
    const shot = shade(fragment, el.width, el.height, { size: [el.width, el.height], ball: [s.x, y, s.z], tilt: [-s.tx, s.tz], dark, text: layer, far: clamp((Math.min(w / 1.42, h) * k - 260) / 300) })
    c.clearRect(0, 0, el.width, el.height)
    if (!shot) return setMissing(true)
    c.drawImage(...shot, 0, 0, el.width, el.height)
  }, words)
  return (
    <div ref={box} className={cn("size-full touch-pan-y", table)}>
      <canvas ref={canvas} aria-hidden="true" hidden={missing} className="size-full" />
      {/* Without WebGL there is no dish, only its words. */}
      {missing && <Engraved>{words}</Engraved>}
    </div>
  )
}

export interface SteelDishProps extends EmptyStateProps {
  /** Cut into the front of the rim. Up to about thirty letters. */
  words?: string
}

/** An empty cart, or anything else with nothing in it: a steel ball goes round an empty dish and comes to rest. The dish tips to a finger. */
export function SteelDish({ words = "Nothing in here", ...props }: SteelDishProps) {
  return <EmptyState alt={words} picture={<Picture words={words} />} {...props} />
}
