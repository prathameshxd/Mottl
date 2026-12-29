"use client"

import * as React from "react"
import * as THREE from "three"

import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface TakeApartPart {
  id: string
  name: string
  /** One or two sentences, shown when the part is picked. */
  text: string
  /** Any Three.js object, such as one mesh of a loaded GLB. The parts line up along its z axis, and the front faces +z. */
  object: () => THREE.Object3D
  /** Where it sits along the axis when the product is whole. */
  whole: number
  /** Where it sits when everything is apart. */
  apart: number
  /** Called on every frame, for parts that do something, such as an iris that closes. */
  update?: (object: THREE.Object3D, apart: number, time: number) => void
}

export interface TakeApartProps {
  /** What the product is, for screen readers and the slider. */
  label: string
  /** From the front to the back. */
  parts: TakeApartPart[]
  /** About how wide the product is across the axis. */
  size?: number
  background?: string
  /** The colour of the text and the slider. */
  ink?: string
  /** Shown at the top left, such as the name and the price. */
  children?: React.ReactNode
  className?: string
}

const ease = (t: number) => t * t * (3 - 2 * t)

/**
 * A product you can turn around and pull into its parts. Pick a part and it
 * steps out of the row and tells you what it does.
 */
export function TakeApart({ label, parts, size = 2, background = "#ff5c1c", ink = "#180b05", children, className }: TakeApartProps) {
  const [open, setOpen] = React.useState(0)
  const [picked, setPicked] = React.useState<string | null>(null)
  const now = React.useRef({ open, picked, parts })
  const names = React.useRef<(HTMLButtonElement | null)[]>([])
  const pick = (id: string | null) => {
    setPicked(id)
    if (id && now.current.open < 0.9) setOpen(1)
  }
  const pickRef = React.useRef(pick)

  const { host, stage, state } = useStage((stage) => {
    const { scene, camera, sun } = stage
    const rig = new THREE.Group()
    const turn = new THREE.Group()
    const lean = new THREE.Group()
    scene.add(lean.add(turn.add(rig)))
    const floor = shadowFloor(-size * 1.02, 0.28)
    scene.add(floor)
    Object.assign(sun.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, far: 30 })
    sun.position.set(-2, 11, 5)
    const all = now.current.parts.map((part) => {
      const holder = new THREE.Group()
      const view = part.object()
      view.traverse((o) => {
        const m = o as THREE.Mesh
        const glass = (m.material as THREE.MeshPhysicalMaterial | undefined)?.transmission
        o.castShadow = !glass
        o.receiveShadow = !glass
        o.userData.part = part.id
      })
      holder.add(view)
      rig.add(holder)
      return { part, view, holder, out: 0, spin: 0 }
    })
    const first = all[0].part
    const final = all[all.length - 1].part
    let at = now.current.open
    let speed = 0
    let yaw = 0
    let yawTo = 0
    let throwing = 0
    let nod = 0
    let from = 0
    let holding = false
    const v = new THREE.Vector3()

    stage.drag({
      start: () => {
        from = yaw
        holding = true
        throwing = 0
      },
      move: (p) => {
        const next = from + p.dx * 0.009
        throwing = next - yawTo
        yawTo = next
        nod = THREE.MathUtils.clamp(p.dy * 0.002, -0.3, 0.3)
      },
      end: (p, tap) => {
        holding = false
        nod = 0
        if (!tap) return void (yawTo += throwing * 6)
        const hit = stage.ray(p).intersectObject(rig, true)[0]
        const id = (hit?.object.userData.part as string) ?? null
        pickRef.current(id && id === now.current.picked ? null : id)
      },
      hover: (p) => {
        stage.host.style.cursor = !p ? "" : now.current.open > 0.3 && stage.ray(p).intersectObject(rig, true).length ? "pointer" : "grab"
      },
    })

    let nodAt = 0
    return {
      frame: (dt, time) => {
        const { open, picked } = now.current
        if (stage.reduced) {
          at = open
          speed = 0
          yaw = yawTo
        } else {
          // A soft spring, so letting go of the slider lets the parts swing into place.
          speed += ((open - at) * 90 - speed * 15) * dt
          at += speed * dt
          yaw += (yawTo - yaw) * (1 - Math.exp(-dt * (holding ? 22 : 7)))
        }
        nodAt += (nod - nodAt) * (1 - Math.exp(-dt * 8))
        const tall = camera.aspect < 0.95
        const k = Math.max(0, at)
        let busy = Math.abs(open - at) + Math.abs(speed) + Math.abs(yawTo - yaw) + Math.abs(nod - nodAt) > 0.002
        all.forEach((a, i) => {
          // The ends leave first and the middle follows.
          const edge = Math.abs(i / (all.length - 1) - 0.5) * 2
          const d = THREE.MathUtils.clamp(k * 1.35 - (1 - edge) * 0.35, 0, 1)
          const own = k > 1 ? k : ease(d)
          a.holder.position.z = THREE.MathUtils.lerp(a.part.whole, a.part.apart, own)
          const want = picked === a.part.id ? 1 : 0
          a.out = stage.reduced ? want : a.out + (want - a.out) * (1 - Math.exp(-dt * 9))
          if (Math.abs(want - a.out) > 0.002) busy = true
          a.holder.position.y = a.out * size * 0.3
          a.holder.scale.setScalar(1 + a.out * 0.16)
          if (want && !stage.reduced) {
            a.spin += dt * 0.7
            busy = true
          } else a.spin += (Math.round(a.spin / (Math.PI * 2)) * Math.PI * 2 - a.spin) * (1 - Math.exp(-dt * 6))
          if (Math.abs(a.spin % (Math.PI * 2)) > 0.004) busy = true
          a.view.rotation.z = a.spin
          a.part.update?.(a.view, k, time)
        })
        // Whole, it looks at you. Apart, it turns to the side to show the row.
        turn.rotation.y = -0.62 - k * (tall ? 0.36 : 0.4) + yaw
        lean.rotation.x = 0.2 + nodAt
        lean.rotation.z = tall ? k * 0.92 : k * 0.07
        const length = Math.abs(all[0].holder.position.z - all[all.length - 1].holder.position.z)
        const mid = (all[0].holder.position.z + all[all.length - 1].holder.position.z) / 2
        rig.position.z = -mid
        const side = Math.abs(Math.sin(turn.rotation.y))
        const reach = length * side
        const w = reach * Math.cos(lean.rotation.z) + size * 1.2
        const h = reach * Math.sin(lean.rotation.z) + size * 1.78
        const deep = length * Math.abs(Math.cos(turn.rotation.y)) * 0.5
        camera.position.set(0, 0.35, stage.fit(w, h) + size * 0.5 + deep)
        camera.lookAt(0, -size * (0.16 - Math.min(1, k) * 0.12), 0)
        floor.position.y = -size * 1.02 - k * (tall ? 5 : 0.25)
        scene.updateMatrixWorld()
        camera.updateMatrixWorld()
        let place = -99
        all.forEach((a, i) => {
          const el = names.current[i]
          if (!el) return
          a.holder.getWorldPosition(v)
          v.y -= size * (0.78 - a.out * 0.3)
          const p = stage.pixel(v)
          // Names stay under their part, and drop a line when they would touch.
          const near = p.x - place < 96
          place = near ? -99 : p.x
          el.style.transform = `translate(${p.x.toFixed(1)}px, ${(p.y + (near ? 30 : 0)).toFixed(1)}px) translateX(-50%)`
          el.style.opacity = String(tall ? 0 : THREE.MathUtils.clamp((at - 0.72) / 0.2, 0, 1) * THREE.MathUtils.clamp((side - 0.6) * 5, 0, 1))
          el.style.visibility = el.style.opacity === "0" ? "hidden" : ""
        })
        return busy || (first && final && now.current.parts.some((p) => p.update) && !stage.reduced && k > 0.05)
      },
    }
  }, { background, fov: 15 })

  React.useEffect(() => {
    now.current = { open, picked, parts }
    pickRef.current = pick
    stage.current?.wake()
  })

  const shown = parts.find((p) => p.id === picked)
  return (
    <div data-slot="take-apart" data-state={state} role="group" aria-label={label} className={cn("relative isolate flex w-full flex-col overflow-hidden rounded-[2rem]", className)} style={{ background, color: ink, "--ink": ink } as React.CSSProperties}>
      <div ref={host} className="relative h-[27rem] select-none sm:h-[34rem]">
        {parts.map((p, i) => (
          <button
            key={p.id}
            ref={(el) => void (names.current[i] = el)}
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            onClick={() => pick(picked === p.id ? null : p.id)}
            className={cn("absolute left-0 top-0 whitespace-nowrap rounded-full px-2.5 py-1 text-sm font-medium transition-colors", picked === p.id && "bg-[var(--ink)] text-white")}
            style={{ opacity: 0, visibility: "hidden" }}
          >
            {p.name}
          </button>
        ))}
      </div>
      {children ? <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7">{children}</div> : null}
      <div className="relative grid gap-x-10 gap-y-3 px-5 pb-5 sm:px-7 sm:pb-7 md:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] md:items-end">
        <p aria-live="polite" className="min-h-[4.6rem] max-w-[34rem] text-[15px] leading-snug sm:text-base">
          {shown ? <><strong className="font-semibold">{shown.name}.</strong> {shown.text}</> : open > 0.5 ? "Tap a part to see what it does." : "Pull the slider to take it apart. Drag it to turn it round."}
        </p>
        <div>
          <div className="flex flex-wrap gap-1 md:sr-only">
            {parts.map((p) => (
              <button key={p.id} type="button" aria-pressed={picked === p.id} onClick={() => pick(picked === p.id ? null : p.id)} className="min-h-11 rounded-full px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--ink)] aria-pressed:bg-[var(--ink)] aria-pressed:text-white">
                {p.name}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="sr-only">Pull {label} apart</span>
            <input
              type="range" min={0} max={100} value={Math.round(open * 100)}
              onChange={(e) => {
                const n = Number(e.target.value) / 100
                setOpen(n)
                if (n < 0.5) setPicked(null)
              }}
              style={{ "--at": `${open * 100}%` } as React.CSSProperties}
              className="h-12 w-full cursor-grab appearance-none bg-transparent outline-none active:cursor-grabbing [&::-moz-range-thumb]:size-9 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-0 [&::-moz-range-thumb]:bg-[var(--ink)] [&::-moz-range-track]:h-1.5 [&::-moz-range-track]:rounded-full [&::-moz-range-track]:bg-[color-mix(in_srgb,var(--ink)_28%,transparent)] [&::-webkit-slider-runnable-track]:h-1.5 [&::-webkit-slider-runnable-track]:rounded-full [&::-webkit-slider-runnable-track]:bg-[linear-gradient(90deg,var(--ink)_var(--at),color-mix(in_srgb,var(--ink)_28%,transparent)_var(--at))] [&::-webkit-slider-thumb]:-mt-[15px] [&::-webkit-slider-thumb]:size-9 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[var(--ink)] [&::-webkit-slider-thumb]:transition-transform active:[&::-webkit-slider-thumb]:scale-110 focus-visible:[&::-webkit-slider-thumb]:shadow-[0_0_0_4px_rgb(255_255_255/0.9)]"
            />
          </label>
        </div>
      </div>
    </div>
  )
}
