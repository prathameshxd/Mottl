"use client"

import * as React from "react"
import * as THREE from "three"

import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface UnboxCardProps {
  /** Printed on the box. */
  name: string
  /** One fact for each wall, printed on the inside: front, right, back, left. */
  facts: { big: string; small: string }[]
  /** Makes the product. It should fit in a ball of radius 0.7 around its middle. */
  object: () => THREE.Object3D
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** The outside of the box, its print, and the inside. */
  colors?: [string, string, string]
  background?: string
  className?: string
  /** Sits under the box, such as a price and a button. */
  children?: React.ReactNode
}

const W = 1.9
const H = 1.95
const THIN = 0.05

/** A box that falls open like a flower. The product floats up, and the facts are printed inside. */
export function UnboxCard({ name, facts, object, open, onOpenChange, colors = ["#ff5a1f", "#fff1dc", "#fff1dc"], background = "#ffc9b0", className, children }: UnboxCardProps) {
  const [own, setOwn] = React.useState(false)
  const isOpen = open ?? own
  const now = React.useRef(isOpen)
  const toggle = React.useRef(() => {})
  toggle.current = () => {
    setOwn(!isOpen)
    onOpenChange?.(!isOpen)
  }

  const { host, stage: live, state } = useStage(async (stage) => {
    const { scene, camera, sun } = stage
    const family = getComputedStyle(stage.host).fontFamily
    await document.fonts.load(`700 40px ${family}`).catch(() => undefined)
    const [outside, ink, inside] = colors
    const paper = (draw: (c: CanvasRenderingContext2D) => void, h = H) => {
      const c = document.createElement("canvas").getContext("2d")!
      c.canvas.width = 768
      c.canvas.height = Math.round((768 * h) / W)
      const k = 768 / W
      c.setTransform(k, 0, 0, k, 384, c.canvas.height / 2)
      draw(c)
      const t = new THREE.CanvasTexture(c.canvas)
      t.colorSpace = THREE.SRGBColorSpace
      t.anisotropy = 8
      return new THREE.MeshPhysicalMaterial({ map: t, roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4, envMapIntensity: 0.7 })
    }
    const fitted = (c: CanvasRenderingContext2D, words: string, px: number, weight: number, wide: number, x: number, y: number) => {
      c.font = `${weight} ${px}px ${family}`
      const k = Math.min(1, wide / c.measureText(words).width)
      c.font = `${weight} ${px * k}px ${family}`
      c.fillText(words, x, y)
    }
    // Rings run round all four corners, as if the box made a sound.
    const outer = (k: number) =>
      paper((c) => {
        c.fillStyle = outside
        c.fillRect(-W, -W, W * 2, W * 2)
        c.strokeStyle = ink
        c.lineWidth = 0.055
        const mid = k % 2 ? W / 2 : -W / 2
        for (let r = 0.24; r < 2.6; r += 0.2) {
          c.beginPath()
          c.arc(mid, 0.42, r, 0, 7)
          c.stroke()
        }
        c.fillStyle = outside
        c.fillRect(-W, -H / 2, W * 2, 0.72)
        c.fillStyle = ink
        c.textAlign = "left"
        c.letterSpacing = "-0.02px"
        fitted(c, name, 0.56, 700, W - 0.3, -W / 2 + 0.14, -H / 2 + 0.53)
      })
    const board = new THREE.MeshPhysicalMaterial({ color: inside, roughness: 0.7 })
    const rig = new THREE.Group()
    scene.add(rig)
    const slab = (h: number, out: THREE.Material, in_: THREE.Material) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(W, h, THIN), [board, board, board, board, out, in_])
      m.position.y = h / 2
      m.castShadow = m.receiveShadow = true
      return m
    }
    // Each is turned so that it reads the right way up once it lies on the floor.
    const angles = [Math.PI, -Math.PI / 2, 0, Math.PI / 2]
    const walls = [0, 1, 2, 3].map((k) => {
      const side = new THREE.Group()
      side.rotation.y = (k * Math.PI) / 2
      const hinge = new THREE.Group()
      hinge.position.set(0, THIN / 2, W / 2 - THIN / 2)
      const fact = facts[k]
      hinge.add(
        slab(H, outer(k), paper((c) => {
          c.fillStyle = inside
          c.fillRect(-W, -W, W * 2, W * 2)
          if (!fact) return
          c.rotate(angles[k])
          // The product hovers in front of the far one, so its words sit higher.
          if (k === 2) c.translate(0, -0.42)
          c.fillStyle = outside
          c.textAlign = "center"
          c.letterSpacing = "-0.02px"
          fitted(c, fact.big, 0.72, 700, W - 0.36, 0, 0.13)
          c.letterSpacing = "0px"
          c.fillStyle = "#3a1408"
          fitted(c, fact.small, 0.2, 600, W - 0.4, 0, 0.46)
        })),
      )
      side.add(hinge)
      rig.add(side)
      return hinge
    })
    const top = paper((c) => {
      c.fillStyle = outside
      c.fillRect(-W, -W, W * 2, W * 2)
      c.strokeStyle = ink
      c.lineWidth = 0.055
      for (let r = 0.14; r < 0.85; r += 0.2) {
        c.beginPath()
        c.arc(0, 0, r, 0, 7)
        c.stroke()
      }
    }, W)
    const lid = new THREE.Group()
    lid.position.y = H
    const plate = slab(W, top, board)
    lid.add(plate)
    walls[2].add(lid)
    const floor = new THREE.Mesh(new THREE.BoxGeometry(W, THIN, W), board)
    floor.receiveShadow = true
    rig.add(floor, shadowFloor(-THIN / 2, 0.22))

    const thing = new THREE.Group()
    const product = object()
    product.traverse((o) => {
      if ((o as THREE.Mesh).isMesh) o.castShadow = o.receiveShadow = true
    })
    thing.add(product)
    rig.add(thing)
    sun.position.set(-3.5, 9, 4)
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6 })

    // 0 is shut and 1 is open. The lid goes first, then the walls, then the product comes up.
    const parts = [0.42, 0.52, 0.34, 0.6, 0, 0.5, 0.1].map((wait, i) => ({ at: now.current ? 1 : 0, v: 0, wait, back: [0.1, 0.18, 0.28, 0.24, 0.62, 0, 0.1][i], stiff: [70, 62, 66, 74, 90, 42, 24][i], drag: [6.5, 6, 6.5, 6.5, 11, 6.5, 9][i] }))
    let was = now.current
    let since = 9
    let yaw = 0
    let spin = 0
    let from = 0
    let held = false
    let over = false
    let time = 0
    stage.drag({
      start: () => {
        held = true
        from = yaw
      },
      move: (p) => {
        spin = (from + p.dx * 0.009 - yaw) * 20
        yaw = from + p.dx * 0.009
      },
      end: (_, tap) => {
        held = false
        if (tap) toggle.current()
      },
      hover: (p) => (over = !!p),
    })
    const eye = new THREE.Vector3()
    const place = () => {
      const k = parts[6].at
      const narrow = camera.aspect < 0.9
      eye.set(0, THREE.MathUtils.lerp(0.42, narrow ? 1.5 : 0.95, k), 1).normalize().multiplyScalar(THREE.MathUtils.lerp(stage.fit(3.5, 3.5), stage.fit(narrow ? 5.6 : 6.6, narrow ? 5.6 : 5), k))
      const y = THREE.MathUtils.lerp(H / 2, 0.35, k)
      camera.position.set(eye.x, eye.y + y, eye.z)
      camera.lookAt(0, y, 0)
    }
    return {
      resize: place,
      frame: (dt) => {
        if (was !== now.current) {
          was = now.current
          since = 0
        }
        since += dt
        time += dt
        const goal = now.current ? 1 : 0
        for (const p of parts) {
          if (stage.reduced) p.at = goal
          else if (since > (now.current ? p.wait : p.back))
            for (let i = 0; i < 2; i++) {
              p.v += ((goal - p.at) * p.stiff - p.v * p.drag) * (dt / 2)
              p.at += p.v * (dt / 2)
              // The table and the other walls are hard.
              if (p !== parts[5] && p !== parts[6] && (p.at > 1 || p.at < 0)) {
                p.at = THREE.MathUtils.clamp(p.at, 0, 1)
                p.v *= -0.3
              }
            }
        }
        // It lifts its lid a little when you point at it.
        const peek = over && !now.current && !stage.reduced ? 0.12 + Math.sin(time * 5) * 0.02 : 0
        walls.forEach((w, k) => (w.rotation.x = (parts[k].at * Math.PI) / 2))
        lid.rotation.x = -Math.PI / 2 + Math.max(peek * (1 - parts[4].at), parts[4].at) * (Math.PI / 2)
        const rise = parts[5].at
        const float = stage.reduced ? 0 : Math.sin(time * 1.6) * 0.05 * rise
        thing.position.y = 0.88 + rise * 0.24 + float
        thing.scale.setScalar(0.9 + rise * 0.5)
        if (!held) {
          spin *= Math.exp(-dt * 3)
          yaw += spin * dt
          // Comes back to the nearest side, open or shut.
          const rest = now.current ? Math.round(yaw / (Math.PI * 2)) * Math.PI * 2 : Math.round((yaw + 0.62) / (Math.PI / 2)) * (Math.PI / 2) - 0.62
          yaw += (rest - yaw) * (stage.reduced ? 1 : 1 - Math.exp(-dt * 3.2))
        }
        rig.rotation.y = yaw
        thing.rotation.y = stage.reduced ? 0.5 : 0.5 + time * 0.55 * Math.max(0, rise)
        place()
        return !stage.reduced && (now.current || over || held || parts.some((p) => Math.abs(p.v) > 0.002 || Math.abs(p.at - goal) > 0.001) || Math.abs(spin) > 0.01 || since < 1.6)
      },
    }
  }, { background, fov: 24 })
  React.useEffect(() => {
    now.current = isOpen
    live.current?.wake()
  }, [isOpen, live])

  return (
    <div data-slot="unbox-card" data-state={state} className={cn("relative isolate flex h-[34rem] w-full flex-col overflow-hidden rounded-[2rem] sm:h-[38rem]", className)} style={{ background }}>
      <button
        type="button"
        aria-expanded={isOpen}
        aria-label={`${name}, in its box`}
        onClick={(e) => e.detail === 0 && toggle.current()}
        className="relative block min-h-0 w-full flex-1 cursor-pointer outline-none focus-visible:ring-4 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span ref={host} aria-hidden="true" className="absolute inset-0 select-none" />
      </button>
      <ul className="sr-only" hidden={!isOpen}>
        {facts.map((f) => <li key={f.big + f.small}>{`${f.big} ${f.small}`}</li>)}
      </ul>
      {children ? <div className="relative flex items-end justify-between gap-4 p-6 sm:p-8">{children}</div> : null}
    </div>
  )
}
