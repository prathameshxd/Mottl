"use client"

import type * as Rapier from "@dimforge/rapier3d-compat"
import * as React from "react"
import * as THREE from "three"

import { breakLines } from "@/registry/lab/hooks/headline"
import { loadPhysics, steps } from "@/registry/lab/hooks/physics"
import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface CrumbleTextProps {
  text: string
  /** The element around it. Use h1 when it is the headline of the page. */
  as?: "h1" | "h2" | "h3" | "p" | "div"
  font?: string
  weight?: number
  /** The paint, and what the letters are made of under it. */
  colors?: [string, string]
  background?: string
  className?: string
}

const TALL = 84
const DEEP = 0.24

interface Chunk {
  geometry: THREE.BufferGeometry
  hull: Float32Array
  /** Its middle, from the middle of the letter box. */
  at: THREE.Vector3
}
interface Glyph {
  chunks: Chunk[]
  step: number
  /** How far it goes under the line. */
  below: number
}

/** Draws a letter, scatters points in it, and gives every point the piece of the letter that is closest. */
function shatter(letter: string, font: string, weight: number): Glyph {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!
  const face = `${weight} ${TALL}px ${font}`
  c.font = face
  const m = c.measureText(letter)
  const pad = 4
  const left = Math.ceil(m.actualBoundingBoxLeft) + pad
  const up = Math.ceil(m.actualBoundingBoxAscent) + pad
  const w = left + Math.ceil(m.actualBoundingBoxRight) + pad
  const h = up + Math.ceil(m.actualBoundingBoxDescent) + pad
  const none = { chunks: [], step: m.width / TALL, below: 0 }
  if (w < pad * 2 + 2 || h < pad * 2 + 2) return none
  c.canvas.width = w
  c.canvas.height = h
  c.font = face
  c.filter = "blur(1px)"
  c.fillText(letter, left, up)
  const pixels = c.getImageData(0, 0, w, h).data
  const a = new Float32Array(w * h)
  const inside: number[] = []
  for (let i = 0; i < a.length; i++) if ((a[i] = (pixels[i * 4 + 3] / 255 - 0.5) * 3) > 0) inside.push(i)
  if (inside.length < 12) return none
  const seeds = Array.from({ length: THREE.MathUtils.clamp(Math.round(inside.length / 110), 4, 17) }, () => {
    const i = inside[(Math.random() * inside.length) | 0]
    return { x: i % w, y: (i / w) | 0 }
  })
  const nearest = (x: number, y: number) => seeds.reduce((b, s, i) => ((s.x - x) ** 2 + (s.y - y) ** 2 < (seeds[b].x - x) ** 2 + (seeds[b].y - y) ** 2 ? i : b), 0)
  // One round of evening out: big and small pieces, but no splinters.
  const sums = seeds.map(() => [0, 0, 0])
  for (const i of inside) {
    const s = sums[nearest(i % w, (i / w) | 0)]
    s[0] += i % w
    s[1] += (i / w) | 0
    s[2]++
  }
  sums.forEach(([x, y, n], i) => n && (seeds[i] = { x: x / n + Math.random() * 3 - 1.5, y: y / n + Math.random() * 3 - 1.5 }))

  const chunks: Chunk[] = []
  seeds.forEach((s, me) => {
    // How far a point is inside this piece. Crooked lines make it look broken and not cut.
    const fracture = (x: number, y: number) => {
      const [u, v] = [x + Math.sin(y * 0.55) * 0.9 + Math.sin(y * 1.7) * 0.35, y + Math.sin(x * 0.6) * 0.9 + Math.sin(x * 1.9) * 0.35]
      let d = 1e9
      seeds.forEach((o, i) => {
        if (i === me) return
        const gap = Math.hypot(o.x - s.x, o.y - s.y) || 1e-3
        d = Math.min(d, ((u - o.x) ** 2 + (v - o.y) ** 2 - (u - s.x) ** 2 - (v - s.y) ** 2) / (2 * gap))
      })
      return d
    }
    const f = new Float32Array(w * h)
    const cracked = new Uint8Array(w * h)
    let some = 0
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x
        const d = fracture(x, y)
        cracked[i] = d < a[i] ? 1 : 0
        f[i] = Math.min(d, a[i])
        if (f[i] > 0) some++
      }
    if (some < 5) return
    const pos: number[] = []
    const nor: number[] = []
    const raw: number[] = []
    const rim: number[] = []
    const slope = (g: (i: number) => number, i: number) => [g(i + 1) - g(i - 1), g(i + w) - g(i - w)]
    const point = (i: number, j: number) => {
      const t = f[i] / (f[i] - f[j])
      return [(i % w) + ((j % w) - (i % w)) * t, ((i / w) | 0) + (((j / w) | 0) - ((i / w) | 0)) * t]
    }
    for (let y = 1; y < h - 2; y++)
      for (let x = 1; x < w - 2; x++) {
        const i = y * w + x
        const q = [i, i + w, i + w + 1, i + 1]
        if (!q.some((k) => f[k] > 0)) continue
        const ring: number[][] = []
        const cut: { p: number[]; out: boolean; k: number }[] = []
        q.forEach((k, n) => {
          const next = q[(n + 1) % 4]
          if (f[k] > 0) ring.push([k % w, (k / w) | 0])
          if (f[k] > 0 !== f[next] > 0) {
            const p = f[k] > 0 ? point(k, next) : point(next, k)
            ring.push(p)
            cut.push({ p, out: f[k] > 0, k: f[k] > 0 ? next : k })
          }
        })
        for (let n = 1; n < ring.length - 1; n++)
          for (const z of [1, -1]) {
            for (const p of z > 0 ? [ring[0], ring[n], ring[n + 1]] : [ring[0], ring[n + 1], ring[n]]) {
              pos.push(p[0], p[1], z)
              nor.push(0, 0, z)
              raw.push(0)
            }
          }
        // The sides: painted where it was the outline, bare where it broke.
        cut.forEach((from, n) => {
          const to = cut[(n + 1) % cut.length]
          if (!from.out || to.out) return
          const bare = cracked[from.k] && cracked[to.k] ? 1 : 0
          const [gx, gy] = bare ? [(to.p[1] - from.p[1]) * 1, -(to.p[0] - from.p[0])] : slope((k) => a[k], from.k)
          let [nx, ny] = bare ? [gx, gy] : [-gx, -gy]
          // Must look away from the piece.
          const [ix, iy] = slope((k) => f[k], i)
          if (nx * ix + ny * iy > 0) [nx, ny] = [-nx, -ny]
          const l = Math.hypot(nx, ny) || 1
          rim.push(from.p[0], from.p[1])
          for (const [p, z] of [[from.p, 1], [from.p, -1], [to.p, 1], [to.p, 1], [from.p, -1], [to.p, -1]] as [number[], number][]) {
            pos.push(p[0], p[1], z)
            nor.push(nx / l, -ny / l, 0)
            raw.push(bare)
          }
        })
      }
    if (rim.length < 8) return
    // From pixels to letter heights, around the middle of the piece.
    let [cx, cy] = [0, 0]
    for (let i = 0; i < rim.length; i += 2) {
      cx += (rim[i] * 2) / rim.length
      cy += (rim[i + 1] * 2) / rim.length
    }
    for (let i = 0; i < pos.length; i += 3) {
      pos[i] = (pos[i] - cx) / TALL
      pos[i + 1] = (cy - pos[i + 1]) / TALL
      pos[i + 2] *= DEEP / 2
    }
    const hull: number[] = []
    for (let i = 0; i < rim.length; i += 2 * Math.max(1, Math.floor(rim.length / 48))) for (const z of [1, -1]) hull.push(((rim[i] - cx) / TALL) * 0.94, ((cy - rim[i + 1]) / TALL) * 0.94, (z * DEEP) / 2)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3))
    geometry.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3))
    geometry.setAttribute("raw", new THREE.Float32BufferAttribute(raw, 1))
    chunks.push({ geometry, hull: new Float32Array(hull), at: new THREE.Vector3((cx - left) / TALL, (up - cy) / TALL, 0) })
  })
  return { chunks, step: m.width / TALL, below: Math.max(0, m.actualBoundingBoxDescent / TALL) }
}

interface Piece {
  body: Rapier.RigidBody
  view: THREE.Mesh
  home: THREE.Vector3
  word: number
  loose: boolean
  /** On its way back: from where, and how far along. */
  from: THREE.Vector3
  turned: THREE.Quaternion
  back: number
  wait: number
}

/** A headline that breaks where you poke it, and puts itself back together. */
export function CrumbleText({ text, as: Tag = "div", font = "inherit", weight = 800, colors = ["#ff3f2e", "#ffe9cf"], background = "#8fd0ff", className }: CrumbleTextProps) {
  const latest = React.useRef(text)
  const say = React.useRef<(() => void) | null>(null)

  const { host, state } = useStage(async (stage) => {
    const R = await loadPhysics()
    const { scene, camera, sun } = stage
    const family = font === "inherit" ? getComputedStyle(stage.host).fontFamily : font
    await document.fonts.load(`${weight} 40px ${family}`).catch(() => undefined)
    const world = new R.World({ x: 0, y: -9.8, z: 0 })
    const slab = (x: number, y: number, z: number, a: number, b: number, d: number) => world.createCollider(R.ColliderDesc.cuboid(a, b, d).setTranslation(x, y, z).setFriction(0.8))
    slab(0, -0.5, 0, 30, 0.5, 30)
    let fence: Rapier.Collider[] = []
    const paint = new THREE.MeshPhysicalMaterial({ color: colors[0], roughness: 0.34, clearcoat: 0.7, clearcoatRoughness: 0.2 })
    paint.onBeforeCompile = (s) => {
      s.uniforms.bare = { value: new THREE.Color(colors[1]) }
      s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float raw; varying float vRaw; varying vec3 spot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRaw = raw; spot = position;")
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 bare; varying float vRaw; varying vec3 spot;\nfloat grit(vec3 p) { return fract(sin(dot(floor(p), vec3(12.98, 78.23, 37.71))) * 43758.5); }")
        .replace("#include <color_fragment>", "if (vRaw > 0.5) diffuseColor.rgb = bare * (0.84 + 0.1 * grit(spot * 70.0) + 0.08 * grit(spot * 28.0));")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = vRaw > 0.5 ? 0.95 : roughness;")
        .replace("#include <lights_physical_fragment>", "#include <lights_physical_fragment>\nif (vRaw > 0.5) material.clearcoat = 0.0;")
    }
    const floor = shadowFloor(0, 0.24)
    scene.add(floor)
    sun.position.set(-3, 8, 6)

    // Crumbs that fly off when something breaks.
    const crumbs = new THREE.InstancedMesh(new THREE.TetrahedronGeometry(0.03), new THREE.MeshStandardMaterial({ color: colors[1], roughness: 0.9 }), 90)
    crumbs.castShadow = true
    crumbs.frustumCulled = false
    scene.add(crumbs)
    const bits = Array.from({ length: 90 }, () => ({ p: new THREE.Vector3(0, -9, 0), v: new THREE.Vector3(), r: Math.random() * 9, life: 0 }))
    let next = 0

    const glyphs = new Map<string, Glyph>()
    const glyph = (l: string) => {
      if (!glyphs.has(l)) glyphs.set(l, shatter(l, family, weight))
      return glyphs.get(l)!
    }
    let pieces: Piece[] = []
    let size = { w: 1, h: 1 }
    let calm = 0
    const wide = (line: string) => [...line].reduce((n, l) => n + glyph(l).step, 0)
    let made = ""

    const build = () => {
      const lines = breakLines(latest.current, wide, camera.aspect, 0.92, 0.55, 0.75)
      size = { w: Math.max(...lines.map(wide)), h: lines.length * 0.92 }
      place()
      if (lines.join("|") === made) return
      made = lines.join("|")
      for (const p of pieces) {
        scene.remove(p.view)
        world.removeRigidBody(p.body)
      }
      pieces = []
      // Letters like g need room under the line.
      const deep = Math.max(0, ...[...lines[lines.length - 1]].map((l) => glyph(l).below))
      size.h += deep
      place()
      let word = 0
      lines.forEach((line, row) => {
        let x = -wide(line) / 2
        for (const l of line) {
          const g = glyph(l)
          for (const chunk of g.chunks) {
            const home = chunk.at.clone().add(new THREE.Vector3(x, (lines.length - 1 - row) * 0.92 + 0.012 + deep, 0))
            const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(home.x, home.y, home.z).setAngularDamping(0.6))
            const shape = R.ColliderDesc.convexHull(chunk.hull) ?? R.ColliderDesc.ball(0.08)
            world.createCollider(shape.setFriction(0.75).setRestitution(0.12).setDensity(1), body)
            const view = new THREE.Mesh(chunk.geometry, paint)
            view.castShadow = view.receiveShadow = true
            scene.add(view)
            // It begins as a heap and builds itself, so everyone sees what it can do.
            const from = new THREE.Vector3(home.x + (Math.random() - 0.5) * 1.1, 0.12, (Math.random() - 0.3) * 1.1)
            const turned = new THREE.Quaternion().setFromEuler(new THREE.Euler(1.57, Math.random() * 6, 0))
            pieces.push({ body, view, home, word, loose: false, from, turned, back: stage.reduced ? 1 : 0, wait: 0.35 + home.y * 0.8 + Math.random() * 0.35 + (home.x / size.w + 0.5) * 0.5 })
          }
          word++
          x += g.step
        }
      })
    }
    const place = () => {
      for (const f of fence) world.removeCollider(f, false)
      const side = Math.max(size.w / 2 + 0.25, ((size.h + 0.75) * camera.aspect) / 2 - 0.1)
      fence = [slab(-side - 0.5, 4, 0, 0.5, 9, 30), slab(side + 0.5, 4, 0, 0.5, 9, 30), slab(0, 4, -1.9, 30, 9, 0.5), slab(0, 4, 1.75, 30, 9, 0.5)]
      const y = size.h * 0.56
      camera.position.set(0, 0.3, 1).normalize().multiplyScalar(stage.fit(size.w + 0.55, size.h + 0.75) + 0.5)
      camera.position.y += y
      camera.lookAt(0, y, 0)
      const r = size.w / 2 + 1.4
      Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r })
      sun.shadow.camera.updateProjectionMatrix()
    }

    const free = (p: Piece) => {
      p.loose = true
      p.body.collider(0).setEnabled(true)
      p.body.setBodyType(R.RigidBodyType.Dynamic, true)
      const [q, r] = [p.view.position, p.view.quaternion]
      p.body.setTranslation(q, true)
      p.body.setRotation(r, true)
      p.body.setLinvel({ x: 0, y: 0, z: 0 }, true)
      p.body.setAngvel({ x: 0, y: 0, z: 0 }, true)
    }
    /** Knocks at a place: the letter there breaks, and pieces close by are thrown away. */
    const knock = (at: THREE.Vector3, word: number, push: THREE.Vector3, hard: number) => {
      calm = 0
      let broke = false
      for (const p of pieces) {
        const d = p.view.position.distanceTo(at)
        if (!p.loose && (p.word === word || d < 0.34)) {
          free(p)
          broke = true
        }
        if (!p.loose) continue
        const near = Math.exp(-d * 3.2) * hard * p.body.mass()
        if (near < 1e-4) continue
        const away = p.view.position.clone().sub(at).setLength(0.7).add(push)
        p.body.applyImpulse({ x: away.x * near, y: (away.y + 0.35) * near, z: away.z * near }, true)
        const s = near * 0.05
        p.body.applyTorqueImpulse({ x: (Math.random() - 0.5) * s, y: (Math.random() - 0.5) * s, z: (Math.random() - 0.5) * s }, true)
      }
      if (broke)
        for (let i = 0; i < 24; i++) {
          const b = bits[next++ % bits.length]
          b.p.copy(at).add(new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, 0.3).multiplyScalar(0.3))
          b.v.set((Math.random() - 0.5) * 2.6, Math.random() * 2.6, Math.random() * 2.2)
          b.life = 2.5
        }
      stage.wake()
    }
    const under = (p: { x: number; y: number }) => {
      const hit = stage.ray(p).intersectObjects(pieces.map((q) => q.view))[0]
      return hit && { at: hit.point, piece: pieces.find((q) => q.view === hit.object)! }
    }
    const last = new THREE.Vector3()
    let going = false
    stage.drag({
      move: (p) => {
        if (stage.reduced) return
        const hit = under(p)
        if (!hit) return void (going = false)
        const push = going ? hit.at.clone().sub(last).multiplyScalar(9).clampLength(0, 1.6) : new THREE.Vector3(0, 0, -0.6)
        push.z -= 0.25
        last.copy(hit.at)
        going = true
        knock(hit.at, hit.piece.word, push, 1.6)
      },
      end: (p, tap) => {
        going = false
        const hit = tap && !stage.reduced ? under(p) : null
        if (hit) knock(hit.at.add(new THREE.Vector3(0, 0, 0.12)), hit.piece.word, new THREE.Vector3(0, 0, -0.9), 4.2)
      },
      hover: (p) => (stage.host.style.cursor = p && under(p) ? "pointer" : ""),
    })

    const run = steps(world, undefined, 1 / 75)
    const straight = new THREE.Quaternion()
    const m = new THREE.Matrix4()
    const turn = new THREE.Quaternion()
    say.current = () => {
      made = ""
      build()
      stage.wake()
    }
    return {
      resize: build,
      frame: (dt) => {
        const loose = pieces.some((p) => p.loose)
        if (loose) {
          run(dt)
          calm += dt
          if (calm > 2.6)
            for (const p of pieces) {
              if (!p.loose) continue
              // Everything goes home, the lowest pieces first.
              p.loose = false
              p.from.copy(p.view.position)
              p.turned.copy(p.view.quaternion)
              p.back = 0
              p.wait = p.home.y * 0.75 + Math.random() * 0.3
              p.body.setBodyType(R.RigidBodyType.KinematicPositionBased, false)
              p.body.collider(0).setEnabled(false)
            }
        }
        let busy = loose
        for (const p of pieces) {
          if (p.loose) {
            p.view.position.copy(p.body.translation() as THREE.Vector3)
            p.view.quaternion.copy(p.body.rotation() as THREE.Quaternion)
            continue
          }
          if (p.back >= 1) {
            p.view.position.copy(p.home)
            p.view.quaternion.identity()
            continue
          }
          busy = true
          p.wait -= dt
          if (p.wait <= 0) p.back = Math.min(1, p.back + dt / 0.62)
          const t = p.back
          const go = t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2
          p.view.position.lerpVectors(p.from, p.home, go)
          p.view.position.y += Math.sin(go * Math.PI) * 0.22
          p.view.position.z += Math.sin(go * Math.PI) * 0.3
          p.view.quaternion.slerpQuaternions(p.turned, straight, Math.min(1, go * 1.15))
          if (p.back >= 1) {
            p.body.setTranslation(p.home, true)
            p.body.setRotation(straight, true)
            p.body.collider(0).setEnabled(true)
          }
        }
        bits.forEach((b, i) => {
          b.life -= dt
          if (b.life > 0) {
            busy = true
            b.v.y -= 9.8 * dt
            b.p.addScaledVector(b.v, dt)
            if (b.p.y < 0.02) {
              b.p.y = 0.02
              b.v.set(b.v.x * 0.5, -b.v.y * 0.25, b.v.z * 0.5)
            } else b.r += dt * 9
          }
          const s = Math.max(0, Math.min(1, b.life * 2))
          turn.setFromAxisAngle(b.v.lengthSq() ? new THREE.Vector3(0.6, 0.8, 0) : new THREE.Vector3(0, 1, 0), b.r)
          crumbs.setMatrixAt(i, m.compose(b.p, turn, new THREE.Vector3(s, s, s)))
        })
        crumbs.instanceMatrix.needsUpdate = true
        return busy
      },
      dispose: () => {
        say.current = null
        for (const g of glyphs.values()) for (const k of g.chunks) k.geometry.dispose()
        world.free()
      },
    }
  }, { background, fov: 24 })

  React.useEffect(() => {
    if (latest.current === text) return
    latest.current = text
    say.current?.()
  }, [text])

  return (
    <Tag data-slot="crumble-text" data-state={state} className={cn("relative isolate m-0 h-[24rem] w-full overflow-hidden rounded-[2rem] sm:h-[32rem]", className)} style={{ background }}>
      <span className={cn(state === "failed" ? "grid size-full place-items-center p-6 text-center text-6xl font-extrabold" : "sr-only")}>{text}</span>
      <span ref={host} aria-hidden="true" className="absolute inset-0 select-none" />
    </Tag>
  )
}
