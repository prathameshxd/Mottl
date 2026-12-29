"use client"

import * as React from "react"
import * as THREE from "three"

import { useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface FurButtonProps extends Omit<React.ComponentProps<"button">, "children" | "color"> {
  /** The word, dyed into the fur. */
  children: string
  /** Pressed or not, for a button that stays on. */
  on?: boolean
  /** The fur when it is off and when it is on. */
  colors?: [off: string, on: string]
  /** The word when it is off and when it is on. */
  dyes?: [off: string, on: string]
  /** Two eyes look over the edge while it is on. */
  eyes?: boolean
}

const PAD = 56
const SHELLS = 52
const [GW, GH] = [72, 24]

const vertex = /* glsl */ `
attribute float shell;
uniform sampler2D comb;
uniform vec2 half_;
uniform float puff, time;
varying vec3 root, nrm;
varying float high;
void main() {
  root = position;
  high = shell;
  nrm = normal;
  vec2 uv2 = position.xy / (half_ * 2.0) + 0.5;
  vec4 c = texture2D(comb, uv2);
  vec2 lean = (c.xy - 0.5) * 4.0;
  float bent = min(1.0, length(lean));
  float len = 0.36 * (1.0 + puff);
  float sway = sin(time * 1.7 + position.x * 2.2 + position.y * 3.0) * 0.05;
  // Every hair is a curve: stiff at the root, and lying over at the tip.
  vec3 p = position + normal * shell * len * (1.0 - bent * 0.55);
  p += vec3(lean + vec2(sway, -0.16), 0.0) * shell * shell * len * 1.25;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
}`

const fragment = /* glsl */ `
uniform sampler2D word;
uniform vec2 half_;
uniform vec3 fur, dye;
varying vec3 root, nrm;
varying float high;
float hash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
void main() {
  // A grid turned in every direction, so the hairs don't stand in rows.
  vec3 g = mat3(0.36, 0.48, -0.8, -0.8, 0.6, 0.0, 0.48, 0.64, 0.6) * root * 24.0;
  vec3 cell = floor(g);
  float a = hash(cell), b = hash(cell + 17.0), c = hash(cell + 41.0);
  vec3 mid = 0.32 + 0.36 * vec3(a, b, c);
  float d = length(fract(g) - mid);
  float tall = 0.55 + 0.45 * hash(cell + 7.0);
  float k = high / tall;
  float thick = 0.68 * (1.0 - k * k * 0.86);
  float alpha = high < 0.01 ? 1.0 : (1.0 - smoothstep(thick - 0.14, thick, d)) * step(k, 1.0);
  if (alpha < 0.08) discard;
  float ink = root.z > 0.0 ? texture2D(word, root.xy / (half_ * 2.0) + 0.5).a : 0.0;
  vec3 col = mix(fur, dye, smoothstep(0.35, 0.65, ink + (a - 0.5) * 0.25));
  // Dark between the hairs, light at the tips.
  col *= 0.36 + 0.84 * pow(high, 0.7);
  col *= 0.84 + 0.32 * b;
  float day = dot(normalize(nrm), normalize(vec3(-0.35, 0.75, 0.6)));
  col *= 0.66 + 0.5 * smoothstep(-0.5, 1.0, day);
  col += (1.0 - col) * pow(max(0.0, day), 5.0) * high * 0.2;
  gl_FragColor = vec4(col, alpha);
  #include <colorspace_fragment>
}`

/** A button covered in fur. Stroke it and the hairs lie down along your finger, then stand up again. */
export function FurButton({ children, on = false, colors = ["#ff4d8d", "#5b3df5"], dyes = ["#fff3ea", "#ffe14d"], eyes = true, className, ...props }: FurButtonProps) {
  const button = React.useRef<HTMLButtonElement>(null)
  const label = React.useRef<HTMLSpanElement>(null)
  const now = React.useRef({ children, on, colors, dyes, eyes })
  // Which way the hairs lie, on a small grid, each one on a spring.
  const [field] = React.useState(() => ({ at: new Float32Array(GW * GH * 2), speed: new Float32Array(GW * GH * 2), puff: 0, puffSpeed: 0, last: null as null | [number, number], look: [0, 0] }))
  const redraw = React.useRef(() => {})

  const { host, stage, state } = useStage((stage) => {
    const { scene, camera } = stage
    const pixels = new Uint8Array(GW * GH * 4).fill(128)
    const comb = new THREE.DataTexture(pixels, GW, GH)
    comb.magFilter = comb.minFilter = THREE.LinearFilter
    const sheet = document.createElement("canvas")
    const word = new THREE.CanvasTexture(sheet)
    const uniforms = {
      comb: { value: comb }, word: { value: word }, half_: { value: new THREE.Vector2(2, 0.65) }, puff: { value: 0 }, time: { value: 0 },
      fur: { value: new THREE.Color(now.current.colors[now.current.on ? 1 : 0]) }, dye: { value: new THREE.Color(now.current.dyes[now.current.on ? 1 : 0]) },
    }
    const material = new THREE.ShaderMaterial({ uniforms, vertexShader: vertex, fragmentShader: fragment, alphaToCoverage: true })
    const coat = new THREE.Mesh(new THREE.BufferGeometry(), material)
    coat.frustumCulled = false
    scene.add(coat)

    const face = new THREE.Group()
    const white = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.12, clearcoat: 1 })
    const black = new THREE.MeshPhysicalMaterial({ color: "#0b0b10", roughness: 0.08, clearcoat: 1 })
    const balls = [-1, 1].map((side) => {
      const eye = new THREE.Group()
      eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.36, 32, 24), white))
      const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), black)
      pupil.position.z = 0.235
      eye.add(pupil)
      eye.position.x = side * 0.39
      face.add(eye)
      return eye
    })
    scene.add(face)

    const want = new THREE.Color()
    let up = now.current.on ? 1 : 0
    let upSpeed = 0
    let blink = 2
    let unit = 50
    const size = () => {
      const el = button.current!
      unit = el.offsetHeight / 1.55
      const [w, h] = [el.offsetWidth / unit, 1.3]
      const r = h / 2
      uniforms.half_.value.set(w / 2, r)
      const base = new THREE.CapsuleGeometry(r, Math.max(0.01, w - 2 * r - 0.25), 12, 40, 28).rotateZ(Math.PI / 2).scale(1, 1, 0.62)
      base.computeVertexNormals()
      const g = new THREE.InstancedBufferGeometry()
      g.index = base.index
      g.setAttribute("position", base.attributes.position)
      g.setAttribute("normal", base.attributes.normal)
      g.setAttribute("shell", new THREE.InstancedBufferAttribute(Float32Array.from({ length: SHELLS }, (_, i) => i / (SHELLS - 1)), 1))
      g.instanceCount = SHELLS
      coat.geometry.dispose()
      coat.geometry = g
      const k = 3
      sheet.width = Math.round(el.offsetWidth * k)
      sheet.height = Math.round(h * unit * k)
      const c = sheet.getContext("2d")!
      const s = getComputedStyle(label.current!)
      c.scale(k, k)
      c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
      c.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing
      c.textAlign = "center"
      const m = c.measureText(now.current.children)
      c.lineJoin = "round"
      c.lineWidth = 2.5
      c.strokeText(now.current.children, el.offsetWidth / 2, (h * unit) / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
      c.fillText(now.current.children, el.offsetWidth / 2, (h * unit) / 2 + (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2)
      word.dispose()
      word.needsUpdate = true
      camera.position.set(0, 0, stage.height / unit / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
    }
    redraw.current = () => {
      size()
      stage.wake()
    }
    void document.fonts.ready.then(() => redraw.current())

    return {
      resize: size,
      frame: (dt, time) => {
        const { on, colors, dyes, eyes } = now.current
        const f = field
        let busy = 0
        const step = stage.reduced ? 0 : Math.min(dt, 0.03)
        for (let i = 0; i < f.at.length; i++) {
          if (stage.reduced) f.at[i] = f.speed[i] = 0
          f.speed[i] += (-f.at[i] * 34 - f.speed[i] * 4.6) * step
          f.at[i] += f.speed[i] * step
          busy = Math.max(busy, Math.abs(f.at[i]), Math.abs(f.speed[i]) * 0.2)
        }
        for (let i = 0; i < GW * GH; i++) {
          pixels[i * 4] = THREE.MathUtils.clamp(128 + f.at[i * 2] * 64, 0, 255)
          pixels[i * 4 + 1] = THREE.MathUtils.clamp(128 + f.at[i * 2 + 1] * 64, 0, 255)
        }
        comb.needsUpdate = true
        f.puffSpeed += (-f.puff * 190 - f.puffSpeed * 9) * step
        f.puff += f.puffSpeed * step
        uniforms.puff.value = f.puff
        uniforms.time.value = stage.reduced ? 0 : time
        const soft = stage.reduced ? 1 : 1 - Math.exp(-dt * 7)
        uniforms.fur.value.lerp(want.set(colors[on ? 1 : 0]), soft)
        uniforms.dye.value.lerp(want.set(dyes[on ? 1 : 0]), soft)
        const top = on && eyes ? 1 : 0
        if (stage.reduced) up = top
        upSpeed += ((top - up) * 150 - upSpeed * 12) * step
        up += upSpeed * step
        face.visible = up > 0.02
        face.position.set(0, -0.15 + up * 1.14, -0.32)
        blink -= dt
        if (blink < -0.14) blink = 1.6 + Math.random() * 3
        const shut = blink < 0 && !stage.reduced ? 0.1 : 1
        for (const e of balls) {
          e.scale.y += (shut - e.scale.y) * (stage.reduced ? 1 : 1 - Math.exp(-dt * 40))
          e.rotation.y += (f.look[0] * 0.7 - e.rotation.y) * soft
          e.rotation.x += (f.look[1] * 0.6 + 0.25 - e.rotation.x) * soft
        }
        // Fur is never quite still while you can see it.
        return !stage.reduced
      },
      dispose: () => {
        comb.dispose()
        word.dispose()
      },
    }
  }, { background: null, fov: 14 })

  React.useEffect(() => {
    const changed = now.current.children !== children
    const turned = now.current.on !== on
    now.current = { children, on, colors, dyes, eyes }
    if (turned) field.puffSpeed += 11
    if (changed) redraw.current()
    stage.current?.wake()
  })

  const spot = (e: React.PointerEvent) => {
    const b = button.current!.getBoundingClientRect()
    return [((e.clientX - b.left) / b.width) * GW, (1 - (e.clientY - b.top) / b.height) * GH] as [number, number]
  }
  const stroke = (x: number, y: number, push: (dx: number, dy: number, near: number) => [number, number], reach: number) => {
    // The grid is wider than it is tall, but its cells are about square.
    for (let j = 0; j < GH; j++)
      for (let i = 0; i < GW; i++) {
        const near = Math.exp(-((i - x) ** 2 + (j - y) ** 2) / (reach * reach))
        if (near < 0.02) continue
        const [a, b] = push(i - x, j - y, near)
        const n = (j * GW + i) * 2
        field.speed[n] = THREE.MathUtils.clamp(field.speed[n] + a, -16, 16)
        field.speed[n + 1] = THREE.MathUtils.clamp(field.speed[n + 1] + b, -16, 16)
      }
    stage.current?.wake()
  }
  return (
    <button
      type="button"
      aria-pressed={on}
      {...props}
      ref={button}
      data-slot="fur-button"
      data-state={state}
      onPointerMove={(e) => {
        props.onPointerMove?.(e)
        const at = spot(e)
        const was = field.last ?? at
        field.last = at
        field.look = [(at[0] / GW) * 2 - 1, 1 - (at[1] / GH) * 2]
        const [dx, dy] = [at[0] - was[0], at[1] - was[1]]
        if (dx || dy) stroke(at[0], at[1], (_x, _y, near) => [dx * near * 1.9, dy * near * 1.9], 6.5)
      }}
      onPointerLeave={(e) => {
        props.onPointerLeave?.(e)
        field.last = null
        field.look = [0, 0]
      }}
      onPointerDown={(e) => {
        props.onPointerDown?.(e)
        const at = spot(e)
        field.last = at
        // A poke pushes the hairs away on all sides.
        stroke(at[0], at[1], (x, y, near) => [x * near * 2.4, y * near * 2.4], 7)
      }}
      className={cn("relative inline-flex h-20 min-w-52 touch-manipulation select-none items-center justify-center rounded-full px-12 text-3xl font-extrabold tracking-[-0.02em] outline-none focus-visible:outline-3 focus-visible:outline-offset-8 focus-visible:outline-current disabled:pointer-events-none disabled:opacity-45", className)}
      style={{ ...(state === "failed" ? { background: colors[on ? 1 : 0], color: dyes[on ? 1 : 0] } : {}), ...props.style }}
    >
      <div ref={host} aria-hidden="true" className="pointer-events-none absolute" style={{ inset: -PAD }} />
      <span ref={label} className={cn("whitespace-nowrap", state !== "failed" && "opacity-0")}>{children}</span>
    </button>
  )
}
