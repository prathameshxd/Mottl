"use client"

import { loadPhotos, useReel } from "@/registry/cards/hooks/use-reel"
import { clamp, wrap, type Three } from "@/registry/cards/hooks/use-stage"
import { ReelFrame, type ReelProps } from "@/registry/cards/ui/reel-frame"

const [WIDE, HIGH] = [2.9, 3.6]
const PITCH = 2.78
const SLOTS = 7

/** A cushion: two sheets sewn together at the edge and blown up, with creases running in from the seam. */
function cushion(THREE: Three) {
  const [nx, ny] = [96, 112]
  const at: number[] = []
  const uv: number[] = []
  const index: number[] = []
  const noise = (t: number) => Math.sin(t * 1.0) * 0.5 + Math.sin(t * 2.3 + 1.3) * 0.32 + Math.sin(t * 4.1 + 0.4) * 0.18
  for (const side of [1, -1]) {
    const first = at.length / 3
    for (let j = 0; j <= ny; j++)
      for (let i = 0; i <= nx; i++) {
        // More points near the seam, where it bends most.
        const u = Math.sin(((i / nx) * 2 - 1) * (Math.PI / 2))
        const v = Math.sin(((j / ny) * 2 - 1) * (Math.PI / 2))
        // From a square to a square with round corners.
        const r = 0.86
        const k = Math.max(Math.abs(u), Math.abs(v))
        const l = Math.hypot(u, v) || 1
        const round = THREE.MathUtils.lerp(1, (k / l) * 1.16, Math.pow(Math.min(1, (Math.abs(u) * Math.abs(v)) ** 1.6), 1) * r)
        let x = u * round
        let y = v * round
        const inside = Math.max(0, (1 - Math.abs(u) ** 2.6) * (1 - Math.abs(v) ** 2.6))
        const seam = 1 - k
        const way = Math.abs(u) > Math.abs(v) ? y * 13 + Math.sign(u) * 5 : x * 11 + Math.sign(v) * 9
        const crease = noise(way) * Math.exp(-seam * 5.5) * Math.min(1, seam * 9)
        // Filling a cushion pulls its sides in.
        const waist = 1 - 0.045 * (1 - Math.min(1, Math.abs(u * v) * 1.2)) * k ** 4
        x *= waist
        y *= waist
        at.push((x * WIDE) / 2, (y * HIGH) / 2, side * (0.56 * inside ** 0.47 + crease * 0.075))
        uv.push(x * 0.5 + 0.5, y * 0.5 + 0.5)
      }
    for (let j = 0; j < ny; j++)
      for (let i = 0; i < nx; i++) {
        const a = first + j * (nx + 1) + i
        const [b, c, d] = [a + 1, a + nx + 1, a + nx + 2]
        if (side > 0) index.push(a, b, d, a, d, c)
        else index.push(a, d, b, a, c, d)
      }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3))
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(index)
  g.computeVertexNormals()
  return g
}

/** Pictures on fat cushions. Push the row and they squash into each other, then puff up again. */
export function Pillows({ background = "#f7b5d0", ink = "#3a0b1f", ...props }: ReelProps) {
  const reel = useReel(props, async (stage, reel) => {
    const { THREE, scene, camera, sun } = stage
    const photos = await loadPhotos(THREE, props.items, 768, 960)
    const shape = cushion(THREE)
    const slots = Array.from({ length: SLOTS }, (_, i) => {
      const layer = { value: 0 }
      const m = new THREE.MeshPhysicalMaterial({ roughness: 0.36, clearcoat: 0.55, clearcoatRoughness: 0.28, envMapIntensity: 0.9 })
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, { photos: { value: photos }, layer })
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vSpot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = vec3(uv, position.z);")
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform highp sampler2DArray photos; uniform float layer; varying vec3 vSpot;")
          .replace("#include <map_fragment>", "diffuseColor.rgb = texture(photos, vec3(vSpot.x, 1.0 - vSpot.y, layer)).rgb;")
          .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * 0.26;")
      }
      const mesh = new THREE.Mesh(shape, m)
      mesh.castShadow = mesh.receiveShadow = true
      const holder = new THREE.Group()
      holder.add(mesh)
      scene.add(holder)
      return { i, holder, mesh, layer, k: i - (SLOTS >> 1), x: (i - (SLOTS >> 1)) * PITCH, speed: 0, fat: 1, fatSpeed: 0, tilt: 0, tiltSpeed: 0, lift: 0 }
    })
    // A floor you can't see, only the shadow on it.
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity: 0.26 }))
    floor.rotation.x = -Math.PI / 2
    floor.position.y = -HIGH / 2 - 0.14
    floor.receiveShadow = true
    scene.add(floor)
    sun.position.set(-4, 9, 8)
    Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 6, bottom: -6, far: 34 })
    const caster = new THREE.Raycaster()
    let pull = 300
    let small = false
    reel.listen(stage, () => pull, (x, y) => {
      caster.setFromCamera(new THREE.Vector2(x, y), camera)
      const hit = caster.intersectObjects(slots.map((s) => s.mesh))[0]
      const s = slots.find((s) => s.mesh === hit?.object)
      if (!s) return 0
      const by = s.k - Math.round(reel.at)
      // A tap on the one in front only pokes it.
      if (!by) s.fatSpeed -= 5
      return by
    })
    const home = (k: number) => (k - reel.at) * PITCH
    return {
      resize: () => {
        small = camera.aspect < 0.95
        const w = small ? WIDE + 1.3 : 9.6
        camera.position.set(0, 1.1, stage.fit(w, 5.6))
        camera.lookAt(0, -0.32, 0)
        pull = (stage.width / Math.max(w, 5.6 * camera.aspect)) * PITCH
      },
      frame: (dt) => {
        let busy = reel.step(dt, stage.reduced)
        const mid = Math.round(reel.at)
        for (const s of slots) {
          // Whatever runs out on one side comes in on the other.
          while (s.k < mid - (SLOTS >> 1)) {
            s.k += SLOTS
            s.x = home(s.k) + 2
          }
          while (s.k > mid + (SLOTS >> 1)) {
            s.k -= SLOTS
            s.x = home(s.k) - 2
          }
          s.layer.value = wrap(s.k, props.items.length)
        }
        const row = [...slots].sort((a, b) => a.k - b.k)
        for (let n = 0; n < 2; n++) {
          const d = dt / 2
          for (const s of row) {
            const far = Math.abs(s.k - reel.at)
            const to = home(s.k)
            // The one in your hand follows at once, the others are pushed and arrive later.
            const stiff = 300 / (1 + far * 1.5)
            if (stage.reduced) {
              s.x = to
              s.speed = 0
            } else {
              s.speed += ((to - s.x) * stiff - s.speed * (2 * Math.sqrt(stiff) * 0.42)) * d
              s.x += s.speed * d
            }
          }
          row.forEach((s, i) => {
            const left = i ? s.x - row[i - 1].x : PITCH
            const right = i < row.length - 1 ? row[i + 1].x - s.x : PITCH
            const want = clamp(Math.min(left, right) / PITCH, 0.62, 1.1)
            s.fatSpeed += ((want - s.fat) * 420 - s.fatSpeed * 15) * d
            s.fat = stage.reduced ? 1 : s.fat + s.fatSpeed * d
            s.tiltSpeed += ((-s.speed * 0.035 - s.tilt) * 130 - s.tiltSpeed * 9) * d
            s.tilt = stage.reduced ? 0 : s.tilt + s.tiltSpeed * d
            if (Math.abs(s.speed) + Math.abs(s.fatSpeed) + Math.abs(s.tiltSpeed) > 0.006) busy = true
          })
        }
        for (const s of row) {
          const off = s.x / PITCH
          const near = Math.exp(-off * off * 1.6)
          s.holder.position.set(s.x * (small ? 1.06 : 1) + Math.sign(off) * (1 - near) * 0.28, 0, near * 0.95 - Math.abs(off) * 0.25)
          s.holder.rotation.set(-0.05, -clamp(off, -2.4, 2.4) * 0.16, s.tilt)
          const f = s.fat
          s.mesh.scale.set(f, 1 + (1 - f) * 0.24, 1 + (1 - f) * 1.5)
          s.mesh.position.y = ((1 - f) * 0.24 * HIGH) / 2
        }
        return busy
      },
      dispose: () => photos.dispose(),
    }
  }, 22)
  return <ReelFrame slot="pillows" {...props} reel={reel} background={background} ink={ink} />
}
