"use client"

import * as React from "react"
import * as THREE from "three"

import { useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface BlackHoleItem {
  id: string
  name: string
  /** A second line, such as the size. */
  note?: string
  /** The colour of the card. */
  color?: string
}

export interface BlackHoleProps {
  items: BlackHoleItem[]
  /** Called when something has gone in. Take it out of `items`. */
  onDelete: (item: BlackHoleItem) => void
  /** Called when the last one is thrown back out. Put it back in `items`. */
  onUndo?: (item: BlackHoleItem) => void
  /** The glow around the hole. */
  color?: string
  /** What the hole is for. */
  children?: React.ReactNode
  className?: string
}

const CARD = [232, 72] as const
const RIM = 0.46

const sky = /* glsl */ `
uniform vec2 half_, hole;
uniform float time, flare, big;
uniform vec3 fire;
varying vec2 at;
float hash(vec2 p) { return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float stars(vec2 p) {
  p *= 7.0;
  vec2 i = floor(p);
  float h = hash(i);
  vec2 c = vec2(hash(i + 3.1), hash(i + 7.7)) * 0.7 + 0.15;
  return h > 0.72 ? smoothstep(0.07 * h, 0.0, length(fract(p) - c)) * (h - 0.6) * 2.4 : 0.0;
}
void main() {
  vec2 p = at - hole;
  float rs = ${RIM.toFixed(2)} * big;
  vec3 pos = vec3(p, 5.0);
  vec3 dir = vec3(0.0, 0.0, -1.0);
  vec3 up = normalize(vec3(0.26, 0.955, 0.2));
  vec3 e1 = normalize(cross(up, vec3(0.0, 0.0, 1.0)));
  vec3 e2 = cross(up, e1);
  // Follows the light backwards. Close to the hole it bends, which is why the ring shows above and below.
  vec3 turn = cross(pos, dir);
  float h2 = dot(turn, turn);
  vec3 col = vec3(0.0);
  float left = 1.0;
  bool gone = false;
  if (h2 < 16.0 * rs * rs * 6.0) {
    pos.z = 3.2 * max(1.0, rs * 2.2);
    for (int i = 0; i < 90; i++) {
      float r2 = dot(pos, pos);
      float r = sqrt(r2);
      if (r < rs) { gone = true; break; }
      if (pos.z < -4.0 || r > 6.5) break;
      float s = clamp((r - rs * 0.9) * 0.22, 0.02, 0.3);
      float was = dot(pos, up);
      dir += -1.5 * rs * h2 * pos / (r2 * r2 * r) * s;
      vec3 next = pos + dir * s;
      float is = dot(next, up);
      if (was * is < 0.0) {
        vec3 hit = mix(pos, next, was / (was - is));
        float d = length(hit) / rs;
        if (d > 1.9 && d < 5.6) {
          float a = atan(dot(hit, e2), dot(hit, e1));
          float spin = a + time * 2.6 / pow(d, 1.5);
          // Rings that shear, because the inside turns faster.
          float n = noise(vec2(cos(spin), sin(spin)) * 2.2 + d * 3.1) * 0.55 + noise(vec2(d * 9.0, spin * 0.6)) * 0.45;
          float edge = smoothstep(1.9, 2.5, d) * smoothstep(5.6, 3.0, d);
          float toward = 1.0 + 0.75 * dot(normalize(cross(up, hit)), vec3(-1.0, 0.0, 0.0));
          float heat = edge * (0.25 + 1.35 * n) * toward * (1.0 + flare * 1.6) * 1.5;
          vec3 hue = mix(fire, vec3(1.0, 0.93, 0.82), smoothstep(3.6, 2.0, d) * 0.85);
          col += hue * heat * left;
          left *= 1.0 - clamp(edge * (0.3 + n) * 0.8, 0.0, 0.92);
        }
      }
      pos = next;
      if (left < 0.04) break;
    }
  }
  if (!gone) {
    vec2 far = h2 < 90.0 * rs * rs ? (dir.xy / max(0.2, abs(dir.z))) * 2.4 + p : p;
    col += (vec3(stars(far + 20.0)) + vec3(0.028, 0.02, 0.045)) * left;
  }
  if (!gone) col += fire * exp(-length(p) / rs * 0.62) * (0.24 + flare * 0.5);
  gl_FragColor = vec4(1.0 - exp(-col * 1.25), 1.0);
}`

const cardVertex = /* glsl */ `
uniform vec2 hole, spot;
uniform float fall, tilt, grow, big;
varying vec2 vUv;
varying float near_, gone;
void main() {
  vUv = uv;
  float c = cos(tilt), s = sin(tilt);
  vec2 p = spot + mat2(c, s, -s, c) * position.xy * grow;
  vec2 d = p - hole;
  float r = max(length(d), 0.001);
  float a = atan(d.y, d.x);
  float mid = length(spot - hole);
  float reach = ${((CARD[0] / 100) * 0.55).toFixed(3)};
  // The side nearest to the hole goes first, and that is what pulls it into a noodle.
  float k = clamp(fall * 1.9 - clamp((r - mid + reach) / (2.0 * reach), 0.0, 1.0) * 0.9, 0.0, 1.0);
  float tide = exp(-r * r / (2.3 * big * big));
  r *= 1.0 - 0.42 * tide * (1.0 - k);
  a -= tide * 0.5 * (1.0 - k);
  r *= pow(1.0 - k, 1.35);
  a -= k * k * 3.6;
  near_ = exp(-r / (${RIM.toFixed(2)} * big) * 0.7);
  gone = r / (${RIM.toFixed(2)} * big);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(hole + r * vec2(cos(a), sin(a)), position.z + 0.02, 1.0);
}`
const cardFragment = /* glsl */ `
uniform sampler2D map;
uniform vec3 fire;
uniform float fall;
varying vec2 vUv;
varying float near_, gone;
void main() {
  vec4 t = texture2D(map, vUv);
  if (t.a < 0.02 || gone < 0.72) discard;
  float heat = near_ * smoothstep(0.0, 0.25, fall);
  vec3 c = mix(t.rgb, fire * 1.3 + 0.25, clamp(heat * 1.5, 0.0, 1.0));
  c = mix(c, vec3(0.0), smoothstep(1.35, 0.8, gone));
  gl_FragColor = vec4(c * t.a, t.a);
}`

interface Flying {
  item: BlackHoleItem
  mesh: THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>
  map: THREE.CanvasTexture
  at: THREE.Vector2
  speed: THREE.Vector2
  fall: number
  going: -1 | 0 | 1
  told: boolean
  phase: number
}

/** A bin you won't forget. Drag something near and it bends, let go and it is pulled in thread by thread. */
export function BlackHole({ items, onDelete, onUndo, color = "#ff7a2b", children, className }: BlackHoleProps) {
  const [last, setLast] = React.useState<BlackHoleItem | null>(null)
  const keys = React.useRef(new Map<string, HTMLButtonElement>())
  const now = React.useRef({ items, onDelete, color })
  const eat = React.useRef<(id: string) => void>(() => {})
  const throwBack = React.useRef<string | null>(null)

  const { host, stage, state } = useStage((stage) => {
    const { scene, camera } = stage
    const shared = { hole: { value: new THREE.Vector2() }, big: { value: 1 }, fire: { value: new THREE.Color(now.current.color).convertLinearToSRGB() } }
    const uniforms = { ...shared, half_: { value: new THREE.Vector2() }, time: { value: 0 }, flare: { value: 0 } }
    const back = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.ShaderMaterial({ uniforms, depthWrite: false, depthTest: false, toneMapped: false, fragmentShader: sky, vertexShader: "varying vec2 at; void main() { vec4 w = modelMatrix * vec4(position, 1.0); at = w.xy; gl_Position = projectionMatrix * viewMatrix * w; }" }),
    )
    back.renderOrder = -1
    scene.add(back)
    const cards = new Map<string, Flying>()
    const fonts = () => getComputedStyle(stage.host).fontFamily
    let half = { x: 4, y: 3 }
    let narrow = false
    let lastWidth = 0
    let size = 1
    // Smaller on a phone.
    let base = 1
    let bigSpeed = 0
    let held: Flying | null = null
    const grip = new THREE.Vector2()
    const v = new THREE.Vector2()

    const paint = (f: Flying) => {
      const c = f.map.image as HTMLCanvasElement
      const x = c.getContext("2d")!
      const k = 3
      x.setTransform(k, 0, 0, k, 0, 0)
      x.clearRect(0, 0, CARD[0], CARD[1])
      x.fillStyle = f.item.color ?? "#f4efe6"
      x.beginPath()
      x.roundRect(1, 1, CARD[0] - 2, CARD[1] - 2, 20)
      x.fill()
      // A sheet of paper with a folded corner.
      x.fillStyle = "#15101c"
      x.beginPath()
      x.moveTo(20, 18)
      x.lineTo(37, 18)
      x.lineTo(46, 27)
      x.lineTo(46, 54)
      x.lineTo(20, 54)
      x.closePath()
      x.fill()
      x.fillStyle = f.item.color ?? "#f4efe6"
      x.fillRect(26, 34, 14, 2.5)
      x.fillRect(26, 41, 9, 2.5)
      x.fillStyle = "#15101c"
      x.font = `650 17px ${fonts()}`
      let name = f.item.name
      while (x.measureText(name).width > CARD[0] - 78 && name.length > 3) name = `${name.slice(0, -2).trimEnd()}…`
      x.fillText(name, 60, f.item.note ? 34 : 42)
      x.globalAlpha = 0.66
      x.font = `500 14px ${fonts()}`
      x.fillText(f.item.note ?? "", 60, 53)
      x.globalAlpha = 1
      f.map.needsUpdate = true
    }
    const make = (item: BlackHoleItem): Flying => {
      const c = Object.assign(document.createElement("canvas"), { width: CARD[0] * 3, height: CARD[1] * 3 })
      const map = new THREE.CanvasTexture(c)
      map.premultiplyAlpha = false
      map.anisotropy = 8
      const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(CARD[0] / 100, CARD[1] / 100, 90, 16),
        new THREE.ShaderMaterial({
          uniforms: { ...shared, map: { value: map }, spot: { value: new THREE.Vector2() }, fall: { value: 0 }, tilt: { value: 0 }, grow: { value: 1 } },
          vertexShader: cardVertex, fragmentShader: cardFragment, transparent: true, premultipliedAlpha: true, depthTest: false, side: THREE.DoubleSide, toneMapped: false,
        }),
      )
      mesh.frustumCulled = false
      scene.add(mesh)
      const f: Flying = { item, mesh, map, at: new THREE.Vector2(), speed: new THREE.Vector2(), fall: 0, going: 0, told: false, phase: Math.random() * 6 }
      paint(f)
      return f
    }
    const drop = (f: Flying) => {
      scene.remove(f.mesh)
      f.mesh.geometry.dispose()
      f.mesh.material.dispose()
      f.map.dispose()
    }
    // Cards wait beside the hole, or under it on a narrow screen.
    const home = (i: number, n: number, out: THREE.Vector2) =>
      narrow ? out.set((i % 2 ? 1 : -1) * Math.min(0.28, half.x - 1.25), -half.y + 1.3 + (n - 1 - i) * 0.76) : out.set(-half.x + 1.75 + (i % 2) * 0.32, ((n - 1) / 2 - i) * 0.98 - 0.12)
    const sync = () => {
      const list = now.current.items
      for (const item of list) {
        if (cards.has(item.id)) continue
        const f = make(item)
        home(list.indexOf(item), list.length, f.at)
        if (throwBack.current === item.id) {
          f.fall = stage.reduced ? 0 : 1
          f.going = stage.reduced ? 0 : -1
          uniforms.flare.value = 1
          bigSpeed -= 3
          throwBack.current = null
        }
        cards.set(item.id, f)
      }
      for (const [id, f] of cards)
        if (!list.some((i) => i.id === id) && (f.fall >= 1 || f.going !== 1)) {
          drop(f)
          cards.delete(id)
        }
    }
    eat.current = (id) => {
      const f = cards.get(id)
      if (f && f.going !== 1) f.going = 1
      stage.wake()
    }
    const point = (p: { x: number; y: number }) => v.set(p.x * half.x, p.y * half.y)
    const under = (p: { x: number; y: number }) => {
      point(p)
      return [...cards.values()].reverse().find((f) => f.going === 0 && Math.abs(v.x - f.at.x) < CARD[0] / 200 && Math.abs(v.y - f.at.y) < CARD[1] / 200)
    }
    stage.drag({
      start: (p) => {
        const f = under(p)
        if (!f) return false
        held = f
        grip.copy(f.at).sub(v)
        f.mesh.renderOrder = 5
        stage.host.style.cursor = "grabbing"
        return true
      },
      move: (p) => {
        if (!held) return
        point(p).add(grip)
        held.speed.copy(v).sub(held.at).multiplyScalar(18)
        held.at.copy(v)
      },
      end: () => {
        if (!held) return
        const f = held
        held = null
        f.mesh.renderOrder = 0
        stage.host.style.cursor = ""
        // Thrown towards it counts too.
        const soon = f.at.clone().addScaledVector(f.speed, 0.12)
        if (Math.min(f.at.distanceTo(shared.hole.value), soon.distanceTo(shared.hole.value)) < 1.75 * (narrow ? 0.75 : 1)) f.going = 1
      },
      hover: (p) => {
        stage.host.style.cursor = p && under(p) ? "grab" : ""
      },
    })
    void document.fonts.ready.then(() => {
      for (const f of cards.values()) paint(f)
      stage.wake()
    })
    return {
      resize: () => {
        half = { x: stage.width / 200, y: stage.height / 200 }
        narrow = stage.width < 620
        base = narrow ? 0.62 : 1
        uniforms.half_.value.set(half.x, half.y)
        back.scale.set(half.x * 2, half.y * 2, 1)
        shared.hole.value.set(narrow ? 0 : half.x * 0.36, narrow ? half.y - 1.85 : 0)
        camera.position.set(0, 0, half.y / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)))
        if (lastWidth !== stage.width) for (const f of cards.values()) home(now.current.items.indexOf(f.item), now.current.items.length, f.at)
        lastWidth = stage.width
      },
      frame: (dt, time) => {
        sync()
        const list = now.current.items
        const hole = shared.hole.value
        uniforms.time.value = stage.reduced ? 0 : time
        uniforms.flare.value *= stage.reduced ? 0 : Math.exp(-dt * 1.9)
        bigSpeed += ((1 - size) * 120 - bigSpeed * 9) * dt
        size = stage.reduced ? 1 : size + bigSpeed * dt
        shared.big.value = size * base
        for (const f of cards.values()) {
          const u = f.mesh.material.uniforms
          const i = list.findIndex((x) => x.id === f.item.id)
          if (f !== held && f.going !== 1) {
            home(Math.max(0, i), list.length, v)
            if (stage.reduced) f.at.copy(v)
            else {
              v.y += Math.sin(time * 0.9 + f.phase) * 0.035
              f.speed.addScaledVector(v.sub(f.at), 70 * dt).multiplyScalar(Math.exp(-dt * 11))
              f.at.addScaledVector(f.speed, dt)
            }
          }
          if (f.going === 1) {
            if (stage.reduced) f.fall = 1
            // It hangs on for a moment, and then it goes fast.
            else f.fall = Math.min(1, f.fall + dt * (0.35 + f.fall * 1.5))
            f.at.lerp(hole, stage.reduced ? 0 : 1 - Math.exp(-dt * 0.7))
            if (f.fall > 0.55) uniforms.flare.value = Math.min(1, uniforms.flare.value + dt * 3)
            if (f.fall >= 1 && !f.told) {
              f.told = true
              bigSpeed += 3.4
              f.mesh.visible = false
              now.current.onDelete(f.item)
              setLast(f.item)
            }
          } else if (f.going === -1) {
            f.fall = Math.max(0, f.fall - dt * (0.5 + f.fall * 1.6))
            if (f.fall === 0) f.going = 0
          }
          u.spot.value.copy(f.at)
          u.fall.value = f.fall
          u.tilt.value = f === held ? THREE.MathUtils.clamp(-f.speed.x * 0.01, -0.2, 0.2) : Math.sin(time * 0.7 + f.phase) * (stage.reduced ? 0 : 0.012)
          u.grow.value += ((f === held ? 1.06 : 1) * (narrow ? 0.9 : 1) - u.grow.value) * (1 - Math.exp(-dt * 14))
          if (f === held) f.speed.multiplyScalar(Math.exp(-dt * 8))
          const key = keys.current.get(f.item.id)
          if (key) key.style.transform = `translate(${((f.at.x + half.x) * 100 - CARD[0] / 2).toFixed(1)}px, ${((half.y - f.at.y) * 100 - CARD[1] / 2).toFixed(1)}px)`
        }
        return !stage.reduced
      },
    }
  }, { background: "#07050b", fov: 20 })

  React.useEffect(() => {
    now.current = { items, onDelete, color }
    stage.current?.wake()
  })
  return (
    <div data-slot="black-hole" data-state={state} className={cn("relative isolate h-[43rem] w-full overflow-hidden rounded-[2rem] bg-[#07050b] text-white sm:h-[32rem]", className)}>
      <div ref={host} className="absolute inset-0 select-none" />
      {children ? <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7">{children}</div> : null}
      <ul className={cn("m-0 list-none p-0", state === "failed" && "grid gap-2 p-6 pt-24")}>
        {items.map((item) => (
          <li key={item.id}>
            <button
              ref={(el) => void (el ? keys.current.set(item.id, el) : keys.current.delete(item.id))}
              type="button"
              onClick={() => (state === "failed" ? (onDelete(item), setLast(item)) : eat.current(item.id))}
              aria-label={`Delete ${item.name}`}
              className={state === "failed" ? "rounded-2xl bg-white/10 px-4 py-3" : "pointer-events-none absolute left-0 top-0 rounded-[1.25rem] outline-none focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white"}
              style={state === "failed" ? undefined : { width: CARD[0], height: CARD[1] }}
            >
              {state === "failed" ? `Delete ${item.name}` : null}
            </button>
          </li>
        ))}
      </ul>
      <div role="status" className="pointer-events-none absolute inset-x-0 bottom-0 flex min-h-20 items-center justify-end gap-4 p-5 text-[15px] sm:p-7">
        {last ? (
          <>
            <span className="min-w-0 truncate">{last.name} is gone.</span>
            {onUndo ? (
              <button
                type="button"
                onClick={() => {
                  throwBack.current = last.id
                  onUndo(last)
                  setLast(null)
                }}
                className="pointer-events-auto h-11 shrink-0 rounded-full bg-white px-5 font-semibold text-black outline-none transition-transform active:scale-95 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-white"
              >
                Bring it back
              </button>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  )
}
