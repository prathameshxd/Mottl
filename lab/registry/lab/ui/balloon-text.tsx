"use client"

import type * as Rapier from "@dimforge/rapier3d-compat"
import * as React from "react"
import * as THREE from "three"

import { loadPhysics, steps } from "@/registry/lab/hooks/physics"
import { empty, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface BalloonTextProps {
  /** Any words, in any script the font can draw. */
  text: string
  /** The element around it. Use h1 when it is the headline of the page. */
  as?: "h1" | "h2" | "h3" | "p" | "div"
  /** The foil. One colour, or several that take turns. */
  colors?: string[]
  /** Any font the page has loaded. Fat, round ones make the best balloons. */
  font?: string
  weight?: number
  background?: string
  className?: string
}

const TALL = 128

interface Shape {
  geometry: THREE.BufferGeometry
  /** Size in letter heights. */
  width: number
  height: number
  /** How far the letter moves the pen. */
  step: number
}

/**
 * Blows up one letter. The letter is drawn, then a rubber skin is stretched
 * over its outline and pressed out from the inside, the same sum a real
 * balloon solves. The front and the back meet in a puckered seam.
 */
function inflate(letter: string, font: string, weight: number): Shape | null {
  const pad = 6
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  const face = `${weight} ${TALL}px ${font}`
  c.font = face
  const m = c.measureText(letter)
  const left = Math.ceil(m.actualBoundingBoxLeft) + pad
  const up = Math.ceil(m.actualBoundingBoxAscent) + pad
  const W = left + Math.ceil(m.actualBoundingBoxRight) + pad
  const H = up + Math.ceil(m.actualBoundingBoxDescent) + pad
  if (W < pad * 2 + 2 || H < pad * 2 + 2) return null
  c.canvas.width = W
  c.canvas.height = H
  c.font = face
  // Rounds off the corners, as foil does.
  c.lineJoin = "round"
  c.lineWidth = 5
  c.filter = "blur(1.2px)"
  c.fillText(letter, left, up)
  c.strokeText(letter, left, up)
  const pixels = c.getImageData(0, 0, W, H).data
  const a = new Float32Array(W * H)
  for (let i = 0; i < a.length; i++) a[i] = pixels[i * 4 + 3] / 255 - 0.5
  const inside: number[] = []
  for (let i = 0; i < a.length; i++) if (a[i] > 0) inside.push(i)
  if (inside.length < 12) return null

  // The height of the skin: even pressure, held down at the outline.
  const u = new Float32Array(W * H)
  for (let turn = 0; turn < 260; turn++)
    for (const odd of [0, 1])
      for (const i of inside) if (((i % W) + ((i / W) | 0)) % 2 === odd) u[i] += 1.86 * ((u[i - 1] + u[i + 1] + u[i - W] + u[i + W] + 1) / 4 - u[i])

  // The nearest bit of outline to every point, for the puckers that run in from the seam.
  const near = new Int32Array(W * H).fill(-1)
  for (const i of inside) if (a[i - 1] <= 0 || a[i + 1] <= 0 || a[i - W] <= 0 || a[i + W] <= 0) near[i] = i
  const far = (i: number, j: number) => ((i % W) - (j % W)) ** 2 + (((i / W) | 0) - ((j / W) | 0)) ** 2
  for (const list of [inside, [...inside].reverse(), inside, [...inside].reverse()])
    for (const i of list)
      for (const o of [-1, 1, -W, W, -W - 1, -W + 1, W - 1, W + 1]) {
        const j = near[i + o]
        if (j >= 0 && (near[i] < 0 || far(i, j) < far(i, near[i]))) near[i] = j
      }
  // A smooth outline angle to put the puckers on, so they are the same on both sides.
  const wave = (i: number) => {
    const x = near[i] % W
    const y = (near[i] / W) | 0
    return Math.sin(x * 0.62 + Math.sin(y * 0.21) * 2.2) * Math.sin(y * 0.58 + Math.sin(x * 0.17) * 2.4)
  }

  const pos: number[] = []
  const index: number[] = []
  const key = new Map<string, number>()
  const vertex = (id: string, x: number, y: number, z: number) => {
    let n = key.get(id)
    if (n === undefined) {
      n = pos.length / 3
      pos.push((x - W / 2) / TALL, (H / 2 - y) / TALL, z / TALL)
      key.set(id, n)
    }
    return n
  }
  const lift = (i: number) => {
    const d = near[i] >= 0 ? Math.sqrt(far(i, near[i])) : 9
    return Math.sqrt(Math.max(0, u[i])) * 1.5 + wave(i) * 0.95 * Math.exp(-d / 7) * Math.min(1, d / 2.5)
  }
  const node = (i: number, s: number) => vertex(`${s}n${i}`, i % W, (i / W) | 0, s * Math.max(0.2, lift(i)))
  const edge = (i: number, j: number) => {
    const t = a[i] / (a[i] - a[j])
    const [x, y] = [i % W, (i / W) | 0]
    const [p, q] = i < j ? [i, j] : [j, i]
    return vertex(`e${p}-${q}`, x + ((j % W) - x) * t, y + (((j / W) | 0) - y) * t, 0)
  }
  // Walks over every square of the grid and cuts it along the outline.
  for (let y = 0; y < H - 1; y++)
    for (let x = 0; x < W - 1; x++) {
      const i = y * W + x
      const q = [i, i + W, i + W + 1, i + 1]
      if (!q.some((k) => a[k] > 0)) continue
      for (const s of [1, -1]) {
        const ring: number[] = []
        q.forEach((k, n) => {
          const next = q[(n + 1) % 4]
          if (a[k] > 0) ring.push(node(k, s))
          if (a[k] > 0 !== a[next] > 0) ring.push(a[k] > 0 ? edge(k, next) : edge(next, k))
        })
        for (let n = 1; n < ring.length - 1; n++) index.push(ring[0], ring[s > 0 ? n : n + 1], ring[s > 0 ? n + 1 : n])
      }
    }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
  geometry.setIndex(index)
  geometry.computeVertexNormals()
  return { geometry, width: (W - pad * 2) / TALL, height: (H - pad * 2) / TALL, step: m.width / TALL }
}

interface Letter {
  letter: string
  body: Rapier.RigidBody
  view: THREE.Mesh
  home: THREE.Vector3
  /** Which of the colours it has. */
  tint: number
  /** 0 is flat, 1 is full. */
  air: number
  puff: number
  wait: number
  mood: "in" | "off" | "bye"
  age: number
  phase: number
}

/**
 * A headline of foil balloons, in any font. They float, bump into each other
 * and drift back. Tap one and it lets go of its air and flies off.
 */
export function BalloonText({ text, as: Tag = "div", colors = ["#ff2d6f"], font = "inherit", weight = 800, background = "#c3b4ff", className }: BalloonTextProps) {
  const say = React.useRef<((text: string) => void) | null>(null)
  const latest = React.useRef(text)
  const paint = colors.join()
  const paints = React.useRef(colors)
  const recolour = React.useRef<(() => void) | null>(null)

  const { host, state } = useStage(async (stage) => {
    const R = await loadPhysics()
    const { scene, camera, sun } = stage
    const family = font === "inherit" ? getComputedStyle(stage.host).fontFamily : font
    await document.fonts.load(`${weight} 40px ${family}`).catch(() => undefined)
    const world = new R.World({ x: 0, y: 0, z: 0 })
    sun.castShadow = false
    sun.intensity = 0.7
    const foils = new Map<string, THREE.MeshPhysicalMaterial>()
    // The bit of its own light keeps the colour bright where the foil reflects a dark corner.
    const foil = (i: number) => {
      const color = paints.current[i % paints.current.length]
      if (!foils.has(color)) foils.set(color, new THREE.MeshPhysicalMaterial({ color, emissive: color, emissiveIntensity: 0.24, metalness: 1, roughness: 0.15, clearcoat: 0.35, clearcoatRoughness: 0.05, envMapIntensity: 2 }))
      return foils.get(color)!
    }
    recolour.current = () => {
      for (const l of letters) l.view.material = foil(l.tint)
      stage.wake()
    }
    const shapes = new Map<string, Shape | null>()
    const shape = (l: string) => {
      if (!shapes.has(l)) shapes.set(l, inflate(l, family, weight))
      return shapes.get(l)!
    }
    let letters: Letter[] = []
    let size = { w: 1, h: 1 }

    // The pointer pushes with an invisible ball.
    const finger = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 0, 50))
    world.createCollider(R.ColliderDesc.ball(0.26).setRestitution(0.2), finger)

    const layout = (words: string) => {
      const all = words.trim().split(/\s+/).filter(Boolean)
      const wide = (s: string) => [...s].reduce((n, l) => n + (shape(l)?.step ?? 0.3) * 0.98, 0)
      // Tries every way to break the line and keeps the one with the biggest letters.
      let best: { lines: string[]; scale: number } = { lines: [all.join(" ")], scale: 0 }
      for (let cuts = 0; cuts < 1 << Math.min(8, Math.max(0, all.length - 1)); cuts++) {
        const lines: string[] = []
        all.forEach((w, i) => {
          if (i && !((cuts >> (i - 1)) & 1)) lines[lines.length - 1] += ` ${w}`
          else lines.push(w)
        })
        const scale = Math.min(camera.aspect / (Math.max(0, ...lines.map(wide)) + 0.35), 1 / (lines.length * 0.98 + 0.42))
        // Of two that fit as well, the one with the most even lines.
        const score = scale - Math.max(0, ...lines.map(wide)) * 1e-3
        if (score > best.scale) best = { lines, scale: score }
      }
      size = { w: Math.max(0.6, ...best.lines.map(wide)) + 0.35, h: best.lines.length * 0.98 + 0.42 }
      const homes: { letter: string; at: THREE.Vector3 }[] = []
      best.lines.forEach((line, row) => {
        let x = -wide(line) / 2
        for (const l of line) {
          const s = shape(l)
          const step = (s?.step ?? 0.3) * 0.98
          if (s) homes.push({ letter: l, at: new THREE.Vector3(x + step / 2, ((best.lines.length - 1) / 2 - row) * 0.98, 0) })
          x += step
        }
      })
      return homes
    }

    const add = (letter: string, home: THREE.Vector3, wait: number, tint: number): Letter => {
      const s = shape(letter)!
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(home.x, home.y, home.z).setLinearDamping(1.6).setAngularDamping(1.8))
      world.createCollider(R.ColliderDesc.roundCuboid(Math.max(0.03, s.width / 2 - 0.13), Math.max(0.03, s.height / 2 - 0.13), 0.04, 0.09).setRestitution(0.7).setFriction(0.1).setDensity(1), body)
      const view = new THREE.Mesh(s.geometry, foil(tint))
      scene.add(view)
      return { letter, body, view, home, tint, air: 0, puff: 0, wait, mood: "in", age: 0, phase: Math.random() * 7 }
    }
    say.current = (words) => {
      const homes = layout(words)
      const spare = [...letters.filter((l) => l.mood === "in")]
      letters = letters.filter((l) => l.mood !== "in")
      let fresh = 0
      homes.forEach(({ letter, at }, i) => {
        // Letters that were there already float to their new place.
        const k = spare.findIndex((l) => l.letter === letter)
        if (k >= 0) {
          const [l] = spare.splice(k, 1)
          l.home = at
          l.tint = i
          l.view.material = foil(i)
          letters.push(l)
        } else letters.push(add(letter, at, fresh++ * 0.07, i))
      })
      for (const l of spare) {
        l.mood = "bye"
        l.age = 0
        letters.push(l)
      }
      place()
      stage.wake()
    }
    const place = () => {
      camera.position.set(0, 0, stage.fit(size.w, size.h) + 0.3)
      camera.lookAt(0, 0, 0)
    }

    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
    const spot = new THREE.Vector3()
    let resting = true
    const push = (p: { x: number; y: number } | null) => {
      if (!p || stage.reduced) {
        resting = true
        finger.setTranslation({ x: 0, y: 0, z: 50 }, true)
        return
      }
      if (!stage.ray(p).ray.intersectPlane(plane, spot)) return
      // A little in front, so letters are pressed back as well as aside.
      const to = { x: spot.x, y: spot.y, z: 0.17 }
      if (resting) finger.setTranslation(to, true)
      else finger.setNextKinematicTranslation(to)
      resting = false
    }
    const under = (p: { x: number; y: number }) => {
      const o = stage.ray(p).intersectObjects(letters.filter((l) => l.mood === "in").map((l) => l.view))[0]?.object
      return letters.find((l) => l.view === o)
    }
    stage.drag({
      move: push,
      end: (p, tap) => {
        push(null)
        const l = tap ? under(p) : null
        if (!l || stage.reduced) return
        l.mood = "off"
        l.age = 0
        l.body.collider(0).setEnabled(false)
        letters.push(add(l.letter, l.home, 0.75, l.tint))
      },
      hover: (p) => {
        push(p)
        stage.host.style.cursor = p && under(p) ? "pointer" : ""
      },
    })

    let time = 0
    const turn = new THREE.Quaternion()
    const lean = new THREE.Euler()
    const run = steps(world, () => {
      const h = world.timestep
      time += h
      for (const l of letters) {
        const p = l.body.translation()
        const m = l.body.mass()
        if (l.mood === "off") {
          // Out of its own neck, in a spiral, like every balloon ever let go.
          const way = l.phase + l.age * 13
          l.body.applyImpulse({ x: Math.cos(way) * 34 * m * h, y: (Math.sin(way) * 26 + 15) * m * h, z: 9 * m * h }, true)
          l.body.setAngvel({ x: 6, y: 9, z: 15 }, true)
          continue
        }
        const sway = Math.sin(time * 1.1 + l.phase) * 0.022
        const k = 26 * m * h
        l.body.applyImpulse({ x: (l.home.x - p.x) * k, y: (l.home.y + sway - p.y) * k, z: (l.home.z - p.z) * k }, true)
        // Turns back to face you.
        turn.copy(l.body.rotation() as THREE.Quaternion)
        lean.setFromQuaternion(turn)
        const w = l.body.angvel()
        const r = 20 * h
        l.body.setAngvel({ x: w.x + (Math.sin(time * 0.8 + l.phase) * 0.1 - lean.x) * r, y: w.y + (Math.sin(time * 0.67 + l.phase * 2) * 0.2 - lean.y) * r, z: w.z + (Math.sin(time * 0.9 + l.phase) * 0.05 - lean.z) * r }, true)
      }
    }, 1 / 75)

    say.current(latest.current)
    return {
      resize: () => say.current?.(latest.current),
      frame: (dt) => {
        if (!stage.reduced) run(dt)
        for (const l of [...letters]) {
          l.age += dt
          l.wait -= dt
          if (l.mood === "in" && l.wait <= 0) {
            // Air comes in with a small overshoot, then the skin settles.
            l.puff += ((1 - l.air) * 130 - l.puff * 11) * dt
            l.air = stage.reduced ? 1 : Math.max(0, l.air + l.puff * dt)
          } else if (l.mood !== "in") l.air = Math.max(0, l.air - dt * (l.mood === "off" ? 0.62 : 4.5))
          const p = l.body.translation()
          if (stage.reduced) l.view.position.copy(l.home)
          else {
            l.view.position.set(p.x, p.y, p.z)
            l.view.quaternion.copy(l.body.rotation())
          }
          const flat = 0.62 + 0.38 * l.air
          l.view.scale.set(l.air > 0.002 ? flat : 0, l.air > 0.002 ? flat : 0, Math.max(0.04, l.air ** 1.4))
          if (l.mood === "bye") l.view.scale.multiplyScalar(l.air)
          if (l.mood !== "in" && (l.air <= 0 || l.age > 1.5)) {
            scene.remove(l.view)
            world.removeRigidBody(l.body)
            letters.splice(letters.indexOf(l), 1)
          }
        }
        return !stage.reduced
      },
      dispose: () => {
        say.current = recolour.current = null
        for (const s of shapes.values()) s?.geometry.dispose()
        for (const m of foils.values()) empty(new THREE.Mesh(undefined, m))
        world.free()
      },
    }
  }, { background, fov: 24 })

  React.useEffect(() => {
    latest.current = text
    say.current?.(text)
  }, [text])
  React.useEffect(() => {
    paints.current = paint.split(",")
    recolour.current?.()
  }, [paint])

  return (
    <Tag data-slot="balloon-text" data-state={state} className={cn("relative isolate m-0 h-[24rem] w-full overflow-hidden rounded-[2rem] sm:h-[32rem]", className)} style={{ background }}>
      <span className={cn(state === "failed" ? "grid size-full place-items-center p-6 text-center text-6xl font-extrabold" : "sr-only")}>{text}</span>
      <div ref={host} className="absolute inset-0 select-none" />
    </Tag>
  )
}
