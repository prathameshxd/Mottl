"use client"

import type * as Rapier from "@dimforge/rapier3d-compat"
import * as React from "react"
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

import { loadPhysics, steps } from "@/registry/lab/hooks/physics"
import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface MarblePollOption {
  id: string
  name: string
  /** How many people picked it, without the person looking at it. */
  votes: number
  /** The colour of its marbles. */
  color: string
}

export interface MarblePollProps {
  question: string
  /** Two to four. */
  options: MarblePollOption[]
  /** What the person picked. The results stay hidden until then. */
  value: string | null
  onValueChange: (id: string) => void
  background?: string
  /** The colour of the text. */
  ink?: string
  className?: string
}

/** Shares of 100 that add up to exactly 100. */
function shares(votes: number[]) {
  const total = votes.reduce((a, b) => a + b, 0)
  if (!total) return votes.map(() => 0)
  const exact = votes.map((v) => (v / total) * 100)
  const all = exact.map(Math.floor)
  const order = exact.map((v, i) => [v - all[i], i]).sort((a, b) => b[0] - a[0])
  for (let i = 0, left = 100 - all.reduce((a, b) => a + b, 0); i < left; i++) all[order[i][1]]++
  return all
}

const R0 = 0.15
const DEEP = 0.72
const TALL = 3.5

/** A swirl of colour inside a glass marble. */
function swirl() {
  const c = document.createElement("canvas")
  c.width = 256
  c.height = 128
  const x = c.getContext("2d")!
  x.fillStyle = "#fff"
  x.fillRect(0, 0, 256, 128)
  for (let i = -1; i < 4; i++) {
    x.beginPath()
    x.moveTo(i * 85, 0)
    x.bezierCurveTo(i * 85 + 70, 40, i * 85 - 20, 90, i * 85 + 85, 128)
    x.lineTo(i * 85 + 118, 128)
    x.bezierCurveTo(i * 85 + 30, 90, i * 85 + 105, 40, i * 85 + 34, 0)
    x.fillStyle = "rgba(0,0,0,.3)"
    x.fill()
  }
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.wrapS = THREE.RepeatWrapping
  return t
}

interface Marble {
  body: Rapier.RigidBody
  tank: number
  own: boolean
  /** Seconds since it left its tank, or -1. */
  gone: number
}

/**
 * A poll you answer with a marble. Yours drops in first, then everybody
 * else's pour in after it: a hundred marbles, one for each per cent.
 */
export function MarblePoll({ question, options, value, onValueChange, background = "#15161a", ink = "#f7f5ef", className }: MarblePollProps) {
  const now = React.useRef({ options, value })
  const change = React.useRef<(() => void) | null>(null)
  const labels = React.useRef<(HTMLSpanElement | null)[]>([])
  const name = React.useId()
  const counts = options.map((o) => o.votes + (o.id === value ? 1 : 0))
  const total = counts.reduce((a, b) => a + b, 0)
  const parts = shares(counts)
  const many = options.length

  const { host, state } = useStage(async (stage) => {
    const R = await loadPhysics()
    const { scene, camera, sun } = stage
    const world = new R.World({ x: 0, y: -13, z: 0 })
    scene.add(shadowFloor(-0.09, 0.5))
    Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -4, far: 25 })
    sun.position.set(-3, 9, 7)

    const gap = 1.52
    const wide = 1.2
    const middle = (i: number) => (i - (many - 1) / 2) * gap
    // Glass is nearly nothing from the front and bright where it turns away from you.
    const pane = (side: THREE.Side) => new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, side,
      vertexShader: "varying vec3 n; varying vec3 v; varying vec3 p; void main() { p = position; n = normalMatrix * normal; vec4 m = modelViewMatrix * vec4(position, 1.0); v = -m.xyz; gl_Position = projectionMatrix * m; }",
      fragmentShader: "varying vec3 n; varying vec3 v; varying vec3 p; void main() { float f = 1.0 - abs(dot(normalize(n), normalize(v))); float edge = smoothstep(0.02, 0.5, f) * (1.0 - smoothstep(0.72, 1.0, f)); float d = p.x * 0.9 + p.y * 0.42; float sheen = smoothstep(0.1, 0.16, d) * smoothstep(0.62, 0.56, d) + 0.6 * smoothstep(0.7, 0.74, d) * smoothstep(0.86, 0.82, d); gl_FragColor = vec4(vec3(0.93, 0.97, 1.0), 0.035 + edge * 0.5 + sheen * 0.05 * step(f, 0.3)); }",
    })
    const glass = pane(THREE.FrontSide)
    const base = new THREE.MeshPhysicalMaterial({ color: "#dfe9ee", roughness: 0.02, transparent: true, opacity: 0.4, depthWrite: false, envMapIntensity: 1.5 })
    const lip = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.05, transparent: true, opacity: 0.55, envMapIntensity: 1.6 })
    const tanks = Array.from({ length: many }, (_, i) => {
      const g = new THREE.Group()
      const outer = new THREE.Mesh(new RoundedBoxGeometry(wide + 0.13, TALL + 0.1, DEEP + 0.13, 6, 0.1), glass)
      outer.position.y = TALL / 2
      outer.renderOrder = 3
      const back = new THREE.Mesh(outer.geometry, pane(THREE.BackSide))
      back.position.copy(outer.position)
      back.renderOrder = 1
      const foot = new THREE.Mesh(new RoundedBoxGeometry(wide + 0.12, 0.13, DEEP + 0.12, 4, 0.05), base)
      foot.position.y = -0.02
      foot.castShadow = true
      const s = new THREE.Shape()
      const box = (p: THREE.Path, w: number, h: number, r: number) => {
        p.moveTo(-w + r, -h)
        p.lineTo(w - r, -h).quadraticCurveTo(w, -h, w, -h + r)
        p.lineTo(w, h - r).quadraticCurveTo(w, h, w - r, h)
        p.lineTo(-w + r, h).quadraticCurveTo(-w, h, -w, h - r)
        p.lineTo(-w, -h + r).quadraticCurveTo(-w, -h, -w + r, -h)
      }
      box(s, wide / 2 + 0.075, DEEP / 2 + 0.075, 0.1)
      const hole = new THREE.Path()
      box(hole, wide / 2 + 0.015, DEEP / 2 + 0.015, 0.07)
      s.holes.push(hole)
      const rim = new THREE.Mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, curveSegments: 10 }), lip)
      rim.rotation.x = -Math.PI / 2
      rim.position.y = TALL + 0.02
      rim.renderOrder = 4
      g.add(outer, back, foot, rim)
      g.position.x = middle(i)
      scene.add(g)
      const wall = (hx: number, hy: number, hz: number, x: number, y: number, z: number) => world.createCollider(R.ColliderDesc.cuboid(hx, hy, hz).setTranslation(x, y, z).setFriction(0.15).setRestitution(0.25))
      wall(1, 0.5, 1, middle(i), -0.46, 0)
      for (const s of [1, -1]) {
        wall(0.2, TALL / 2 + 1, 1, middle(i) + s * (wide / 2 + 0.2), TALL / 2 + 1, 0)
        wall(1, TALL / 2 + 1, 0.2, middle(i), TALL / 2 + 1, s * (DEEP / 2 + 0.2))
      }
      return g
    })

    const room = 130
    const ball = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 28, 20), new THREE.MeshPhysicalMaterial({ map: swirl(), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 1.1 }), room)
    ball.castShadow = ball.receiveShadow = true
    ball.frustumCulled = false
    ball.count = 0
    ball.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(room * 3), 3)
    scene.add(ball)

    let marbles: Marble[] = []
    let queue: { tank: number; own: boolean }[] = []
    let wait = 0
    let voted: string | null = null
    const add = (tank: number, own: boolean, y = TALL + 1.3) => {
      const body = world.createRigidBody(R.RigidBodyDesc.dynamic().setTranslation(middle(tank) + (Math.random() - 0.5) * (own ? 0.05 : wide - 0.5), y, (Math.random() - 0.5) * 0.3).setLinvel(0, own ? -1 : -6, 0).setAngvel({ x: Math.random() * 9, y: 0, z: Math.random() * 9 }).setCcdEnabled(true).setLinearDamping(0.05))
      world.createCollider(R.ColliderDesc.ball(own ? R0 * 1.18 : R0 * (0.97 + Math.random() * 0.06)).setRestitution(0.42).setFriction(0.25), body)
      marbles.push({ body, tank, own, gone: -1 })
    }
    const settle = () => {
      let y = 0.3
      for (const q of queue) {
        add(q.tank, q.own, 0.4 + (y += 0.02))
        for (let i = 0; i < 6; i++) world.step()
      }
      queue = []
      for (let i = 0; i < 400; i++) world.step()
    }
    const throwOut = (m: Marble) => {
      m.gone = 0
      m.body.collider(0).setEnabled(false)
      m.body.setLinvel({ x: (Math.random() - 0.5) * 2, y: 15, z: 2.5 }, true)
    }
    let first = true
    change.current = () => {
      const { options, value } = now.current
      if (value === voted) return
      const parts = shares(options.map((o) => o.votes + (o.id === value ? 1 : 0)))
      const tank = options.findIndex((o) => o.id === value)
      for (const m of marbles) if (m.own && m.gone < 0) throwOut(m)
      queue = queue.filter((q) => !q.own)
      if (tank < 0) {
        queue = []
        for (const m of marbles) if (m.gone < 0) throwOut(m)
      } else {
        const rest: { tank: number; own: boolean }[] = []
        // Yours is one of the hundred.
        parts.forEach((n, i) => {
          const have = marbles.filter((m) => m.tank === i && m.gone < 0).length + queue.filter((q) => q.tank === i).length
          const want = n - (i === tank ? 1 : 0)
          for (let k = have; k < want; k++) rest.push({ tank: i, own: false })
          marbles.filter((m) => m.tank === i && m.gone < 0).sort((a, b) => b.body.translation().y - a.body.translation().y).slice(0, Math.max(0, have - want)).forEach(throwOut)
        })
        // Mixed, so the tanks race each other.
        for (let i = rest.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1))
          ;[rest[i], rest[j]] = [rest[j], rest[i]]
        }
        wait = voted ? 0 : 0.05
        queue = [{ tank, own: true }, ...queue, ...rest]
      }
      voted = value
      if (first || stage.reduced) settle()
      first = false
      stage.wake()
    }
    change.current()
    first = false

    const matrix = new THREE.Matrix4()
    const at = new THREE.Vector3()
    const turn = new THREE.Quaternion()
    const big = new THREE.Vector3()
    const tint = new THREE.Color()
    const level = Array.from({ length: many }, () => 0)
    const run = steps(world, undefined, 1 / 120)
    return {
      resize: () => {
        // The columns of words below line up with the tanks.
        const d = (many * gap) / camera.aspect / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))
        const need = stage.fit(0.1, TALL + 1.35)
        const back = Math.max(d, need)
        const w = back === d ? 100 : ((d / back) * 100)
        stage.host.parentElement?.style.setProperty("--columns", `${w}%`)
        camera.position.set(0, TALL * 0.5 + back * 0.14, back)
        camera.lookAt(0, TALL * 0.5 + 0.12, 0)
      },
      frame: (dt) => {
        wait -= dt
        while (queue.length && wait <= 0) {
          const q = queue.shift()!
          add(q.tank, q.own)
          wait += q.own ? 0.75 : 0.024
        }
        if (!queue.length) wait = 0
        run(dt)
        let moving = queue.length > 0
        for (const m of marbles) if (m.gone >= 0) m.gone += dt
        marbles = marbles.filter((m) => {
          if (m.gone < 0.7) return true
          world.removeRigidBody(m.body)
          return false
        })
        const tops = level.map(() => [] as number[])
        ball.count = Math.min(room, marbles.length)
        marbles.slice(0, room).forEach((m, i) => {
          const p = m.body.translation()
          const v = m.body.linvel()
          const size = (m.own ? R0 * 1.18 : R0) * (m.gone < 0 ? 1 : Math.max(0.001, 1 - m.gone / 0.7))
          matrix.compose(at.set(p.x, p.y, p.z), turn.copy(m.body.rotation() as THREE.Quaternion), big.setScalar(size))
          ball.setMatrixAt(i, matrix)
          ball.setColorAt(i, tint.set(m.own ? "#ffffff" : now.current.options[m.tank]?.color ?? "#fff"))
          if (m.gone < 0 && Math.abs(v.y) < 2.5) tops[m.tank].push(p.y)
          if (!m.body.isSleeping()) moving = true
        })
        ball.instanceMatrix.needsUpdate = true
        ball.instanceColor!.needsUpdate = true
        level.forEach((was, i) => {
          const high = tops[i].length ? Math.max(...tops[i]) + R0 : 0
          level[i] = stage.reduced ? high : was + (high - was) * (1 - Math.exp(-dt * 7))
          if (Math.abs(high - level[i]) > 0.01) moving = true
          const el = labels.current[i]
          if (el) {
            const p = stage.pixel(at.set(tanks[i].position.x, level[i] + 0.36, DEEP / 2))
            el.style.transform = `translate(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px) translate(-50%, -50%)`
          }
        })
        return moving
      },
      dispose: () => {
        change.current = null
        world.free()
      },
    }
  }, { background, fov: 13 })

  React.useEffect(() => {
    now.current = { options, value }
    change.current?.()
  })

  return (
    <fieldset data-slot="marble-poll" data-state={state} className={cn("relative isolate m-0 w-full min-w-0 overflow-hidden rounded-[2rem] border-0 px-3 pb-3 sm:px-6 sm:pb-6", className)} style={{ background, color: ink }}>
      <legend className="float-left w-full px-2 pt-5 text-2xl font-semibold leading-tight tracking-[-0.02em] sm:pt-7 sm:text-4xl">{question}</legend>
      <p role="status" className="clear-both px-2 pt-2 text-[15px] opacity-70">{value ? `${total.toLocaleString()} votes. The white marble is yours.` : "Drop in your marble to see what the others said."}</p>
      <div ref={host} className="relative h-[19rem] select-none sm:h-[31rem]">
        {options.map((o, i) => (
          <span key={o.id} ref={(el) => void (labels.current[i] = el)} aria-hidden="true" className={cn("pointer-events-none absolute left-0 top-0 z-10 text-xl font-semibold tabular-nums transition-opacity delay-500 duration-500 sm:text-2xl", value ? "opacity-100" : "opacity-0")} style={{ textShadow: `0 0 12px ${background}, 0 0 4px ${background}` }}>
            {parts[i]}%
          </span>
        ))}
        {/* The whole tank is the button for a pointer. The words below are the real control. */}
        <div aria-hidden="true" className="absolute inset-0 mx-auto grid" style={{ width: "var(--columns, 100%)", gridTemplateColumns: `repeat(${many}, 1fr)` }}>
          {options.map((o) => <button key={o.id} type="button" tabIndex={-1} onClick={() => onValueChange(o.id)} className="cursor-pointer" />)}
        </div>
      </div>
      <div className="relative mx-auto grid" style={{ width: "var(--columns, 100%)", gridTemplateColumns: `repeat(${many}, minmax(0, 1fr))` }}>
        {options.map((o, i) => (
          <label key={o.id} className="flex min-h-14 cursor-pointer items-center justify-center rounded-2xl px-1 text-center text-[15px] font-medium leading-tight transition-colors hover:bg-white/10 has-checked:bg-white has-checked:text-[#15161a] has-focus-visible:ring-2 has-focus-visible:ring-ring sm:text-lg">
            <input type="radio" name={name} checked={value === o.id} onChange={() => onValueChange(o.id)} className="sr-only" />
            {o.name}
            {value ? <span className="sr-only">, {parts[i]} per cent</span> : null}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
