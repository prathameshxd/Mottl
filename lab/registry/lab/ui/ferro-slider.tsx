"use client"

import * as React from "react"
import * as THREE from "three"

import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface FerroSliderProps {
  /** What it sets, for screen readers. */
  label: string
  value: number
  onValueChange: (value: number) => void
  min?: number
  max?: number
  step?: number
  /** Turns a value into words, such as "64 per cent". */
  format?: (value: number) => string
  /** The liquid. Dark colours look best. */
  color?: string
  className?: string
}

// How far the magnet travels, on a wide screen and on a phone.
const LONG = [9, 5.4] as const
// Room for the spikes at both ends.
const ROOM = 2.9
const REACH = 1.25

// The shape of the liquid: a trail up to the magnet, and spikes standing on it.
const shape = /* glsl */ `
uniform float left, head, power, lean, clock;
// How much liquid there is at a place, and how strongly the magnet pulls there.
vec2 pool(vec2 p, float big) {
  float t = clamp((p.x - left) / max(0.4, head - left), 0.0, 1.0);
  vec2 q = p - vec2(head, 0.0);
  float round_ = max(0.0, 1.0 - dot(q, q) / (big * big));
  float wide = mix(0.2, big * 0.72, t * t * t) + 0.03 * sin(p.x * 3.7 + clock * 2.0);
  vec2 a = vec2(clamp(p.x, left, max(left, head)) - p.x, p.y);
  float trail = max(0.0, 1.0 - dot(a, a) / (wide * wide));
  return vec2(max(pow(round_, 0.7) * 0.5 * (0.6 + 0.5 * power), sqrt(trail) * mix(0.15, 0.36, t)), max(round_, trail * t * t * 0.62));
}
float bump(vec2 p, out vec2 out_) {
  float big = ${REACH.toFixed(2)} * (0.62 + 0.38 * power);
  vec2 q = p - vec2(head, 0.0);
  vec2 here = pool(p, big);
  // Rings of six around the middle, the pattern a real magnet makes.
  float s = 0.34;
  vec2 g = vec2(q.x, q.y / 0.8660254) / s;
  float best = 9.0;
  vec2 mid = vec2(0.0);
  float row = floor(g.y + 0.5);
  for (int j = -1; j <= 1; j++) {
    float y = row + float(j);
    float off = mod(abs(y), 2.0) * 0.5;
    vec2 c = vec2(floor(g.x - off + 0.5) + off, y * 0.8660254) * s;
    float e = length(q - c);
    if (e < best) { best = e; mid = c; }
  }
  float pull = pool(mid + vec2(head, 0.0), big).y;
  float beat = 1.0 + 0.07 * sin(clock * 5.0 + mid.x * 7.0 + mid.y * 9.0);
  float k = max(0.0, 1.0 - best / (s * 0.6));
  float spike = (0.3 * k * k * k * k + 0.7 * pow(k, 1.9)) * pull * (0.16 + 1.6 * power) * beat * smoothstep(0.0, 0.1, here.x);
  vec2 away = vec2(mid.x > 0.0 ? mid.x : max(mid.x, -1.0) * 0.6, mid.y);
  out_ = away * spike * 0.5 + vec2(-lean * (spike + here.x * 0.3), 0.0);
  return here.x + spike;
}
vec3 liquid(vec2 p) {
  vec2 o;
  float h = bump(p, o);
  return vec3(p.x + o.x, h, p.y + o.y);
}`

function pour<T extends THREE.Material>(material: T, uniforms: Record<string, THREE.IUniform>, normals: boolean) {
  material.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms)
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${shape}\nvarying float vHigh;`)
    if (normals)
      s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", `
        vec3 l0 = liquid(position.xz);
        vec3 lx = liquid(position.xz + vec2(0.012, 0.0)) - liquid(position.xz - vec2(0.012, 0.0));
        vec3 lz = liquid(position.xz + vec2(0.0, 0.012)) - liquid(position.xz - vec2(0.0, 0.012));
        vec3 objectNormal = normalize(cross(lz, lx));`)
    s.vertexShader = s.vertexShader.replace("#include <begin_vertex>", "vec3 transformed = liquid(position.xz); vHigh = transformed.y;")
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vHigh;").replace("#include <clipping_planes_fragment>", "if (vHigh < 0.015) discard;\n#include <clipping_planes_fragment>")
  }
  return material
}

/** Black magnetic liquid. The further you pull it, the taller its spikes. */
export function FerroSlider({ label, value, onValueChange, min = 0, max = 100, step = 1, format = String, color = "#060609", className }: FerroSliderProps) {
  const part = (value - min) / (max - min || 1)
  const now = React.useRef({ part, down: false })
  const { host, stage, state } = useStage((stage) => {
    const { scene, camera, sun } = stage
    const uniforms = { head: { value: 0 }, power: { value: 0 }, lean: { value: 0 }, left: { value: -4.5 }, clock: { value: 0 } }
    const sheet = new THREE.PlaneGeometry(LONG[0] + 3.4, 3.4, 640, 170).rotateX(-Math.PI / 2)
    const blob = new THREE.Mesh(sheet, pour(new THREE.MeshPhysicalMaterial({ color, metalness: 0.75, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.25, shadowSide: THREE.DoubleSide }), uniforms, true))
    blob.customDepthMaterial = pour(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), uniforms, false)
    blob.castShadow = true
    blob.frustumCulled = false
    scene.add(blob, shadowFloor(0, 0.34))
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 5, bottom: -5, far: 30 })
    // From behind, so the spikes throw their shadow towards you.
    sun.position.set(-3.5, 7, -4.5)
    let x = now.current.part
    let speed = 0
    let tall = x
    let tallSpeed = 0
    let calm = 0
    let long: number = LONG[0]
    return {
      resize: () => {
        // The liquid is as long as the control, whatever the width.
        long = LONG[stage.width < 520 ? 1 : 0]
        uniforms.left.value = -long / 2
        stage.host.parentElement!.style.setProperty("--thumb", `${(ROOM / (long + ROOM)) * 100}%`)
        const back = ((long + ROOM) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) / camera.aspect)
        camera.position.set(0, back * 0.55, back * 0.835)
        camera.lookAt(0, 0.35, 0)
      },
      frame: (dt) => {
        const { part, down } = now.current
        const want = 0.1 + part * 0.9 + (down ? 0.12 : 0)
        if (stage.reduced) {
          x = part
          tall = want
          speed = tallSpeed = 0
        } else
          for (let i = 0; i < 2; i++) {
            const d = dt / 2
            speed += ((part - x) * 210 - speed * 19) * d
            x += speed * d
            tallSpeed += ((want - tall) * 260 - tallSpeed * 9) * d
            tall += tallSpeed * d
          }
        const busy = Math.abs(part - x) + Math.abs(speed) + Math.abs(want - tall) + Math.abs(tallSpeed) * 0.2 > 0.004 || (down && !stage.reduced)
        calm += ((busy ? 1 : 0) - calm) * (1 - Math.exp(-dt * 3))
        uniforms.clock.value += dt * calm
        uniforms.head.value = (x - 0.5) * long
        uniforms.power.value = Math.max(0, tall)
        uniforms.lean.value = THREE.MathUtils.clamp(speed * 0.35, -0.9, 0.9)
        return busy || (calm > 0.02 && !stage.reduced)
      },
    }
  }, { background: null, fov: 18 })
  React.useEffect(() => {
    now.current.part = part
    stage.current?.wake()
  })
  const press = (down: boolean) => () => {
    now.current.down = down
    stage.current?.wake()
  }
  return (
    <div data-slot="ferro-slider" data-state={state} className={cn("relative aspect-[1.7] sm:aspect-[2.7] w-full select-none", className)}>
      <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      <input
        type="range" aria-label={label} aria-valuetext={format(value)} min={min} max={max} step={step} value={value}
        onChange={(e) => onValueChange(Number(e.target.value))}
        onPointerDown={press(true)} onPointerUp={press(false)} onPointerCancel={press(false)}
        className={cn("absolute inset-0 size-full cursor-grab touch-pan-y appearance-none rounded-3xl bg-transparent outline-none active:cursor-grabbing focus-visible:outline-3 focus-visible:outline-current [&::-moz-range-thumb]:h-24 [&::-moz-range-thumb]:w-[var(--thumb,24%)] [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-transparent [&::-webkit-slider-thumb]:h-24 [&::-webkit-slider-thumb]:w-[var(--thumb,24%)] [&::-webkit-slider-thumb]:appearance-none", state === "failed" && "appearance-auto")}
      />
    </div>
  )
}
