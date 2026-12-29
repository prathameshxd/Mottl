"use client"

import type * as Rapier from "@dimforge/rapier3d-compat"
import { Minus, Plus } from "lucide-react"
import * as React from "react"
import * as THREE from "three"

import { loadPhysics, steps } from "@/registry/lab/hooks/physics"
import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export type BasketShape =
  | { type: "ball"; radius: number }
  | { type: "box"; size: [number, number, number] }
  | { type: "can"; radius: number; height: number }
  | { type: "stick"; radius: number; length: number }

export interface BasketItem {
  id: string
  name: string
  /** Shown under the name, already formatted. */
  price?: string
  /** What it feels like to the physics. The basket is 4 wide, 2.6 deep and 1.7 tall. */
  shape: BasketShape
  /** What it looks like: any Three.js object, such as a loaded GLB, centred on 0. Without it you get the plain shape. */
  object?: () => THREE.Object3D
  color?: string
}

export interface BasketProps {
  items: BasketItem[]
  /** How many of each are in the basket. */
  value: Record<string, number>
  onValueChange: (value: Record<string, number>) => void
  /** The most you can take of one thing. */
  max?: number
  background?: string
  /** Shown over the picture, such as the total. */
  children?: React.ReactNode
  className?: string
}

const TOP = { x: 2, z: 1.3 }
const LOW = { x: 1.68, z: 1.02 }
const TALL = 1.7

/** A bent wire through some corners. */
function wire(points: [number, number, number][], thick: number, closed = false, bend = 0.22) {
  const v = points.map((p) => new THREE.Vector3(...p))
  const path = new THREE.CurvePath<THREE.Vector3>()
  const n = v.length
  const cut = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().add(b.clone().sub(a).setLength(Math.min(bend, a.distanceTo(b) / 2)))
  let from = closed ? cut(v[0], v[1]) : v[0]
  for (let i = 1; i < (closed ? n + 1 : n); i++) {
    const p = v[i % n]
    if (!closed && i === n - 1) {
      path.add(new THREE.LineCurve3(from, p))
      break
    }
    const before = cut(p, v[i - 1])
    const after = cut(p, v[(i + 1) % n])
    path.add(new THREE.LineCurve3(from, before))
    path.add(new THREE.QuadraticBezierCurve3(before, p, after))
    from = after
  }
  return new THREE.TubeGeometry(path, n * 14, thick, 8, closed)
}

function makeBasket() {
  const group = new THREE.Group()
  const chrome = new THREE.MeshStandardMaterial({ color: 0xe9ebef, metalness: 1, roughness: 0.16 })
  const add = (g: THREE.BufferGeometry, m: THREE.Material = chrome) => {
    const mesh = new THREE.Mesh(g, m)
    mesh.castShadow = true
    mesh.receiveShadow = true
    group.add(mesh)
    return mesh
  }
  const ring = (k: number, thick: number, out = 0) => {
    const x = THREE.MathUtils.lerp(LOW.x, TOP.x, k) + out
    const z = THREE.MathUtils.lerp(LOW.z, TOP.z, k) + out
    add(wire([[0, TALL * k, z], [x, TALL * k, z], [x, TALL * k, -z], [-x, TALL * k, -z], [-x, TALL * k, z]], thick, true, 0.34))
  }
  ring(1, 0.055, 0.02)
  ring(0.68, 0.026)
  ring(0.36, 0.026)
  ring(0.03, 0.04)
  const thin = 0.02
  for (let i = 0; i <= 12; i++) {
    const k = (i / 12) * 2 - 1
    const t = k * 0.86
    add(wire([[t * TOP.x, TALL, TOP.z], [t * LOW.x, 0, LOW.z], [t * LOW.x, 0, -LOW.z], [t * TOP.x, TALL, -TOP.z]], thin, false, 0.16))
  }
  for (let i = 0; i <= 7; i++) {
    const k = ((i / 7) * 2 - 1) * 0.8
    add(wire([[TOP.x, TALL, k * TOP.z], [LOW.x, 0.02, k * LOW.z], [-LOW.x, 0.02, k * LOW.z], [-TOP.x, TALL, k * TOP.z]], thin, false, 0.16))
  }
  // Two handles. The front one hangs down, out of the way.
  const grip = new THREE.MeshPhysicalMaterial({ color: 0xe5261f, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2 })
  const handles = [1, -1].map((side) => {
    const h = new THREE.Group()
    const bar = new THREE.Mesh(wire([[-1.15, 0, 0], [-0.95, 1.12, 0], [0.95, 1.12, 0], [1.15, 0, 0]], 0.042, false, 0.3), chrome)
    const hold = new THREE.Mesh(new THREE.CapsuleGeometry(0.105, 1.02, 8, 20), grip)
    hold.rotation.z = Math.PI / 2
    hold.position.y = 1.12
    for (const m of [bar, hold]) m.castShadow = true
    h.add(bar, hold)
    h.position.set(0, TALL, side * (TOP.z + 0.03))
    group.add(h)
    return h
  })
  return { group, handles }
}

function plain(item: BasketItem) {
  const s = item.shape
  const g =
    s.type === "ball" ? new THREE.SphereGeometry(s.radius, 40, 24)
    : s.type === "box" ? new THREE.BoxGeometry(...s.size)
    : s.type === "can" ? new THREE.CylinderGeometry(s.radius, s.radius, s.height, 48)
    : new THREE.CapsuleGeometry(s.radius, s.length - s.radius * 2, 12, 24)
  return new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: item.color ?? "#c99b6a", roughness: 0.6 }))
}

interface Thing {
  id: string
  body: Rapier.RigidBody
  view: THREE.Object3D
  /** Seconds since it was taken out, or -1 while it is in. */
  gone: number
  speed: number
}

/**
 * A wire shopping basket. What you add really falls in and piles up, and you
 * can pull it out again by hand.
 */
export function Basket({ items, value, onValueChange, max = 9, background = "#f6c6d3", children, className }: BasketProps) {
  const now = React.useRef({ items, value, onValueChange })
  const sync = React.useRef<(() => void) | null>(null)
  React.useEffect(() => {
    now.current = { items, value, onValueChange }
    sync.current?.()
  })

  const { host, state } = useStage(async (stage) => {
    const R = await loadPhysics()
    const { scene, camera, sun } = stage
    const world = new R.World({ x: 0, y: -17, z: 0 })
    const basket = makeBasket()
    scene.add(basket.group, shadowFloor(-0.03, 0.22))
    Object.assign(sun.shadow.camera, { left: -4.5, right: 4.5, top: 5, bottom: -4, far: 25 })

    // In group 1 the walls stop things. Something in your hand is in group 2 and passes through them.
    const inside = (0x0001 << 16) | 0x0001
    const free = (0x0002 << 16) | 0x0002
    const wall = (hx: number, hy: number, hz: number, x: number, y: number, z: number, rx = 0, rz = 0) => {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, 0, rz))
      world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setRotation(q).setFriction(0.5).setCollisionGroups(inside))
    }
    wall(3, 0.5, 3, 0, -0.46, 0)
    // The walls go on above the rim, so a full basket heaps up and doesn't spill.
    const leanX = Math.atan((TOP.x - LOW.x) / TALL)
    const leanZ = Math.atan((TOP.z - LOW.z) / TALL)
    for (const s of [1, -1]) {
      wall(0.5, 3, 3, s * (LOW.x + 0.5 + Math.sin(leanX) * 3), 2.9, 0, 0, -s * leanX)
      wall(3, 3, 0.5, 0, 2.9, s * (LOW.z + 0.5 + Math.sin(leanZ) * 3), s * leanZ, 0)
    }

    const things: Thing[] = []
    let first = true
    let queue: string[] = []
    let wait = 0

    const drop = (id: string, high = 4.6) => {
      const item = now.current.items.find((i) => i.id === id)
      if (!item) return
      const s = item.shape
      const spin = () => (Math.random() - 0.5) * 7
      const body = world.createRigidBody(
        R.RigidBodyDesc.dynamic()
          .setTranslation((Math.random() - 0.5) * 2, high, (Math.random() - 0.5) * 0.9)
          .setRotation(new THREE.Quaternion().setFromEuler(new THREE.Euler(spin(), spin(), spin())))
          .setLinvel(0, -3, 0).setAngvel({ x: spin(), y: spin(), z: spin() }).setAngularDamping(0.7).setCcdEnabled(true),
      )
      const c =
        s.type === "ball" ? R.ColliderDesc.ball(s.radius)
        : s.type === "box" ? R.ColliderDesc.roundCuboid(s.size[0] / 2 - 0.03, s.size[1] / 2 - 0.03, s.size[2] / 2 - 0.03, 0.03)
        : s.type === "can" ? R.ColliderDesc.roundCylinder(s.height / 2 - 0.03, s.radius - 0.03, 0.03)
        : R.ColliderDesc.capsule(s.length / 2 - s.radius, s.radius)
      world.createCollider(c.setRestitution(0.28).setFriction(0.55).setCollisionGroups(inside), body)
      const view = item.object?.() ?? plain(item)
      view.traverse((o) => {
        o.castShadow = o.receiveShadow = true
      })
      scene.add(view)
      const thing = { id, body, view, gone: -1, speed: 0 }
      view.userData.thing = thing
      things.push(thing)
    }

    const letGo = (t: Thing, push = true) => {
      t.gone = 0
      for (let i = 0; i < t.body.numColliders(); i++) t.body.collider(i).setCollisionGroups(free)
      if (push) {
        const p = t.body.translation()
        t.body.setLinvel({ x: p.x * 1.1 + (Math.random() - 0.5) * 2, y: 11, z: 2.5 }, true)
      }
    }

    let held: { t: Thing; to: THREE.Vector3; plane: THREE.Plane; by: THREE.Vector3 } | null = null
    sync.current = () => {
      const { value } = now.current
      for (const item of now.current.items) {
        const want = Math.max(0, value[item.id] ?? 0)
        const have = things.filter((t) => t.id === item.id && t.gone < 0)
        const coming = queue.filter((q) => q === item.id).length
        for (let n = have.length + coming; n < want; n++) queue.push(item.id)
        let extra = have.length + coming - want
        while (extra > 0 && queue.includes(item.id)) {
          queue.splice(queue.lastIndexOf(item.id), 1)
          extra--
        }
        // The highest one is the easiest to take out.
        have.sort((a, b) => b.body.translation().y - a.body.translation().y).slice(0, Math.max(0, extra)).forEach((t) => letGo(t))
      }
      if (first || stage.reduced) {
        // What was in it already lies still when you arrive.
        queue.forEach((id, i) => {
          drop(id, 1.2 + i * 0.75)
          for (let n = 0; n < 25; n++) world.step()
        })
        queue = []
        for (let n = 0; n < 500; n++) world.step()
        if (stage.reduced) for (const t of things.filter((t) => t.gone >= 0)) t.gone = 9
        first = false
      }
      stage.wake()
    }

    const views = () => things.filter((t) => t.gone < 0).map((t) => t.view)
    const under = (p: { x: number; y: number }): { t: Thing; at: THREE.Vector3 } | null => {
      const hit = stage.ray(p).intersectObjects(views(), true)[0]
      let o: THREE.Object3D | null = hit?.object ?? null
      while (o && !o.userData.thing) o = o.parent
      return o ? { t: o.userData.thing as Thing, at: hit.point } : null
    }
    stage.drag({
      start: (p) => {
        const hit = under(p)
        if (!hit) return
        const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(camera.getWorldDirection(new THREE.Vector3()).negate(), hit.at)
        const middle = hit.t.body.translation()
        held = { t: hit.t, to: new THREE.Vector3(middle.x, middle.y, middle.z), plane, by: new THREE.Vector3(middle.x, middle.y, middle.z).sub(hit.at) }
        stage.host.style.cursor = "grabbing"
        return true
      },
      move: (p) => {
        if (!held) return
        held.t.body.setGravityScale(0, true)
        for (let i = 0; i < held.t.body.numColliders(); i++) held.t.body.collider(i).setCollisionGroups(free)
        const at = stage.ray(p).ray.intersectPlane(held.plane, new THREE.Vector3())
        if (at) held.to.copy(at).add(held.by)
      },
      end: (_, tap) => {
        stage.host.style.cursor = ""
        if (!held || tap) return void (held = null)
        const { t } = held
        held = null
        t.body.setGravityScale(1, true)
        const p = t.body.translation()
        const out = Math.abs(p.x) > TOP.x || Math.abs(p.z) > TOP.z + 0.2 || p.y > TALL + 0.9
        if (out) {
          letGo(t, false)
          const { value, onValueChange } = now.current
          onValueChange({ ...value, [t.id]: Math.max(0, (value[t.id] ?? 0) - 1) })
        } else {
          const y = Math.max(p.y, TALL * 0.8)
          t.body.setTranslation({ x: THREE.MathUtils.clamp(p.x, -1.2, 1.2), y, z: THREE.MathUtils.clamp(p.z, -0.6, 0.6) }, true)
          for (let i = 0; i < t.body.numColliders(); i++) t.body.collider(i).setCollisionGroups(inside)
        }
      },
      hover: (p) => {
        stage.host.style.cursor = p && under(p) ? "grab" : ""
      },
    })

    // The basket itself gives a little when something lands in it.
    const give = { y: 0, v: 0, tilt: 0, w: 0 }
    const run = steps(world, () => {
      if (held) {
        const p = held.t.body.translation()
        held.t.body.setLinvel({ x: (held.to.x - p.x) * 16, y: (held.to.y - p.y) * 16, z: (held.to.z - p.z) * 16 }, true)
      }
    })
    sync.current()

    return {
      resize: () => {
        const d = stage.fit(5, 4.3)
        camera.position.set(0.16, 0.52, 0.84).normalize().multiplyScalar(d + 1.4)
        camera.position.y += 1
        camera.lookAt(0, 0.98, 0)
      },
      frame: (dt) => {
        wait -= dt
        if (queue.length && wait <= 0) {
          drop(queue.shift()!)
          wait = 0.13
        }
        run(dt)
        let moving = queue.length > 0 || held !== null
        for (const t of [...things]) {
          const v = t.body.linvel()
          const p = t.body.translation()
          if (t.gone < 0) {
            const hit = t.speed - v.y
            if (hit < -5 && p.y < 2) {
              give.v += hit * 0.018
              give.w += p.x * hit * 0.012
            }
            t.speed = v.y
            if (!t.body.isSleeping()) moving = true
          } else {
            t.gone += dt
            moving = true
            t.view.scale.setScalar(Math.max(0.001, 1 - Math.max(0, t.gone - 0.32) / 0.3))
            if (t.gone > 0.62) {
              scene.remove(t.view)
              world.removeRigidBody(t.body)
              things.splice(things.indexOf(t), 1)
              continue
            }
          }
          t.view.position.set(p.x, p.y + (t.gone < 0 && t !== held?.t ? give.y : 0), p.z)
          t.view.quaternion.copy(t.body.rotation())
        }
        give.v += (-give.y * 420 - give.v * 13) * dt
        give.y = Math.max(-0.12, give.y + give.v * dt)
        give.w += (-give.tilt * 160 - give.w * 5) * dt
        give.tilt += give.w * dt
        basket.group.position.y = give.y
        basket.handles.forEach((h, i) => {
          h.rotation.x = (i ? -0.8 : 2.35) + (i ? 1 : -1) * Math.min(0.5, Math.abs(give.tilt) * 1.6 + Math.abs(give.y) * 2.4)
          h.rotation.z = give.tilt * 0.12
        })
        return moving || Math.abs(give.v) + Math.abs(give.w) + Math.abs(give.tilt) > 0.02
      },
      dispose: () => {
        sync.current = null
        world.free()
      },
    }
  }, { background })

  const set = (id: string, by: number) => onValueChange({ ...value, [id]: Math.min(max, Math.max(0, (value[id] ?? 0) + by)) })

  return (
    <div data-slot="basket" data-state={state} className={cn("relative isolate flex w-full flex-col overflow-hidden rounded-[2rem] text-[#1a1113]", className)} style={{ background }}>
      <div ref={host} className="relative h-[24rem] select-none sm:h-[31rem]" />
      {children ? <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7">{children}</div> : null}
      <ul className="relative grid grid-cols-2 gap-2 p-3 pt-0 sm:grid-cols-3 sm:p-5 sm:pt-0">
        {items.map((item) => {
          const n = value[item.id] ?? 0
          return (
            <li key={item.id} className="flex min-w-0 flex-wrap items-center justify-end gap-1 rounded-2xl bg-white/85 p-1.5 pl-3.5 max-sm:pt-3">
              <span className="min-w-0 flex-1 leading-tight max-sm:basis-full">
                <span className="block truncate text-[15px] font-medium">{item.name}</span>
                {item.price ? <span className="text-[13px] text-[#1a1113]/65">{item.price}</span> : null}
              </span>
              {n > 0 ? (
                <>
                  <Step label={`Take out one ${item.name}`} onClick={() => set(item.id, -1)}><Minus /></Step>
                  <output aria-label={`${item.name} in the basket`} className="w-4 text-center text-[15px] font-semibold tabular-nums">{n}</output>
                </>
              ) : null}
              <Step solid label={`Add one ${item.name}`} disabled={n >= max} onClick={() => set(item.id, 1)}><Plus /></Step>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

function Step({ label, solid, className, ...props }: React.ComponentProps<"button"> & { label: string; solid?: boolean }) {
  return (
    <button
      type="button"
      aria-label={label}
      className={cn(
        "grid size-10 shrink-0 place-items-center rounded-xl outline-none transition-transform duration-150 active:scale-90 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-35 motion-reduce:transition-none pointer-coarse:size-11 [&_svg]:size-4",
        solid ? "bg-[#1a1113] text-white" : "hover:bg-black/5",
        className,
      )}
      {...props}
    />
  )
}
