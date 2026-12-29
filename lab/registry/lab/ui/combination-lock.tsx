"use client"

import * as React from "react"
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface CombinationLockProps {
  /** What the code is for, for screen readers. */
  label: string
  /** The digits, such as "0000". Its length is the number of rings. */
  value: string
  onValueChange: (value: string) => void
  /** Whether the code is right. Decide that on your server, not here. */
  open: boolean
  background?: string
  color?: string
  children?: React.ReactNode
  className?: string
}

const WIDE = 0.84
const RADIUS = 0.98
const TURN = (Math.PI * 2) / 10

/** The numbers, printed once around a ring. */
function print(font: string) {
  const c = Object.assign(document.createElement("canvas"), { width: 2560, height: 256 })
  const x = c.getContext("2d")!
  x.fillStyle = "#f3efe6"
  x.fillRect(0, 0, 2560, 256)
  x.textAlign = "center"
  x.font = `750 205px ${font}`
  for (let n = 0; n < 10; n++) {
    x.save()
    x.translate(n * 256 + 128, 128)
    x.rotate(-Math.PI / 2)
    x.fillStyle = "#16130f"
    x.fillText(String(n), 0, 73)
    x.restore()
    x.fillStyle = "rgb(0 0 0 / .16)"
    x.fillRect(n * 256 - 4, 0, 8, 256)
  }
  const map = new THREE.CanvasTexture(c)
  map.colorSpace = THREE.SRGBColorSpace
  map.wrapS = THREE.RepeatWrapping
  map.offset.x = 0.05
  map.anisotropy = 8
  return map
}

/** A padlock with rings you turn. When the code is right the shackle jumps up. */
export function CombinationLock({ label, value, onValueChange, open, background = "#ff5fa8", color = "#ffc21a", children, className }: CombinationLockProps) {
  const now = React.useRef({ value, onValueChange, open })
  const keys = React.useRef<(HTMLDivElement | null)[]>([])
  const count = value.length
  const set = (i: number, n: number) => {
    const v = now.current.value
    now.current.onValueChange(v.slice(0, i) + (((n % 10) + 10) % 10) + v.slice(i + 1))
  }
  const { host, stage, state } = useStage((stage) => {
    const { scene, camera, sun } = stage
    const wide = count * (WIDE + 0.07) + 0.85
    const lock = new THREE.Group()
    scene.add(lock)
    const floor = shadowFloor(-1.66, 0.3)
    scene.add(floor)
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 7, bottom: -5, far: 34 })
    sun.position.set(-4, 10, 7)
    const paint = new THREE.MeshPhysicalMaterial({ color, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, metalness: 0.1 })
    const steel = new THREE.MeshPhysicalMaterial({ color: "#eceef2", metalness: 1, roughness: 0.12 })
    const dark = new THREE.MeshStandardMaterial({ color: "#17120c", roughness: 0.8 })
    const add = (to: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material | THREE.Material[], x = 0, y = 0, z = 0) => {
      const one = new THREE.Mesh(g, m)
      one.position.set(x, y, z)
      one.castShadow = one.receiveShadow = true
      to.add(one)
      return one
    }
    // The body is two bars and two cheeks, so there is a real gap for the rings.
    const bar = (h: number, y: number) => add(lock, new RoundedBoxGeometry(wide, h, 1.42, 10, 0.24), paint, 0, y)
    bar(0.8, 1.16)
    bar(0.8, -1.16)
    for (const side of [-1, 1]) add(lock, new RoundedBoxGeometry(0.42, 3.12, 1.42, 10, 0.2), paint, side * (wide / 2 - 0.21), 0)
    add(lock, new THREE.BoxGeometry(wide - 0.4, 1.9, 0.4), dark, 0, 0, -0.5)

    const map = print(getComputedStyle(stage.host).fontFamily)
    const paper = new THREE.MeshPhysicalMaterial({ map, roughness: 0.36, clearcoat: 0.5, clearcoatRoughness: 0.25 })
    const outline = [[RADIUS - 0.09, -WIDE / 2], [RADIUS - 0.02, -WIDE / 2 + 0.02], [RADIUS, -WIDE / 2 + 0.07], [RADIUS, WIDE / 2 - 0.07], [RADIUS - 0.02, WIDE / 2 - 0.02], [RADIUS - 0.09, WIDE / 2]].map(([x, y]) => new THREE.Vector2(x, y))
    const rings = Array.from({ length: count }, (_, i) => {
      const ring = new THREE.Group()
      ring.position.set((i - (count - 1) / 2) * (WIDE + 0.07), 0, 0.02)
      const one = add(ring, new THREE.CylinderGeometry(RADIUS, RADIUS, WIDE - 0.14, 100, 1, true).rotateZ(-Math.PI / 2), paper)
      for (const side of [-1, 1]) add(ring, new THREE.LatheGeometry(side < 0 ? outline.slice(0, 3) : outline.slice(3), 100).rotateZ(-Math.PI / 2), steel)
      // Notches for the finger.
      for (let n = 0; n < 10; n++) {
        const a = (n + 0.5) * TURN
        add(ring, new THREE.CapsuleGeometry(0.028, WIDE - 0.2, 4, 8).rotateZ(Math.PI / 2), steel, 0, Math.sin(a) * RADIUS, Math.cos(a) * RADIUS)
      }
      ring.userData.ring = one.userData.ring = i
      lock.add(ring)
      return ring
    })
    // A window frame marks the row that counts.
    const mark = new THREE.MeshPhysicalMaterial({ color: "#ff2d2d", roughness: 0.3, clearcoat: 1 })
    for (const side of [-1, 1]) add(lock, new THREE.ConeGeometry(0.1, 0.17, 3).rotateZ((side * Math.PI) / 2), mark, side * (wide / 2 - 0.2), 0, 0.72)

    const legs = wide / 2 - 0.62
    const bow = new THREE.Group()
    class Arch extends THREE.Curve<THREE.Vector3> {
      getPoint(t: number, out = new THREE.Vector3()) {
        const down = 1.05
        const round = Math.PI * legs
        const all = down * 2 + round
        const d = t * all
        if (d < down) return out.set(0, d, 0)
        if (d > down + round) return out.set(legs * 2, all - d, 0)
        const a = Math.PI - (d - down) / legs
        return out.set(legs + Math.cos(a) * legs, down + Math.sin(a) * legs * 0.86, 0)
      }
    }
    add(bow, new THREE.TubeGeometry(new Arch(), 120, 0.25, 28), steel)
    for (const x of [0, legs * 2]) add(bow, new THREE.SphereGeometry(0.25, 24, 16), steel, x)
    lock.add(bow)

    const at = Array.from(value, Number)
    const speed = at.map(() => 0)
    let up = open ? 1 : 0
    let upSpeed = 0
    let hop = 0
    let hopSpeed = 0
    let tilt = 0
    let tiltSpeed = 0
    let was = now.current.open
    const look = new THREE.Vector2()
    const lookAt = new THREE.Vector2()
    let held = -1
    let from = 0
    let aim = 0
    let fast = 0
    let left = false
    const which = (p: { x: number; y: number }) => {
      const hit = stage.ray(p).intersectObjects(rings, true)[0]
      let o: THREE.Object3D | null = hit?.object ?? null
      while (o && o.userData.ring === undefined) o = o.parent
      return o ? (o.userData.ring as number) : -1
    }
    stage.drag({
      start: (p) => {
        held = which(p)
        if (held < 0) return false
        from = at[held]
        aim = from
        fast = 0
        left = p.x < 0
        stage.host.style.cursor = "grabbing"
        return true
      },
      move: (p) => {
        if (held < 0) return
        const next = from - p.dy / (stage.height * 0.09)
        fast = next - aim
        aim = next
      },
      end: (p, tap) => {
        stage.host.style.cursor = ""
        if (held < 0) return
        const i = held
        held = -1
        if (tap) {
          // A tap above the row goes back one, on it or below goes on one.
          const y = stage.pixel(rings[i].getWorldPosition(new THREE.Vector3())).y
          const py = ((1 - p.y) / 2) * stage.height
          set(i, Number(now.current.value[i]) + (py < y - stage.height * 0.03 ? -1 : 1))
        } else {
          const to = Math.round(aim + fast * 5)
          at[i] = aim
          set(i, to)
        }
      },
      hover: (p) => {
        lookAt.set(p?.x ?? 0, p?.y ?? 0)
        stage.host.style.cursor = p && which(p) >= 0 ? "grab" : ""
      },
    })
    const v = new THREE.Vector3()
    void document.fonts.ready.then(() => {
      const fresh = print(getComputedStyle(stage.host).fontFamily)
      paper.map?.dispose()
      paper.map = fresh
      stage.wake()
    })
    return {
      resize: () => {
        const back = stage.fit(wide + 0.9, 6.7)
        camera.position.set(0, 1.4, back)
        camera.lookAt(0, 1.24, 0)
      },
      frame: (dt) => {
        const { value, open } = now.current
        let busy = held >= 0
        if (open !== was) {
          was = open
          if (open) {
            upSpeed = 9
            hopSpeed = 4.2
            tiltSpeed = left ? 1.4 : -1.4
          } else hopSpeed = -2.4
        }
        rings.forEach((ring, i) => {
          if (held === i) {
            speed[i] = (aim - at[i]) / Math.max(dt, 0.001)
            at[i] = aim
          } else {
            // The shortest way round.
            const to = Number(value[i])
            const d = THREE.MathUtils.euclideanModulo(to - at[i] + 5, 10) - 5
            if (stage.reduced) at[i] = to
            else {
              speed[i] = THREE.MathUtils.clamp(speed[i], -30, 30) + (d * 240 - speed[i] * 19) * dt
              at[i] += speed[i] * dt
            }
            if (Math.abs(d) + Math.abs(speed[i]) > 0.004) busy = true
          }
          // Each click can be felt: the ring is quick between numbers and slow on them.
          const n = at[i]
          const soft = held === i ? n - Math.sin(n * Math.PI * 2) / (Math.PI * 2) / 1.6 : n
          ring.rotation.x = -soft * TURN
        })
        const want = open ? 1 : 0
        if (stage.reduced) {
          up = want
          hop = tilt = 0
        } else {
          upSpeed += ((want - up) * 170 - upSpeed * 10) * dt
          up += upSpeed * dt
          hopSpeed += (-hop * 150 - hopSpeed * 8) * dt
          hop += hopSpeed * dt
          tiltSpeed += (-tilt * 90 - tiltSpeed * 5) * dt
          tilt += tiltSpeed * dt
          if (Math.abs(want - up) + Math.abs(upSpeed) + Math.abs(hop) + Math.abs(hopSpeed) + Math.abs(tilt) + Math.abs(tiltSpeed) > 0.005) busy = true
        }
        look.lerp(lookAt, stage.reduced ? 1 : 1 - Math.exp(-dt * 6))
        if (look.distanceTo(lookAt) > 0.004) busy = true
        // It slides out first, and then swings round on its long leg.
        bow.position.set(-legs, 0.62 + Math.min(1.15, Math.max(-0.02, up)) * 0.72, -0.1)
        bow.rotation.y = -Math.max(0, up - 0.35) * 0.95
        lock.position.y = Math.max(0, hop)
        lock.rotation.set(-look.y * 0.12, -0.2 + look.x * 0.3 + tilt, tilt * 0.3)
        scene.updateMatrixWorld()
        camera.updateMatrixWorld()
        rings.forEach((ring, i) => {
          const el = keys.current[i]
          if (!el) return
          const a = stage.pixel(ring.getWorldPosition(v).add({ x: -WIDE / 2, y: RADIUS * 0.8, z: RADIUS } as THREE.Vector3))
          const b = stage.pixel(ring.getWorldPosition(v).add({ x: WIDE / 2, y: -RADIUS * 0.8, z: RADIUS } as THREE.Vector3))
          Object.assign(el.style, { left: `${a.x}px`, top: `${a.y}px`, width: `${b.x - a.x}px`, height: `${b.y - a.y}px` })
        })
        return busy
      },
      dispose: () => map.dispose(),
    }
  }, { background, fov: 22 })
  React.useEffect(() => {
    now.current = { value, onValueChange, open }
    stage.current?.wake()
  })
  return (
    <div role="group" aria-label={label} data-slot="combination-lock" data-state={state} className={cn("relative isolate h-[33rem] w-full overflow-hidden rounded-[2rem]", className)} style={{ background }}>
      <div ref={host} className="absolute inset-0 select-none text-3xl font-bold" />
      {Array.from(value, (n, i) => (
        <div
          key={i}
          ref={(el) => void (keys.current[i] = el)}
          role="spinbutton"
          tabIndex={0}
          aria-label={`Number ${i + 1} of ${count}`}
          aria-valuemin={0}
          aria-valuemax={9}
          aria-valuenow={Number(n)}
          onKeyDown={(e) => {
            const go = (to: number) => keys.current[to]?.focus({ preventScroll: true })
            if (/^\d$/.test(e.key)) {
              set(i, Number(e.key))
              go(i + 1)
            } else if (e.key === "ArrowUp") set(i, Number(n) + 1)
            else if (e.key === "ArrowDown") set(i, Number(n) - 1)
            else if (e.key === "ArrowRight") go(i + 1)
            else if (e.key === "ArrowLeft") go(i - 1)
            else return
            e.preventDefault()
          }}
          className="pointer-events-none absolute rounded-xl outline-none focus-visible:outline-4 focus-visible:outline-offset-1 focus-visible:outline-[#2b44ff]"
        />
      ))}
      {children ? <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7">{children}</div> : null}
    </div>
  )
}
