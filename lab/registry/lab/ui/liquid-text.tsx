"use client"

import * as React from "react"
import * as THREE from "three"

import { breakLines } from "@/registry/lab/hooks/headline"
import { useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface LiquidTextProps {
  text: string
  /** The element around it. Use h1 when it is the headline of the page. */
  as?: "h1" | "h2" | "h3" | "p" | "div"
  font?: string
  weight?: number
  /** The floor that the metal mirrors. */
  color?: string
  background?: string
  className?: string
}

const DROPS = 16
const WAVE = 5
/** The outline sits a hair inside the drawn letter, where the metal is smooth. */
const REST = 0.07

const fragment = /* glsl */ `
uniform sampler2D skin, wave;
uniform vec2 size;
uniform vec4 drops[${DROPS}];
uniform vec3 hole;
uniform vec3 tint, page;
uniform float stroke, swell, time;
varying vec2 at;
// Smooth between the pixels, or the metal shows every one of them.
float read(sampler2D map_, vec2 size_, vec2 p) {
  vec2 q = p - 0.5; vec2 f = fract(q); q -= f;
  vec2 f2 = f * f; vec2 f3 = f2 * f;
  vec2 w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0, w1 = (4.0 - 6.0 * f2 + 3.0 * f3) / 6.0, w3 = f3 / 6.0, w2 = 1.0 - w0 - w1 - w3;
  vec2 s0 = w0 + w1, s1 = w2 + w3;
  vec2 a = (q - 0.5 + w1 / s0 ) / size_, b = (q + 1.5 + w3 / s1) / size_;
  return s0.y * (s0.x * texture2D(map_, a).r + s1.x * texture2D(map_, vec2(b.x, a.y)).r) + s1.y * (s0.x * texture2D(map_, vec2(a.x, b.y)).r + s1.x * texture2D(map_, b).r);
}
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return max(a, b) + h * h * k * 0.25; }
// The square of the height of the metal. Below zero there is none.
float metal(vec2 p) {
  float s2 = stroke * stroke;
  vec2 q = p + vec2(sin(p.y / stroke * 0.7 + time * 0.9), cos(p.x / stroke * 0.55 + time * 0.8)) * stroke * 0.035;
  float d = read(skin, size, q) - swell * s2;
  d -= hole.z * s2 * exp(-dot(p - hole.xy, p - hole.xy) / (s2 * 5.0));
  for (int i = 0; i < ${DROPS}; i++) {
    vec4 b = drops[i];
    if (b.z <= 0.0) continue;
    vec2 v = p - b.xy;
    v.y /= v.y > 0.0 ? 1.0 + b.w : 1.0;
    d = melt(d, (b.z * b.z - dot(v, v)) * 0.5, s2 * 0.8);
  }
  return d + read(wave, size / 5.0, p / 5.0) * s2 * 0.5 * smoothstep(-0.2, 0.3, d / s2);
}
vec3 room(vec3 d) {
  float y = d.y + 0.07 * sin(d.x * 3.0 + 0.6) + 0.03 * sin(d.x * 9.0 + time * 0.3);
  vec3 sky = mix(vec3(1.0), vec3(0.42, 0.47, 0.56), smoothstep(0.08, 0.95, y));
  vec3 ground = mix(vec3(0.015, 0.02, 0.03), tint, smoothstep(-0.04, -0.62, y));
  ground = mix(ground, vec3(1.0), smoothstep(-0.72, -0.98, y) * 0.5);
  vec3 c = mix(ground, sky, smoothstep(-0.035, 0.045, y));
  c += smoothstep(0.14, 0.04, abs(d.x + 0.5 + d.y * 0.2)) * smoothstep(0.1, 0.4, y) * 0.7;
  return c;
}
void main() {
  float e = 0.8;
  float d = metal(at);
  vec2 g = vec2(metal(at + vec2(e, 0.0)) - metal(at - vec2(e, 0.0)), metal(at + vec2(0.0, e)) - metal(at - vec2(0.0, e))) / (2.0 * e);
  float px = max(length(vec2(dFdx(at.x), dFdy(at.y))) * 0.7, 1e-4);
  float a = clamp(0.5 + d / (length(g) * px + 1e-4), 0.0, 1.0);
  vec3 n = normalize(vec3(-g, sqrt(2.0 * max(d, 0.0)) + 0.02 * stroke));
  vec3 c = room(reflect(vec3(0.0, 0.0, -1.0), n));
  c = mix(c, page * 0.55 + 0.4, pow(1.0 - n.z, 4.0) * 0.45);
  // What the letters keep from the light.
  float s = metal(at + vec2(-0.45, 0.85) * stroke) / (stroke * stroke);
  float dark = smoothstep(-0.75, 0.3, s) * 0.3;
  gl_FragColor = vec4(c * a, a + (1.0 - a) * dark);
}`

/** A headline of liquid metal that drips, follows the pointer and heals. */
export function LiquidText({ text, as: Tag = "div", font = "inherit", weight = 800, color, background = "#c6f432", className }: LiquidTextProps) {
  const latest = React.useRef(text)
  const say = React.useRef<(() => void) | null>(null)

  const { host, state } = useStage(async (stage) => {
    const { scene, camera } = stage
    const family = font === "inherit" ? getComputedStyle(stage.host).fontFamily : font
    await document.fonts.load(`${weight} 40px ${family}`).catch(() => undefined)
    const srgb = (v: string) => new THREE.Color(v).convertLinearToSRGB()
    const drops = Array.from({ length: DROPS }, () => new THREE.Vector4())
    const u = {
      skin: { value: null as THREE.DataTexture | null }, wave: { value: null as THREE.DataTexture | null },
      size: { value: new THREE.Vector2(1, 1) }, drops: { value: drops }, hole: { value: new THREE.Vector3() },
      tint: { value: srgb(color ?? background) }, page: { value: srgb(background) }, stroke: { value: 1 }, swell: { value: stage.reduced ? REST : 1.4 }, time: { value: 0 },
    }
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({ uniforms: u, fragmentShader: fragment, transparent: true, premultipliedAlpha: true, toneMapped: false, vertexShader: "uniform vec2 size; varying vec2 at; void main() { at = uv * size; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }" }),
    )
    sheet.frustumCulled = false
    scene.add(sheet)
    const half = THREE.DataUtils.toHalfFloat
    const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
    let [w, h] = [1, 1]
    let field = new Float32Array(1)
    let [gw, gh] = [1, 1]
    let now_ = new Float32Array(1)
    let was = new Float32Array(1)
    let film = new Uint16Array(1)
    // Points on the lower edge where a drop can hang, and points inside to fall back to.
    let lips: number[] = []
    let inside: number[] = []
    let shape = ""

    const lay = () => {
      const aspect = camera.aspect
      c.font = `${weight} 100px ${family}`
      c.letterSpacing = "1px"
      const wide = (l: string) => c.measureText(l).width / 100
      const lines = breakLines(latest.current, wide, aspect, 0.92, 0.36, 0.5)
      const key = `${lines.join("|")} ${aspect.toFixed(2)}`
      if (key === shape) return
      shape = key
      const tall = lines.length * 0.92 + 0.5
      const across = Math.max(...lines.map(wide)) + 0.36
      const room = Math.max(across, tall * aspect)
      w = Math.round(aspect > 1 ? 860 : 520)
      h = Math.round(w / aspect)
      const em = w / room
      c.canvas.width = w
      c.canvas.height = h
      c.font = `${weight} ${em}px ${family}`
      c.letterSpacing = `${em * 0.01}px`
      c.textAlign = "center"
      c.filter = `blur(${em * 0.006}px)`
      lines.forEach((l, i) => c.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * 0.92 * em + em * 0.345))
      const pixels = c.getImageData(0, 0, w, h).data
      const n = w * h
      field = new Float32Array(n)
      inside = []
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) if (pixels[(y * w + x) * 4 + 3] > 127) inside.push(y * w + x)
      // Pressed up evenly from below and held at the outline, like a drop on a table.
      for (let turn = 0; turn < 170; turn++)
        for (const odd of [0, 1])
          for (const i of inside) if (((i % w) + ((i / w) | 0)) % 2 === odd) field[i] += 1.84 * ((field[i - 1] + field[i + 1] + field[i - w] + field[i + w] + 1) / 4 - field[i])
      const tops = inside.map((i) => field[i]).sort((a, b) => a - b)
      const stroke = Math.max(3, Math.sqrt(2 * (tops[(tops.length * 0.9) | 0] ?? 9)))
      // Outside it goes on falling with the distance, so that drops can melt into it.
      const far = new Float32Array(n).fill(1e6)
      for (const i of inside) far[i] = 0
      const D = Math.SQRT2
      for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
        const i = y * w + x
        far[i] = Math.min(far[i], far[i - 1] + 1, far[i - w] + 1, far[i - w - 1] + D, far[i - w + 1] + D)
      }
      for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) {
        const i = y * w + x
        far[i] = Math.min(far[i], far[i + 1] + 1, far[i + w] + 1, far[i + w + 1] + D, far[i + w - 1] + D)
      }
      const data = new Uint16Array(n)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = y * w + x
          const edge = Math.min(Math.max(x, 1), w - 2) + Math.min(Math.max(y, 1), h - 2) * w
          if (!far[edge]) field[i] = Math.max(0.01, field[i])
          else field[i] = -Math.min(far[edge], stroke * 5) * stroke * 0.8
          data[(h - 1 - y) * w + x] = half(field[i])
        }
      lips = inside.filter((i) => {
        const y = (i / w) | 0
        return far[i + w] > 0 && y > h / 2 - 0.1 * em && far[Math.min(n - 1, i + w * Math.round(stroke * 2))] > stroke && far[i - w * Math.round(stroke)] === 0
      })
      u.skin.value?.dispose()
      u.skin.value = new THREE.DataTexture(data, w, h, THREE.RedFormat, THREE.HalfFloatType)
      gw = Math.ceil(w / WAVE)
      gh = Math.ceil(h / WAVE)
      now_ = new Float32Array(gw * gh)
      was = new Float32Array(gw * gh)
      film = new Uint16Array(gw * gh)
      u.wave.value?.dispose()
      u.wave.value = new THREE.DataTexture(film, gw, gh, THREE.RedFormat, THREE.HalfFloatType)
      for (const t of [u.skin.value, u.wave.value]) {
        t.minFilter = t.magFilter = THREE.LinearFilter
        t.needsUpdate = true
      }
      u.size.value.set(w, h)
      u.stroke.value = stroke
      for (const b of beads) b.kind = "none"
    }

    interface Bead { kind: "none" | "hang" | "fall" | "home"; x: number; y: number; vx: number; vy: number; r: number; age: number; tx: number; ty: number }
    // The first one belongs to the pointer.
    const beads: Bead[] = Array.from({ length: DROPS - 1 }, () => ({ kind: "none", x: 0, y: 0, vx: 0, vy: 0, r: 0, age: 0, tx: 0, ty: 0 }))
    const press = (x: number, y: number, much: number, r = 2) => {
      const [cx, cy] = [Math.round(x / WAVE), Math.round(y / WAVE)]
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          const [a, b] = [cx + i, cy + j]
          if (a > 0 && b > 0 && a < gw - 1 && b < gh - 1) now_[b * gw + a] += much * Math.exp(-(i * i + j * j) / r)
        }
    }
    const finger = { x: 0, y: 0, tx: 0, ty: 0, r: 0, on: false }
    const point = (p: { x: number; y: number }) => {
      finger.tx = ((p.x + 1) / 2) * w
      finger.ty = ((p.y + 1) / 2) * h
      if (!finger.on) [finger.x, finger.y] = [finger.tx, finger.ty]
      finger.on = true
    }
    const hole = { deep: 0, v: 0 }
    const splash = (p: { x: number; y: number }) => {
      if (stage.reduced) return
      const [x, y] = [((p.x + 1) / 2) * w, ((p.y + 1) / 2) * h]
      u.hole.value.set(x, y, 0)
      hole.v = 26
      press(x, y, -2.4, 4)
      const s = u.stroke.value
      let k = 0
      for (const b of beads) {
        if (b.kind !== "none" || k >= 9) continue
        const a = (k++ / 9) * Math.PI * 2 + Math.random() * 0.5
        const fast = s * (14 + Math.random() * 16)
        const to = inside[(Math.random() * inside.length) | 0] ?? 0
        Object.assign(b, { kind: "home", x, y, vx: Math.cos(a) * fast, vy: Math.sin(a) * fast, r: s * (0.45 + Math.random() * 0.5), age: 0, tx: to % w, ty: h - ((to / w) | 0) })
      }
    }
    stage.drag({
      start: point,
      move: point,
      end: (p, tap) => {
        finger.on = false
        if (tap) splash(p)
      },
      hover: (p) => {
        if (p) point(p)
        else finger.on = false
      },
    })

    let wait = 1.6
    let time = 0
    let left = 0
    say.current = () => {
      shape = ""
      lay()
      if (!stage.reduced) u.swell.value = 1.4
      stage.wake()
    }
    return {
      resize: () => {
        lay()
        camera.position.set(0, 0, stage.fit(camera.aspect, 1))
        sheet.scale.set(camera.aspect, 1, 1)
      },
      frame: (dt) => {
        if (stage.reduced) return false
        const s = u.stroke.value
        time += dt
        u.time.value = time
        // The letters rise out of thin threads of metal.
        u.swell.value += (REST - u.swell.value) * (1 - Math.exp(-dt * 2.3))
        hole.v += (-hole.deep * 90 - hole.v * 7) * dt
        hole.deep += hole.v * dt
        u.hole.value.z = hole.deep

        const [ox, oy] = [finger.x, finger.y]
        const k = 1 - Math.exp(-dt * 11)
        finger.x += (finger.tx - finger.x) * k
        finger.y += (finger.ty - finger.y) * k
        finger.r += ((finger.on ? 1 : 0) - finger.r) * (1 - Math.exp(-dt * 7))
        const moved = Math.hypot(finger.x - ox, finger.y - oy)
        if (finger.on && moved > 0.3) press(finger.x, finger.y, Math.min(0.5, moved / s) * 0.5)
        drops[0].set(finger.x, finger.y, finger.r > 0.03 ? finger.r * s * 1.05 : 0, 0)

        wait -= dt
        if (wait < 0 && lips.length) {
          wait = 0.7 + Math.random() * 1.3
          const b = beads.find((q) => q.kind === "none")
          const i = lips[(Math.random() * lips.length) | 0]
          if (b) Object.assign(b, { kind: "hang", x: i % w, y: h - ((i / w) | 0) + s * 0.4, vx: 0, vy: 0, r: 0, age: 0, tx: s * (0.42 + Math.random() * 0.3), ty: 0 })
        }
        beads.forEach((b, i) => {
          const out = drops[i + 1]
          if (b.kind === "none") return void out.set(0, 0, 0, 0)
          b.age += dt
          if (b.kind === "hang") {
            b.r = b.tx * Math.min(1, b.age / 0.9)
            b.y -= s * (0.35 + b.age * 0.9) * dt
            if (b.age > 1.5) b.kind = "fall"
          } else if (b.kind === "fall") {
            b.vy -= h * 2.4 * dt
            b.y += b.vy * dt
            if (b.y < -s * 3) b.kind = "none"
          } else {
            const pull = Math.max(0, b.age - 0.22) * 90
            b.vx += ((b.tx - b.x) * pull - b.vx * 5) * dt
            b.vy += ((b.ty - b.y) * pull - b.vy * 5) * dt
            b.x += b.vx * dt
            b.y += b.vy * dt
            if (b.age > 0.9) b.r -= s * 1.1 * dt
            if (b.r <= 0) {
              press(b.x, b.y, 0.5)
              b.kind = "none"
            }
          }
          out.set(b.x, b.y, Math.max(0, b.r), b.kind === "home" ? 0 : Math.min(1.2, 0.25 + Math.abs(b.vy) / h))
        })

        // Rings that run through the metal.
        left = Math.min(left + dt, 0.05)
        for (; left > 1 / 90; left -= 1 / 90) {
          for (let y = 1; y < gh - 1; y++)
            for (let i = y * gw + 1; i < y * gw + gw - 1; i++) was[i] = ((now_[i - 1] + now_[i + 1] + now_[i - gw] + now_[i + gw]) / 2 - was[i]) * 0.972
          ;[now_, was] = [was, now_]
        }
        for (let i = 0; i < film.length; i++) film[i] = half(now_[i])
        u.wave.value!.needsUpdate = true
        return true
      },
      dispose: () => {
        say.current = null
        u.skin.value?.dispose()
        u.wave.value?.dispose()
      },
    }
  }, { background, fov: 24 })

  React.useEffect(() => {
    if (latest.current === text) return
    latest.current = text
    say.current?.()
  }, [text])

  return (
    <Tag data-slot="liquid-text" data-state={state} className={cn("relative isolate m-0 h-[24rem] w-full overflow-hidden rounded-[2rem] sm:h-[32rem]", className)} style={{ background }}>
      <span className={cn(state === "failed" ? "grid size-full place-items-center p-6 text-center text-6xl font-extrabold" : "sr-only")}>{text}</span>
      <span ref={host} aria-hidden="true" className="absolute inset-0 select-none" />
    </Tag>
  )
}
