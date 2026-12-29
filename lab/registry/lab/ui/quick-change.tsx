"use client"

import * as React from "react"
import * as THREE from "three"

import { empty, shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface QuickChangeOption {
  id: string
  name: string
  /** Shown under the name, such as what it is made of. */
  text?: string
  /** For the swatch. */
  color: string
  /** The colour of the room once this one is on. */
  background: string
  /** The cloth, and whatever else should wear it. */
  material: () => THREE.Material
}

/** A box with round corners that the cloth falls on. */
export interface SolidBox {
  at: [number, number, number]
  size: [number, number, number]
  round: number
  /** Leaning back, in radians. */
  lean?: number
}

export interface QuickChangeProps {
  /** What is being dressed, such as "Armchair". */
  label: string
  options: QuickChangeOption[]
  value: string
  onValueChange: (id: string) => void
  /** The product: any Three.js object standing on y = 0, such as a loaded GLB. About 2 to 3 units big. */
  object: () => THREE.Object3D
  /** Puts the material on the parts that should wear it. */
  dress: (object: THREE.Object3D, material: THREE.Material) => void
  /** The rough shape of the product, as boxes. This is what the cloth feels. */
  solid: SolidBox[]
  /** How wide the cloth is. */
  cloth?: number
  children?: React.ReactNode
  className?: string
}

const N = 46

/** A square of cloth: points on springs that can't be stretched. */
function makeCloth(wide: number, solids: SolidBox[]) {
  const count = N * N
  const gap = wide / (N - 1)
  const p = new Float32Array(count * 3)
  const was = new Float32Array(count * 3)
  const links: number[] = []
  const rest: number[] = []
  const soft: number[] = []
  const link = (a: number, b: number, long: number, give: number) => {
    links.push(a * 3, b * 3)
    rest.push(long)
    soft.push(give)
  }
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const i = y * N + x
      if (x < N - 1) link(i, i + 1, gap, 0.5)
      if (y < N - 1) link(i, i + N, gap, 0.5)
      if (x < N - 1 && y < N - 1) {
        link(i, i + N + 1, gap * Math.SQRT2, 0.22)
        link(i + 1, i + N, gap * Math.SQRT2, 0.22)
      }
      if (x < N - 2) link(i, i + 2, gap * 2, 0.06)
      if (y < N - 2) link(i, i + N * 2, gap * 2, 0.06)
    }
  const boxes = solids.map((b) => ({ ...b, c: Math.cos(b.lean ?? 0), s: Math.sin(b.lean ?? 0) }))
  const skin = 0.035
  const pins = new Map<number, THREE.Vector3>()

  return {
    p, pins,
    drop(height: number) {
      pins.clear()
      const turn = (Math.random() - 0.5) * 0.5 + 0.35
      for (let y = 0; y < N; y++)
        for (let x = 0; x < N; x++) {
          const i = (y * N + x) * 3
          const u = (x / (N - 1) - 0.5) * wide
          const v = (y / (N - 1) - 0.5) * wide
          p[i] = u * Math.cos(turn) - v * Math.sin(turn)
          p[i + 2] = u * Math.sin(turn) + v * Math.cos(turn) - 0.22
          // Held in the middle, so it arrives like a parachute.
          p[i + 1] = height - (u * u + v * v) * 0.1 + Math.sin(u * 3 + v) * 0.05 + Math.sin(v * 4) * 0.04
          was[i] = p[i]
          was[i + 1] = p[i + 1] + 0.04
          was[i + 2] = p[i + 2]
        }
    },
    /** One small step. Returns how fast the fastest point goes. */
    step(dt: number, grip: number) {
      const g = -15 * dt * dt
      let fast = 0
      for (let i = 0; i < p.length; i += 3) {
        const [vx, vy, vz] = [(p[i] - was[i]) * 0.991, (p[i + 1] - was[i + 1]) * 0.991, (p[i + 2] - was[i + 2]) * 0.991]
        was[i] = p[i]
        was[i + 1] = p[i + 1]
        was[i + 2] = p[i + 2]
        p[i] += vx
        p[i + 1] += vy + g
        p[i + 2] += vz
        fast = Math.max(fast, vx * vx + vy * vy + vz * vz)
      }
      for (let turn = 0; turn < 8; turn++) {
        for (let k = 0; k < rest.length; k++) {
          const a = links[k * 2]
          const b = links[k * 2 + 1]
          const x = p[b] - p[a]
          const y = p[b + 1] - p[a + 1]
          const z = p[b + 2] - p[a + 2]
          const d = Math.sqrt(x * x + y * y + z * z) || 1e-6
          // Only the long links resist being pushed together, and just a little: that makes folds.
          const f = ((d - rest[k]) / d) * soft[k]
          p[a] += x * f
          p[a + 1] += y * f
          p[a + 2] += z * f
          p[b] -= x * f
          p[b + 1] -= y * f
          p[b + 2] -= z * f
        }
        for (const [i, to] of pins) {
          p[i * 3] = to.x
          p[i * 3 + 1] = to.y
          p[i * 3 + 2] = to.z
        }
        // The springs may not pull it through the product, so that is checked as they go.
        if (turn % 2) collide(turn === 7 ? grip : 0)
      }
      return Math.sqrt(fast) / dt
    },
  }

  function collide(grip: number) {
      const rub = (i: number, k: number) => {
        was[i] += (p[i] - was[i]) * k
        was[i + 1] += (p[i + 1] - was[i + 1]) * k
        was[i + 2] += (p[i + 2] - was[i + 2]) * k
      }
      for (let i = 0; i < p.length; i += 3) {
        for (const b of boxes) {
          const x = p[i] - b.at[0]
          const y0 = p[i + 1] - b.at[1]
          const z0 = p[i + 2] - b.at[2]
          const y = y0 * b.c + z0 * b.s
          const z = -y0 * b.s + z0 * b.c
          const r = b.round
          const qx = Math.abs(x) - b.size[0] / 2 + r
          const qy = Math.abs(y) - b.size[1] / 2 + r
          const qz = Math.abs(z) - b.size[2] / 2 + r
          if (qx > r + skin || qy > r + skin || qz > r + skin) continue
          let nx = 0
          let ny = 0
          let nz = 0
          let d: number
          if (qx > 0 || qy > 0 || qz > 0) {
            const mx = Math.max(qx, 0)
            const my = Math.max(qy, 0)
            const mz = Math.max(qz, 0)
            const l = Math.sqrt(mx * mx + my * my + mz * mz)
            d = l - r
            nx = (mx / l) * Math.sign(x)
            ny = (my / l) * Math.sign(y)
            nz = (mz / l) * Math.sign(z)
          } else {
            const m = Math.max(qx, qy, qz)
            d = m - r
            if (m === qy) ny = Math.sign(y)
            else if (m === qx) nx = Math.sign(x)
            else nz = Math.sign(z)
          }
          if (d >= skin) continue
          const push = skin - d
          p[i] += nx * push
          p[i + 1] += (ny * b.c - nz * b.s) * push
          p[i + 2] += (ny * b.s + nz * b.c) * push
          rub(i, grip)
        }
        if (p[i + 1] < 0.02) {
          p[i + 1] = 0.02
          rub(i, grip)
        }
      }
  }
}

/**
 * Pick a finish and a cloth of it drops over the product. When it is whisked
 * away, the product wears it. Grab the cloth to pull it off yourself.
 */
export function QuickChange({ label, options, value, onValueChange, object, dress, solid, cloth = 5, children, className }: QuickChangeProps) {
  const current = options.find((o) => o.id === value) ?? options[0]
  const [worn, setWorn] = React.useState(current)
  const [first] = React.useState(current)
  const go = React.useRef<((option: QuickChangeOption) => void) | null>(null)
  const name = React.useId()

  const { host, state } = useStage((stage) => {
    const { scene, camera, sun } = stage
    const rig = new THREE.Group()
    const thing = object()
    thing.traverse((o) => {
      o.castShadow = o.receiveShadow = true
    })
    rig.add(thing)
    scene.add(rig, shadowFloor(0, 0.24))
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -4, far: 24 })
    const top = Math.max(...solid.map((b) => b.at[1] + b.size[1] / 2))

    const materials = new Map<string, THREE.Material>()
    const stuff = (o: QuickChangeOption) => {
      if (!materials.has(o.id)) materials.set(o.id, o.material())
      return materials.get(o.id)!
    }
    let on = current
    dress(thing, stuff(on))

    const sim = makeCloth(cloth, solid)
    const g = new THREE.PlaneGeometry(cloth, cloth, N - 1, N - 1)
    g.setAttribute("position", new THREE.BufferAttribute(sim.p, 3))
    const uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * cloth, uv.getY(i) * cloth)
    let sheet: THREE.Mesh | null = null
    let act: "none" | "fall" | "pull" = "none"
    let clock = 0
    let next: QuickChangeOption | null = null
    let hand: { plane: THREE.Plane; moved: boolean; way: THREE.Vector3 } | null = null
    const speed = new THREE.Vector3()

    const begin = (o: QuickChangeOption) => {
      on = o
      act = "fall"
      clock = 0
      sim.drop(top + 1.9)
      const m = stuff(o).clone()
      m.side = THREE.DoubleSide
      sheet = new THREE.Mesh(g, m)
      sheet.castShadow = sheet.receiveShadow = true
      sheet.frustumCulled = false
      rig.add(sheet)
    }
    const reveal = () => {
      dress(thing, stuff(on))
      setWorn(on)
    }
    const away = (way?: THREE.Vector3) => {
      reveal()
      act = "pull"
      clock = 0
      if (!sim.pins.size) {
        // Two hands take it at the top.
        const m = (N * N) / 2 + N / 2
        for (const o of [0, 1, N, N + 1, -3, 3]) sim.pins.set(m + o, new THREE.Vector3(sim.p[(m + o) * 3], sim.p[(m + o) * 3 + 1], sim.p[(m + o) * 3 + 2]))
      }
      speed.copy(way ?? new THREE.Vector3(1.6, 3.4, 0.9).applyAxisAngle(new THREE.Vector3(0, 1, 0), -rig.rotation.y))
    }
    go.current = (o) => {
      if (stage.reduced) {
        on = o
        reveal()
        stage.wake()
        return
      }
      if (act === "none") {
        if (o.id !== on.id) begin(o)
      } else next = o
      stage.wake()
    }

    let yaw = -0.5
    let yawTo = -0.5
    let from = 0
    stage.drag({
      start: (p) => {
        from = yawTo
        if (act !== "fall" || !sheet) return
        g.computeBoundingSphere()
        const hit = stage.ray(p).intersectObject(sheet)[0]
        if (!hit?.face) return
        const i = hit.face.a
        const at = rig.worldToLocal(hit.point.clone())
        for (const o of [0, 1, -1, N, -N]) {
          const j = i + o
          if (j >= 0 && j < N * N) sim.pins.set(j, new THREE.Vector3(sim.p[j * 3], sim.p[j * 3 + 1], sim.p[j * 3 + 2]))
        }
        hand = { plane: new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), hit.point), moved: false, way: at }
        return true
      },
      move: (p) => {
        if (!hand) return void (yawTo = from + p.dx * 0.009)
        const at = stage.ray(p).ray.intersectPlane(hand.plane, new THREE.Vector3())
        if (!at) return
        rig.worldToLocal(at)
        const by = at.clone().sub(hand.way)
        hand.way.copy(at)
        if (!hand.moved) reveal()
        hand.moved = true
        for (const v of sim.pins.values()) v.add(by)
        if (by.length() > 0.001) speed.copy(by)
      },
      end: () => {
        if (!hand) return
        const moved = hand.moved
        hand = null
        if (moved) away(speed.clone().setLength(4).add(new THREE.Vector3(0, 1.2, 0)))
        else sim.pins.clear()
      },
      hover: (p) => {
        stage.host.style.cursor = p ? "grab" : ""
      },
    })

    let left = 0
    return {
      resize: () => {
        camera.position.set(0, 1.75, stage.fit(3.1, 3.7) + 1)
        camera.lookAt(0, 0.9, 0)
      },
      frame: (dt) => {
        yaw += (yawTo - yaw) * (stage.reduced ? 1 : 1 - Math.exp(-dt * 10))
        rig.rotation.y = yaw
        if (act !== "none" && sheet) {
          clock += dt
          left = Math.min(left + dt, 0.05)
          const h = 1 / 110
          let fast = 0
          while (left >= h) {
            if (act === "pull" && !hand) {
              speed.multiplyScalar(1 + h * 3.2)
              for (const v of sim.pins.values()) v.addScaledVector(speed, h)
            }
            fast = sim.step(h, act === "pull" || hand ? 0.04 : 0.7)
            left -= h
          }
          g.attributes.position.needsUpdate = true
          g.computeVertexNormals()
          if (act === "fall" && !hand && (clock > 1.9 || (clock > 1.25 && fast < 0.6))) away()
          if (act === "pull" && clock > 1) {
            rig.remove(sheet)
            ;(sheet.material as THREE.Material).dispose()
            sheet = null
            act = "none"
            if (next && next.id !== on.id) begin(next)
            next = null
          }
        }
        return act !== "none" || Math.abs(yawTo - yaw) > 0.002
      },
      dispose: () => {
        go.current = null
        g.dispose()
        for (const m of materials.values()) empty(new THREE.Mesh(undefined, m))
      },
    }
  }, { background: worn.background })

  React.useEffect(() => go.current?.(current), [current, state])

  return (
    <div data-slot="quick-change" data-state={state} className={cn("relative isolate flex w-full flex-col overflow-hidden rounded-[2rem] text-[#17130f]", className)} style={{ background: first.background }}>
      <div ref={host} className="relative h-[31rem] select-none sm:h-[40rem]" />
      {children ? <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7">{children}</div> : null}
      <fieldset className="absolute inset-x-0 bottom-0 flex flex-wrap items-center gap-x-5 gap-y-3 px-5 pb-5 sm:px-7 sm:pb-7">
        <legend className="sr-only">{label}, finish</legend>
        <div className="flex gap-1">
          {options.map((o) => (
            <label key={o.id} className="group grid size-12 cursor-pointer place-items-center rounded-full">
              <input type="radio" name={name} value={o.id} checked={o.id === current.id} onChange={() => onValueChange(o.id)} className="peer sr-only" />
              <span className="sr-only">{o.name}</span>
              <span aria-hidden="true" style={{ background: o.color }} className="size-9 rounded-full shadow-[inset_0_0_0_1px_rgb(0_0_0/0.14)] outline-2 outline-offset-3 outline-transparent transition-[scale,outline-color] duration-300 ease-spring group-hover:scale-108 peer-checked:outline-current peer-focus-visible:ring-4 peer-focus-visible:ring-white motion-reduce:transition-none" />
            </label>
          ))}
        </div>
        <p aria-live="polite" className="text-[15px] leading-tight">
          <span className="block font-semibold">{current.name}</span>
          {current.text ? <span className="opacity-75">{current.text}</span> : null}
        </p>
      </fieldset>
    </div>
  )
}
