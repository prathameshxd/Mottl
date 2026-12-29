"use client"

import * as React from "react"
import * as THREE from "three"

import { useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface ClothTicketProps {
  /** Printed over the top part. */
  image: string
  title: string
  lines?: string[]
  /** The big words on the part you tear off, such as a seat. */
  stub: string
  /** The small words next to them. */
  note?: string
  /** The cloth and the ink. */
  colors?: [string, string]
  background?: string
  /** Called once the stub is off. */
  onTear?: () => void
  /** The button that hangs up a new one. */
  again?: string
  className?: string
}

const NX = 32
const NY = 50
const GAP = 0.086
const W = NX * GAP
const H = NY * GAP
const N = (NX + 1) * (NY + 1)
const ROOM = N + 1600
/** The row of holes. */
const LINE = 36
const STEP = 1 / 120

/** A ticket of real cloth on a line. The stub tears off along the holes, thread by thread. */
export function ClothTicket({ image, title, lines = [], stub, note, colors = ["#ff4b33", "#1d0906"], background = "#3557ff", onTear, again = "New ticket", className }: ClothTicketProps) {
  const [torn, setTorn] = React.useState(false)
  const act = React.useRef<{ rip: () => void; hang: () => void } | null>(null)
  const tell = React.useRef(onTear)
  tell.current = onTear

  const { host, state } = useStage(async (stage) => {
    const { scene, camera, sun } = stage
    const family = getComputedStyle(stage.host).fontFamily
    const photo = new Image()
    photo.src = image
    await Promise.all([photo.decode(), document.fonts.load(`700 40px ${family}`).catch(() => undefined)])

    // The print.
    const c = document.createElement("canvas").getContext("2d")!
    const K = 380
    c.canvas.width = W * K
    c.canvas.height = H * K
    c.scale(K, K)
    const [cloth, ink] = colors
    const cut = LINE * GAP
    c.fillStyle = cloth
    c.fillRect(0, 0, W, H)
    const [px, py, pw, ph] = [0.16, 0.16, W - 0.32, 1.92]
    const k = Math.max(pw / photo.width, ph / photo.height)
    c.save()
    c.beginPath()
    c.rect(px, py, pw, ph)
    c.clip()
    c.filter = "grayscale(1) contrast(1.25)"
    c.globalCompositeOperation = "multiply"
    c.drawImage(photo, px + (pw - photo.width * k) / 2, py + (ph - photo.height * k) / 2, photo.width * k, photo.height * k)
    c.restore()
    c.fillStyle = ink
    const fitted = (words: string, size: number, weight: number, wide: number, x: number, y: number) => {
      c.font = `${weight} ${size}px ${family}`
      size *= Math.min(1, wide / c.measureText(words).width)
      c.font = `${weight} ${size}px ${family}`
      c.fillText(words, x, y)
    }
    c.letterSpacing = "-0.016px"
    fitted(title, 0.6, 700, pw, 0.15, 2.58)
    c.letterSpacing = "0px"
    lines.slice(0, 2).forEach((l, i) => fitted(l, 0.145, 500, pw, 0.17, 2.8 + i * 0.18))
    c.letterSpacing = "-0.016px"
    fitted(stub, 0.62, 700, pw, 0.15, cut + 0.72)
    c.letterSpacing = "0px"
    if (note) fitted(note, 0.145, 500, pw, 0.17, cut + 0.96)
    for (let x = GAP / 2; x < W; x += GAP) {
      c.beginPath()
      c.ellipse(x, cut, 0.02, 0.013, 0, 0, 7)
      c.fill()
    }
    const print = new THREE.CanvasTexture(c.canvas)
    print.colorSpace = THREE.SRGBColorSpace
    print.anisotropy = 8

    const geometry = new THREE.BufferGeometry()
    const pos = new Float32Array(ROOM * 3)
    const old = new Float32Array(ROOM * 3)
    const flat = new Float32Array(ROOM * 2)
    const uv = new Float32Array(ROOM * 2)
    const grip = new Uint8Array(ROOM)
    geometry.setAttribute("position", new THREE.BufferAttribute(pos, 3).setUsage(THREE.DynamicDrawUsage))
    geometry.setAttribute("uv", new THREE.BufferAttribute(uv, 2))
    geometry.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(ROOM * 3), 3))
    const material = new THREE.MeshPhysicalMaterial({ map: print, side: THREE.DoubleSide, roughness: 0.82, sheen: 0.5, sheenRoughness: 0.5, sheenColor: new THREE.Color(cloth), envMapIntensity: 0.8 })
    material.onBeforeCompile = (s) => {
      s.uniforms.plain = { value: new THREE.Color(cloth) }
      s.fragmentShader = s.fragmentShader
        .replace("#include <common>", "#include <common>\nuniform vec3 plain;")
        .replace("#include <map_fragment>", `
          #include <map_fragment>
          // The ink only shows faintly on the back. Over all of it lies the weave.
          if (!gl_FrontFacing) diffuseColor.rgb = mix(plain, diffuseColor.rgb, 0.16) * 0.9;
          vec2 w = vMapUv * vec2(${NX * 7}.0, ${NY * 7}.0);
          float soft = clamp(1.4 - max(fwidth(w.x), fwidth(w.y)) * 1.6, 0.0, 1.0);
          float over_ = mod(floor(w.x) + floor(w.y), 2.0);
          float thread = over_ > 0.5 ? sin(fract(w.x) * 3.1416) : sin(fract(w.y) * 3.1416);
          diffuseColor.rgb *= 1.0 - soft * 0.3 * (1.0 - thread);`)
    }
    const mesh = new THREE.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    mesh.frustumCulled = false
    scene.add(mesh)

    // Threads that still hold on across the tear.
    const threads = new THREE.BufferGeometry()
    const ends = new Float32Array(400 * 6)
    threads.setAttribute("position", new THREE.BufferAttribute(ends, 3))
    const strings = new THREE.LineSegments(threads, new THREE.LineBasicMaterial({ color: new THREE.Color(cloth).lerp(new THREE.Color("#fff"), 0.35) }))
    strings.frustumCulled = false
    scene.add(strings)

    // The line, the two pegs and the wall.
    const top = H / 2
    const wire = new THREE.CatmullRomCurve3([-9, -4, -0.9, 0.9, 4, 9].map((x) => new THREE.Vector3(x, top + 0.015 + (x * x) * 0.012, 0)))
    const rope = new THREE.Mesh(new THREE.TubeGeometry(wire, 120, 0.018, 10), new THREE.MeshStandardMaterial({ color: "#f5efe2", roughness: 0.8 }))
    rope.castShadow = true
    scene.add(rope)
    const wood = new THREE.MeshPhysicalMaterial({ color: "#ffd23f", roughness: 0.35, clearcoat: 0.6 })
    const steel = new THREE.MeshStandardMaterial({ color: "#d9d9de", metalness: 1, roughness: 0.25 })
    const hold = [5, NX - 5]
    for (const i of hold) {
      const peg = new THREE.Group()
      for (const s of [-1, 1]) {
        const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.42, 8, 16), wood)
        leg.position.set(0, 0.06, s * 0.05)
        leg.rotation.x = s * 0.09
        leg.scale.z = 0.6
        leg.castShadow = true
        peg.add(leg)
      }
      const spring = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 10, 24), steel)
      spring.rotation.y = Math.PI / 2
      spring.position.y = 0.06
      spring.scale.set(1.5, 1, 2.4)
      peg.add(spring)
      peg.position.set(-W / 2 + i * GAP, top + 0.02, 0)
      scene.add(peg)
    }
    const BACK = -0.75
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.26 }))
    wall.position.z = BACK
    wall.receiveShadow = true
    scene.add(wall)
    sun.position.set(-3, 5, 8)
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -6 })

    let count = 0
    let tris: number[] = []
    // a, b, stiffness; and the length each wants.
    let links = new Uint32Array(0)
    let long = new Float32Array(0)
    let firm = new Float32Array(0)
    let strands: [number, number, number][] = []
    let off = false
    const span = (a: number, b: number) => Math.hypot(flat[a * 2] - flat[b * 2], flat[a * 2 + 1] - flat[b * 2 + 1])

    /** How many threads still cross the row of holes. The last few give way by themselves. */
    let stitches = 0
    /** Finds every thread that the triangles still have in common. */
    const weave = () => {
      const seen = new Map<number, number>()
      const pairs: number[] = []
      const lengths: number[] = []
      const stiff: number[] = []
      const add = (a: number, b: number, s: number) => {
        pairs.push(a, b)
        lengths.push(span(a, b))
        stiff.push(s)
      }
      for (let t = 0; t < tris.length; t += 3)
        for (let e = 0; e < 3; e++) {
          const [a, b, o] = [tris[t + e], tris[t + ((e + 1) % 3)], tris[t + ((e + 2) % 3)]]
          const key = a < b ? a * ROOM + b : b * ROOM + a
          const other = seen.get(key)
          if (other === undefined) {
            seen.set(key, o)
            add(a, b, 1)
          } else add(o, other, 0.12)
        }
      // A point on the row of holes holds while it has cloth above and below it.
      const sides = new Uint8Array(count)
      for (let t = 0; t < tris.length; t += 3) {
        const [a, b, d] = [tris[t], tris[t + 1], tris[t + 2]]
        const side = (flat[a * 2 + 1] + flat[b * 2 + 1] + flat[d * 2 + 1]) / 3 < LINE * GAP ? 1 : 2
        for (const v of [a, b, d]) if (Math.abs(flat[v * 2 + 1] - LINE * GAP) < 0.01) sides[v] |= side
      }
      stitches = sides.reduce((n, s) => n + (s === 3 ? 1 : 0), 0)
      links = new Uint32Array(pairs)
      long = new Float32Array(lengths)
      firm = new Float32Array(stiff)
      geometry.setIndex(tris)
    }
    const hang = () => {
      count = N
      tris = []
      strands = []
      off = false
      grip.fill(0)
      pos.fill(0)
      for (let j = 0; j <= NY; j++)
        for (let i = 0; i <= NX; i++) {
          const n = j * (NX + 1) + i
          const [x, y] = [i * GAP, j * GAP]
          flat.set([x, y], n * 2)
          uv.set([x / W, 1 - y / H], n * 2)
          pos.set([x - W / 2, top - y, Math.sin(y * 1.5 + x) * 0.05 * (j / NY)], n * 3)
          if (i < NX && j < NY) {
            const [a, b, d, e] = [n, n + 1, n + NX + 1, n + NX + 2]
            // Every other square is cut the other way, so the cloth has no favourite direction.
            if ((i + j) % 2) tris.push(a, d, b, b, d, e)
            else tris.push(a, d, e, a, e, b)
          }
        }
      old.set(pos)
      for (const i of hold) for (const d of [-1, 0, 1]) grip[i + d] = 1
      geometry.attributes.uv.needsUpdate = true
      weave()
    }

    /** Cuts the cloth at one point, across the direction it is pulled in. */
    const split = (v: number, dx: number, dy: number) => {
      if (count >= ROOM) return false
      const mine: number[] = []
      let stays = 0
      for (let t = 0; t < tris.length; t += 3)
        for (let e = 0; e < 3; e++)
          if (tris[t + e] === v) {
            const [a, b, d] = [tris[t], tris[t + 1], tris[t + 2]]
            const x = (flat[a * 2] + flat[b * 2] + flat[d * 2]) / 3 - flat[v * 2]
            const y = (flat[a * 2 + 1] + flat[b * 2 + 1] + flat[d * 2 + 1]) / 3 - flat[v * 2 + 1]
            if (x * dx + y * dy > 0) mine.push(t + e)
            else stays++
          }
      if (!mine.length || !stays) return false
      const n = count++
      for (const m of mine) tris[m] = n
      pos.copyWithin(n * 3, v * 3, v * 3 + 3)
      old.copyWithin(n * 3, v * 3, v * 3 + 3)
      flat.copyWithin(n * 2, v * 2, v * 2 + 2)
      uv.copyWithin(n * 2, v * 2, v * 2 + 2)
      if (grip[v] === 2) grip[n] = 2
      if (strands.length < 400) strands.push([v, n, 0.16 + Math.random() * 0.22])
      return true
    }
    /** True when nothing connects the bottom edge to the pegs any more. */
    const loose = () => {
      const group = Array.from({ length: count }, (_, i) => i)
      const root = (i: number): number => {
        while (group[i] !== i) i = group[i] = group[group[i]]
        return i
      }
      for (let t = 0; t < tris.length; t += 3) {
        group[root(tris[t])] = root(tris[t + 1])
        group[root(tris[t + 1])] = root(tris[t + 2])
      }
      const pegs = new Set(hold.map(root))
      let free = 0
      for (let i = 0; i <= NX; i++) if (!pegs.has(root(NY * (NX + 1) + i))) free++
      return free > NX * 0.7
    }

    const hand = new THREE.Vector3()
    const pull = new THREE.Vector3()
    let held: { i: number; x: number; y: number; z: number }[] = []
    let ghost = -1
    const take = (at: THREE.Vector3, reach: number) => {
      held = []
      let best = -1
      let near = 0.5
      for (let i = 0; i < count; i++) {
        const d = Math.hypot(pos[i * 3] - at.x, pos[i * 3 + 1] - at.y)
        if (d < near) [near, best] = [d, i]
      }
      if (best < 0) return false
      for (let i = 0; i < count; i++)
        if (!grip[i] && span(i, best) < reach && Math.hypot(pos[i * 3] - pos[best * 3], pos[i * 3 + 1] - pos[best * 3 + 1]) < reach * 1.5) {
          grip[i] = 2
          held.push({ i, x: pos[i * 3] - at.x, y: pos[i * 3 + 1] - at.y, z: pos[i * 3 + 2] })
        }
      hand.copy(at)
      pull.copy(at)
      return held.length > 0
    }
    const drop = () => {
      for (let i = 0; i < count; i++) if (grip[i] === 2) grip[i] = 0
      held = []
    }

    let time = 0
    const step = () => {
      time += STEP
      if (ghost >= 0) {
        ghost += STEP
        // An unseen hand for people who use the keyboard: takes the corner and pulls it across.
        const t = Math.min(ghost, 1.7)
        pull.set(W / 2 - 0.15 - t * 2.3, -H / 2 + 0.1 - t * 1.5, 0.45)
        if (ghost > 4 || off) {
          ghost = -1
          drop()
        }
      }
      hand.lerp(pull, 0.16)
      const damp = 0.992
      const gust = 0.55 + 0.45 * Math.sin(time * 0.7)
      for (let i = 0; i < count; i++) {
        const o = i * 3
        if (grip[i] === 1) continue
        const [x, y, z] = [pos[o], pos[o + 1], pos[o + 2]]
        if (y < -7) continue
        pos[o] += (x - old[o]) * damp + Math.sin(time * 1.1 + y * 0.8) * 0.12 * STEP * STEP
        pos[o + 1] += (y - old[o + 1]) * damp - 7.5 * STEP * STEP
        pos[o + 2] += (z - old[o + 2]) * damp + (Math.sin(time * 1.9 + x * 1.4 + y * 1.1) * 0.8 * gust - z * 0.25) * STEP * STEP
        old[o] = x
        old[o + 1] = y
        old[o + 2] = z
      }
      for (const h of held) {
        // Copies made by a tear stay in the hand with the point they came from.
        const o = h.i * 3
        old[o] = pos[o] = hand.x + h.x
        old[o + 1] = pos[o + 1] = hand.y + h.y
        old[o + 2] = pos[o + 2] = hand.z + h.z
      }
      for (let turn = 0; turn < 11; turn++)
        for (let l = 0; l < long.length; l++) {
          const [a, b] = [links[l * 2], links[l * 2 + 1]]
          const [i, j] = [a * 3, b * 3]
          const [wa, wb] = [grip[a] ? 0 : 1, grip[b] ? 0 : 1]
          if (wa + wb === 0) continue
          const [x, y, z] = [pos[j] - pos[i], pos[j + 1] - pos[i + 1], pos[j + 2] - pos[i + 2]]
          const d = Math.sqrt(x * x + y * y + z * z) || 1e-6
          // The soft links only push, which keeps folds round without making a board of it.
          if (firm[l] < 1 && d > long[l]) continue
          const f = ((d - long[l]) / d / (wa + wb)) * firm[l]
          pos[i] += x * f * wa
          pos[i + 1] += y * f * wa
          pos[i + 2] += z * f * wa
          pos[j] -= x * f * wb
          pos[j + 1] -= y * f * wb
          pos[j + 2] -= z * f * wb
        }
      for (let i = 0; i < count; i++) if (pos[i * 3 + 2] < BACK + 0.04) pos[i * 3 + 2] = BACK + 0.04

      // The threads that are pulled too far give way, the worst first.
      if (!held.length && (!stitches || stitches > 9)) return
      const worst: { v: number; x: number; y: number; much: number }[] = []
      for (let l = 0; l < long.length; l++) {
        if (firm[l] < 1) continue
        const [a, b] = [links[l * 2], links[l * 2 + 1]]
        const d = Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2])
        const [ra, rb] = [Math.round(flat[a * 2 + 1] / GAP), Math.round(flat[b * 2 + 1] / GAP)]
        const holes = (ra === LINE && rb === LINE + 1) || (rb === LINE && ra === LINE + 1)
        const much = (d / long[l] - 1) / (holes ? 0.1 * Math.min(1, stitches / 14) - 0.02 : 0.95)
        if (much < 1) continue
        if (holes) worst.push({ v: ra === LINE ? a : b, x: 0, y: 1, much })
        else {
          const v = grip[a] ? b : a
          const o = v === a ? b : a
          if (!grip[v]) worst.push({ v, x: flat[o * 2] - flat[v * 2], y: flat[o * 2 + 1] - flat[v * 2 + 1], much })
        }
      }
      if (!worst.length) return
      worst.sort((a, b) => b.much - a.much)
      let cuts = 0
      const done = new Set<number>()
      for (const w of worst) {
        if (cuts >= 1) break
        if (done.has(w.v)) continue
        done.add(w.v)
        const before = count
        if (!split(w.v, w.x, w.y)) continue
        cuts++
        const h = held.find((q) => q.i === w.v)
        if (h) held.push({ ...h, i: before })
      }
      if (!cuts) return
      weave()
      if (!off && loose()) {
        off = true
        setTorn(true)
        tell.current?.()
      }
    }

    const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
    const spot = new THREE.Vector3()
    const point = (p: { x: number; y: number }) => stage.ray(p).ray.intersectPlane(plane, spot)
    stage.drag({
      start: (p) => {
        if (stage.reduced || ghost >= 0 || !point(p)) return false
        const got = take(spot, 0.2)
        stage.host.style.cursor = got ? "grabbing" : ""
        // On a phone the stub is held, and the rest lets the page scroll.
        return got && spot.y < top - LINE * GAP
      },
      move: (p) => {
        if (held.length && point(p)) pull.set(spot.x * 0.93, spot.y * 0.93, 0.45)
      },
      end: () => {
        if (ghost < 0) drop()
        stage.host.style.cursor = ""
      },
      hover: (p) => {
        const on = p && !stage.reduced && point(p) && Math.abs(spot.x) < W / 2 && spot.y < top && spot.y > (off ? top - LINE * GAP : -H / 2)
        stage.host.style.cursor = on ? "grab" : ""
      },
    })
    hang()
    act.current = {
      rip: () => {
        if (off || ghost >= 0) return
        if (stage.reduced) {
          // Straight to the end: the stub is simply gone.
          tris = tris.filter((_, i) => tris[Math.floor(i / 3) * 3] < LINE * (NX + 1) && tris[Math.floor(i / 3) * 3 + 2] <= LINE * (NX + 1) + NX)
          off = true
          weave()
          setTorn(true)
          tell.current?.()
        } else if (take(new THREE.Vector3(W / 2 - 0.15, -H / 2 + 0.15, 0), 0.24)) ghost = 0
        stage.wake()
      },
      hang: () => {
        drop()
        hang()
        // Swings a little, as it was only just hung up.
        if (!stage.reduced) for (let i = 0; i < N; i++) old[i * 3 + 2] -= (flat[i * 2 + 1] / H) * 0.018
        setTorn(false)
        stage.wake()
      },
    }
    let left = 0
    return {
      resize: () => {
        camera.position.set(0.25, -0.1, stage.fit(W + 0.75, H + 1.15))
        camera.lookAt(0, -0.06, 0)
      },
      frame: (dt) => {
        if (!stage.reduced) for (left = Math.min(left + dt, 0.034); left >= STEP; left -= STEP) step()
        geometry.attributes.position.needsUpdate = true
        geometry.computeVertexNormals()
        strands = strands.filter(([a, b, most]) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) < most)
        strands.forEach(([a, b], i) => {
          ends.set(pos.subarray(a * 3, a * 3 + 3), i * 6)
          ends.set(pos.subarray(b * 3, b * 3 + 3), i * 6 + 3)
        })
        threads.setDrawRange(0, strands.length * 2)
        threads.attributes.position.needsUpdate = true
        return !stage.reduced
      },
      dispose: () => (act.current = null),
    }
  }, { background, fov: 24 })

  const button = "absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-white px-5 py-3 text-[15px] font-semibold text-[#14142b] outline-none focus-visible:ring-4 focus-visible:ring-ring"
  return (
    <div role="group" aria-label={[title, ...lines, stub].join(", ")} data-slot="cloth-ticket" data-state={state} data-torn={torn} className={cn("relative isolate h-[36rem] w-full overflow-hidden rounded-[2rem] sm:h-[42rem]", className)} style={{ background }}>
      <div ref={host} aria-hidden="true" className="absolute inset-0 select-none" />
      {torn ? (
        <button type="button" className={button} onClick={() => act.current?.hang()}>{again}</button>
      ) : (
        <button type="button" className={cn(button, "not-focus-visible:sr-only")} onClick={() => act.current?.rip()}>Tear off the stub</button>
      )}
    </div>
  )
}
