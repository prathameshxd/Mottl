"use client"

import * as React from "react"

import { forget, keep, rgb, shade, type Layer } from "@/registry/inputs/hooks/shader"

export interface GlassView {
  /** The piece of glass, in pixels. `x` is counted from the middle of the canvas. */
  x: number
  /** How high its middle floats over the page. */
  z: number
  width: number
  height: number
  /** Thickness. */
  depth: number
  /** Corner radius. */
  round: number
  /** How much the face bulges, from 0 to 1. */
  dome: number
  /** Turned to the side, in radians. */
  lean: number
  /** Makes what is under it look closer. 0.3 is a third closer. */
  zoom: number
  /** Leaves the rim empty, for fine marks that would only be a tangle there. */
  clean?: boolean
  /** How strong its shadow is. */
  shadow: number
  /** A lamp inside, which also lights the page around it. Power goes from 0 to 1. */
  glow?: { color: string; power: number }
  /** Return true while something still moves. */
  moving: boolean
}

type Paint = (c: CanvasRenderingContext2D) => void

export interface GlassOptions {
  /** Called for every frame. */
  frame: (dt: number, reduced: boolean) => GlassView
  /** Drawn flat on the page, under the glass. (0, 0) is the middle, y down. */
  under: Paint
  /** What the glass shows in place of `under`, if that should differ. */
  through?: Paint
  /** Drawn inside the glass. It travels along. */
  ink?: Paint
  /** A picture on the page that the glass lies on, so it can bend it. */
  behind?: React.RefObject<HTMLImageElement | HTMLCanvasElement | null>
}

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D own, seen, ink;
uniform vec2 size, turn;
uniform vec4 at, dim;
uniform vec3 glow;
uniform float zoom, shade, clean;
varying vec2 vUv;

vec3 lean(vec3 p) { return vec3(turn.x * p.x - turn.y * p.z, p.y, turn.y * p.x + turn.x * p.z); }

// How far a point is from the glass.
float solid(vec3 p) {
  vec3 q = lean(p) - at.xyz;
  vec2 b = abs(q.xy) - dim.xy + dim.w;
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - dim.w;
  vec2 k = q.xy / dim.xy;
  float high = dim.z * (1.0 + at.w * (0.35 - 0.6 * min(1.0, dot(k, k))));
  float e = min(high * 0.96, min(dim.x, dim.y) * 0.9);
  vec2 w = vec2(d + e, abs(q.z) - high + e);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - e;
}

vec3 slope(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx) + e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx));
}

float lamp(vec2 p, vec2 half_, float soft) {
  vec2 d = smoothstep(half_ + soft, half_ - soft, abs(p));
  return d.x * d.y;
}

// The room it lies in: a big lamp overhead with a window cross, a strip at the side, a dark wall between.
vec3 room(vec3 d) {
  float up = d.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.16, 0.16, 0.18), vec3(0.62, 0.65, 0.7), smoothstep(0.1, 0.95, up));
  vec2 p = d.xy / max(0.18, d.z + 0.45);
  float win = lamp(p - vec2(-0.42, 0.72), vec2(0.42, 0.3), 0.035);
  win *= 1.0 - lamp(p - vec2(-0.42, 0.72), vec2(0.022, 1.0), 0.012);
  c += win * vec3(2.6, 2.65, 2.75);
  c += lamp(p - vec2(1.05, 0.1), vec2(0.12, 0.8), 0.06) * vec3(1.7, 1.6, 1.5);
  c += lamp(p - vec2(0.1, -1.05), vec2(0.9, 0.16), 0.1) * vec3(0.75, 0.8, 0.95);
  c *= 1.0 - 0.72 * lamp(p - vec2(0.45, 0.35), vec2(0.2, 1.4), 0.2);
  return c;
}

vec4 look(sampler2D t, vec2 p) { return texture2D(t, p * 100.0 / size + 0.5); }

// How much light the glass takes away from the page, and how much it gathers.
vec2 fall(vec2 p) {
  float d = solid(vec3(p + vec2(-0.05, 0.1), at.z));
  float soft = 0.1 + max(0.0, at.z - dim.z) * 0.7;
  float dark = smoothstep(soft, -soft, d) * shade;
  float ring = exp(-pow((solid(vec3(p + vec2(0.02, 0.05), at.z)) + 0.09) / 0.06, 2.0));
  float side = smoothstep(0.0, 0.5, dot(normalize(p - at.xy + 1e-4), normalize(vec2(0.35, -1.0))));
  return vec2(dark, ring * side);
}

vec4 page(vec2 p) {
  vec4 c = look(own, p);
  vec2 l = fall(p);
  c.rgb *= 1.0 - l.x * 0.7;
  c.a = c.a + (1.0 - c.a) * l.x * 0.7;
  c.rgb += l.y * 0.55 * (0.25 + c.rgb);
  c.a = min(1.0, c.a + l.y * 0.18);
  float off = max(0.0, solid(vec3(p, at.z)));
  vec3 lit = glow * (0.62 * exp(-off * 5.0) + 0.24 * exp(-off * 1.7));
  // Fades to nothing before the canvas ends.
  vec2 room_ = size * 0.005 - vec2(abs(at.x), 0.0) - dim.xy;
  lit *= 1.0 - smoothstep(0.0, max(0.01, min(room_.x, room_.y)), off);
  c.rgb += lit * (1.0 - c.rgb);
  c.a = max(c.a, min(1.0, c.a + max(lit.r, max(lit.g, lit.b)) * 0.8));
  return c;
}

vec4 below(vec2 p) {
  p = at.xy + (p - at.xy) * (1.0 - zoom);
  // Light comes down through the glass, so under it the page is lit, not in shadow.
  vec4 c = look(seen, p);
  c.rgb *= 1.0 + 0.5 * fall(p).y;
  return c;
}

void main() {
  vec2 xy = (vUv - 0.5) * size / 100.0;
  vec3 p = vec3(xy, 1.6);
  vec3 v = vec3(0.0, 0.0, -1.0);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = solid(p);
    if (d < 0.0012) { hit = true; break; }
    p.z -= d * 0.82;
    if (p.z < -0.6) break;
  }
  if (!hit) {
    gl_FragColor = page(xy);
    return;
  }
  vec3 n = slope(p);
  float face = clamp(-dot(v, n), 0.0, 1.0);
  vec3 shine = room(normalize(reflect(v, n)));

  // In through the front, along the inside, and out through the back.
  vec3 r = refract(v, n, 1.0 / 1.48);
  vec3 q = p - n * 0.02;
  for (int i = 0; i < 40; i++) {
    float d = -solid(q);
    if (d < 0.0015 && i > 0) break;
    q += r * max(d, 0.003) * 0.9;
  }
  vec3 back = -slope(q);
  vec3 through;
  float cover = 0.0;
  vec3 bend = vec3(1.44, 1.48, 1.53);
  for (int k = 0; k < 3; k++) {
    vec3 o = refract(r, back, bend[k]);
    vec4 c;
    if (dot(o, o) < 0.01) {
      // Light that can't get out bounces round inside: this makes the bright and dark rim.
      vec3 b = reflect(r, back);
      c = mix(vec4(room(b), 1.0), below(q.xy + b.xy * 0.5), 0.55);
      c.a = max(c.a, 0.5);
    } else c = below(q.xy + o.xy * clamp(q.z / max(-o.z, 0.12), 0.0, 1.6));
    c *= mix(1.0, smoothstep(0.92, 0.998, face), clean);
    through[k] = c[k];
    if (k == 1) cover = c.a;
  }

  // The lamp sits in the middle and is brightest where the glass is thick.
  vec3 lp = lean(p);
  float core = exp(-dot(lp.xy - at.xy, lp.xy - at.xy) / max(0.02, dim.y * dim.y * 0.55));
  vec3 light = glow * (0.45 + 1.1 * core) + vec3(dot(glow, vec3(0.3333))) * core * 0.75;
  through += light * (1.0 - through * 0.6);
  cover = max(cover, min(1.0, dot(light, vec3(0.6))));

  vec3 lr = lean(r);
  vec4 mark = look(ink, lp.xy + lr.xy * clamp((at.z - lp.z) / min(lr.z, -0.05), 0.0, 3.0) - at.xy);
  through = through * (1.0 - mark.a) + mark.rgb;
  cover = cover + (1.0 - cover) * mark.a;

  float f = 0.045 + 0.955 * pow(1.0 - face, 4.0);
  vec3 c = through * (1.0 - f) + shine * f;
  // The clear glint of the lamp itself.
  float glint = max(0.0, max(shine.r, max(shine.g, shine.b)) - 1.4);
  c += glint * 0.32;
  float a = clamp(cover * (1.0 - f) + f + glint * 0.32, 0.0, 1.0);
  // The rim catches the light on two sides and splits it into colours.
  float edge = smoothstep(0.8, 0.35, face) * smoothstep(0.02, 0.22, face);
  float side = pow(abs(dot(normalize(n.xy + 1e-4), vec2(-0.55, 0.835))), 2.5);
  vec3 rim = (0.72 + 0.28 * cos(6.283 * (face * 1.5 + vec3(0.0, 0.33, 0.67)))) * edge * (0.12 + 0.75 * side);
  c += rim * (1.0 - c);
  a = max(a, min(1.0, a + max(rim.r, max(rim.g, rim.b)) * 0.9));
  // The outermost pixel fades into the page, or the outline looks like stairs.
  gl_FragColor = mix(page(xy), vec4(min(c, vec3(a)), a), clamp(dim.z * 90.0 * face * face, 0.0, 1.0));
}`

/**
 * Draws one piece of glass in a canvas. Put the canvas on top of the real control, a little bigger than
 * it, so the shadow has room. Until `state` is "ready", and where WebGL is missing, show something plain.
 */
export function useGlass(options: GlassOptions) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const latest = React.useRef(options)
  const wake = React.useRef(() => {})
  const paint = React.useRef(() => {})
  const [state, setState] = React.useState<"loading" | "ready" | "failed">("loading")

  React.useEffect(() => {
    latest.current = options
    paint.current()
  })

  React.useEffect(() => {
    const el = canvas.current!
    const flat = el.getContext("2d")!
    const quiet = matchMedia("(prefers-reduced-motion: reduce)")
    const [own, seen, ink] = Array.from({ length: 3 }, (): Layer => ({ canvas: document.createElement("canvas"), version: 0 }))
    let [frame, last, slow] = [0, 0, 0]
    let [visible, stale] = [false, true]
    // Drawn at twice the size, so edges are smooth. Less if the device can't keep up.
    let ratio = Math.min(2.5, Math.max(2, devicePixelRatio))

    const put = (layer: Layer, draw?: Paint, picture?: HTMLImageElement | HTMLCanvasElement | null) => {
      const [w, h] = [el.clientWidth, el.clientHeight]
      const c = layer.canvas.getContext("2d")!
      layer.canvas.width = Math.round(w * ratio)
      layer.canvas.height = Math.round(h * ratio)
      layer.version++
      c.scale(ratio, ratio)
      const [pw, ph] = picture instanceof HTMLImageElement ? [picture.naturalWidth, picture.naturalHeight] : [picture?.width, picture?.height]
      if (picture && pw && ph) {
        // The same part of the picture that lies under this canvas, cropped the way object-fit: cover does.
        const [a, b] = [el.getBoundingClientRect(), picture.getBoundingClientRect()]
        const s = Math.max(b.width / pw, b.height / ph)
        const k = w / a.width
        c.drawImage(picture, (b.left - a.left + (b.width - pw * s) / 2) * k, (b.top - a.top + (b.height - ph * s) / 2) * k, pw * s * k, ph * s * k)
      }
      c.translate(w / 2, h / 2)
      draw?.(c)
    }

    const tick = (now: number) => {
      frame = 0
      const [w, h] = [el.clientWidth, el.clientHeight]
      if (!w || !h) return
      const gap = last ? now - last : 16
      last = now
      slow = Math.max(0, slow + (gap > 30 ? 1 : -0.5))
      if (slow > 24 && ratio > 1.25) {
        ratio = Math.max(1.25, ratio - 0.5)
        slow = 0
        stale = true
      }
      const v = latest.current.frame(Math.min(0.034, gap / 1000), quiet.matches)
      if (stale) {
        const { under, through = under, ink: inside, behind } = latest.current
        put(own, under)
        put(seen, through, behind?.current)
        put(ink, inside)
        stale = false
      }
      const [W, H] = [Math.round(w * ratio), Math.round(h * ratio)]
      const shot = shade(fragment, W, H, {
        own, seen, ink, size: [w, h], turn: [Math.cos(v.lean), Math.sin(v.lean)], zoom: v.zoom, shade: v.shadow, clean: v.clean ? 1 : 0,
        at: [v.x / 100, 0, v.z / 100, v.dome], dim: [v.width / 200, v.height / 200, v.depth / 200, Math.min(v.round, v.width / 2, v.height / 2) / 100],
        glow: v.glow ? rgb(v.glow.color).map((n) => n * v.glow!.power) : [0, 0, 0],
      })
      if (!shot) return setState("failed")
      if (el.width !== W || el.height !== H) {
        el.width = W
        el.height = H
      }
      flat.globalCompositeOperation = "copy"
      flat.drawImage(...shot, 0, 0, W, H)
      setState("ready")
      if (v.moving) wake.current()
      else last = 0
    }
    wake.current = () => {
      if (!frame && visible) frame = requestAnimationFrame(tick)
    }
    paint.current = () => {
      stale = true
      wake.current()
    }
    const again = () => paint.current()
    const sight = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      last = 0
      wake.current()
    }, { rootMargin: "80px" })
    sight.observe(el)
    const sizes = new ResizeObserver(again)
    sizes.observe(el)
    const picture = latest.current.behind?.current
    picture?.addEventListener("load", again)
    if (picture) sizes.observe(picture)
    // Words take their colour from the page, which can turn dark.
    const theme = new MutationObserver(again)
    theme.observe(document.documentElement, { attributeFilter: ["class", "style", "data-theme"] })
    void document.fonts.ready.then(again)
    const leave = keep(el)
    return () => {
      cancelAnimationFrame(frame)
      wake.current = paint.current = () => {}
      sight.disconnect()
      sizes.disconnect()
      theme.disconnect()
      picture?.removeEventListener("load", again)
      for (const l of [own, seen, ink]) forget(l)
      leave()
    }
  }, [])

  return { canvas, state, wake: React.useCallback(() => wake.current(), []), repaint: React.useCallback(() => paint.current(), []) }
}

/** A number on a spring. */
export class Swing {
  value: number
  speed = 0
  to: number
  private pull: number
  private drag: number
  constructor(to: number, pull = 260, drag = 17) {
    this.value = this.to = to
    this.pull = pull
    this.drag = drag
  }
  /** Moves on, and says whether it still moves. */
  step(dt: number, reduced: boolean) {
    // Two half steps keep a stiff spring calm on a slow screen.
    for (let i = 0; i < 2; i++) {
      this.speed += ((this.to - this.value) * this.pull - this.speed * this.drag) * (dt / 2)
      this.value += this.speed * (dt / 2)
    }
    const near = Math.max(1e-3, Math.abs(this.to) * 1e-3)
    if (!reduced && (Math.abs(this.to - this.value) > near || Math.abs(this.speed) > near * 8)) return true
    this.value = this.to
    this.speed = 0
    return false
  }
}

/** Writes words in the font of an element. */
export function write(c: CanvasRenderingContext2D, el: Element | null, text: string, x: number, y: number, colour?: string) {
  if (!el) return
  const s = getComputedStyle(el)
  c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
  c.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing
  c.textAlign = "center"
  c.fillStyle = colour ?? s.color
  c.fillText(text, x, y + c.measureText("x").actualBoundingBoxAscent * 0.66)
}
