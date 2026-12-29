"use client"

import * as THREE from "three"

import { CarouselFrame, type CarouselProps, loadPhotos, useReel, wrap } from "@/registry/lab/hooks/use-carousel"
import { useStage } from "@/registry/lab/hooks/use-stage"

type Point = [number, number]
const PIECES = 90

/** Breaks a rectangle into pieces the way glass breaks: small near the middle, large at the edge. */
function shards(w: number, h: number, thick: number) {
  let seed = 7
  const random = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
  const seeds: Point[] = Array.from({ length: PIECES }, () => {
    const a = random() * Math.PI * 2
    const r = random() ** 0.72
    return [THREE.MathUtils.clamp(Math.cos(a) * r * 0.74, -0.5, 0.5) * w, THREE.MathUtils.clamp(Math.sin(a) * r * 0.74, -0.5, 0.5) * h]
  })
  const at: number[] = []
  const normal: number[] = []
  const mid: number[] = []
  const chance: number[] = []
  const face: number[] = []
  seeds.forEach((s, i) => {
    let cell: Point[] = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    seeds.forEach((o, j) => {
      if (i === j) return
      // Keeps the half that is closer to this seed.
      const [nx, ny] = [o[0] - s[0], o[1] - s[1]]
      const c = (o[0] ** 2 + o[1] ** 2 - s[0] ** 2 - s[1] ** 2) / 2
      const next: Point[] = []
      cell.forEach((a, n) => {
        const b = cell[(n + 1) % cell.length]
        const [da, db] = [a[0] * nx + a[1] * ny - c, b[0] * nx + b[1] * ny - c]
        if (da <= 0) next.push(a)
        if (da * db < 0) next.push([a[0] + ((b[0] - a[0]) * da) / (da - db), a[1] + ((b[1] - a[1]) * da) / (da - db)])
      })
      cell = next
    })
    if (cell.length < 3) return
    const m: Point = [cell.reduce((t, p) => t + p[0], 0) / cell.length, cell.reduce((t, p) => t + p[1], 0) / cell.length]
    const luck = [random(), random(), random(), random()]
    const put = (p: Point, z: number, n: number[], f: number) => {
      at.push(p[0], p[1], z)
      normal.push(...n)
      mid.push(...m)
      chance.push(...luck)
      face.push(f)
    }
    const t = thick / 2
    cell.forEach((a, n) => {
      const b = cell[(n + 1) % cell.length]
      for (const p of [m, a, b]) put(p, t, [0, 0, 1], 1)
      for (const p of [m, b, a]) put(p, -t, [0, 0, -1], 0)
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
      const side = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l, 0]
      for (const [p, z] of [[a, t], [a, -t], [b, -t], [a, t], [b, -t], [b, t]] as [Point, number][]) put(p, z, side, 0.5)
    })
  })
  const g = new THREE.BufferGeometry()
  const set = (name: string, a: number[], n: number) => g.setAttribute(name, new THREE.Float32BufferAttribute(a, n))
  set("position", at, 3)
  set("normal", normal, 3)
  set("mid", mid, 2)
  set("luck", chance, 4)
  set("face", face, 1)
  return g
}

const fly = /* glsl */ `
attribute vec2 mid;
attribute vec4 luck;
attribute float face;
uniform float gone, sense;
uniform vec2 hit, size;
varying vec3 vShot;
mat3 around(vec3 a, float t) {
  float c = cos(t), s = sin(t), k = 1.0 - c;
  return mat3(k*a.x*a.x+c, k*a.x*a.y+s*a.z, k*a.x*a.z-s*a.y, k*a.x*a.y-s*a.z, k*a.y*a.y+c, k*a.y*a.z+s*a.x, k*a.x*a.z+s*a.y, k*a.y*a.z-s*a.x, k*a.z*a.z+c);
}
float own() {
  // It starts where you touched it and runs outwards.
  float late = length(mid - hit) / length(size) * 0.42;
  float t = clamp((gone - late) / 0.58, 0.0, 1.0);
  return sense > 0.0 ? t * t * (1.6 - 0.6 * t) : t * t * (3.0 - 2.0 * t);
}
mat3 tumble(float t) { return around(normalize(luck.xyz - 0.5 + 0.001), t * (2.0 + luck.w * 6.0)); }
vec3 blown(vec3 p, float t) {
  vec2 away = mid - hit;
  vec3 to;
  if (sense > 0.0) to = vec3(normalize(away + 0.001) * (1.0 + luck.x * 3.2) + away * 0.9, 2.0 + luck.y * 6.5) * t + vec3(0.0, -2.6 * t * t, 0.0);
  else to = vec3(away * 1.5 + (luck.xy - 0.5) * 5.0, -3.0 - luck.z * 9.0) * t;
  return tumble(t) * (p - vec3(mid, 0.0)) * (1.0 - t * 0.35) + vec3(mid, 0.0) + to;
}`

/** The picture is glass. Swipe and it bursts towards you while the next one puts itself together behind it. */
export function ShatterCarousel({ slides, onIndexChange, background = "#0c0d12", ...frame }: CarouselProps) {
  const { host, stage, state } = useStage(async (stage) => {
    const { scene, camera, sun } = stage
    const small = stage.width < 620
    const [w, h] = small ? [3.2, 4] : [5.4, 3.6]
    const photos = await loadPhotos(slides, small ? 896 : 1296, small ? 1120 : 864)
    const shape = shards(w, h, 0.13)
    const rig = new THREE.Group()
    scene.add(rig)
    const hit = { value: new THREE.Vector2() }
    const panes = [1, -1].map((sense) => {
      const own = { gone: { value: 0 }, sense: { value: sense }, layer: { value: 0 } }
      const m = new THREE.MeshPhysicalMaterial({ roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.85, side: THREE.DoubleSide })
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, own, { hit, size: { value: new THREE.Vector2(w, h) }, photos: { value: photos } })
        s.vertexShader = s.vertexShader
          .replace("#include <common>", `#include <common>\n${fly}`)
          .replace("#include <beginnormal_vertex>", "float t_ = own(); vec3 objectNormal = tumble(t_) * normal;")
          .replace("#include <begin_vertex>", "vec3 transformed = blown(position, t_); vShot = vec3(position.xy / size + 0.5, face);")
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform highp sampler2DArray photos; uniform float layer; varying vec3 vShot;")
          .replace("#include <map_fragment>", `
            vec3 shot = texture(photos, vec3(vShot.x, 1.0 - vShot.y, layer)).rgb;
            // Cut edges are pale and bright, the way thick glass is.
            diffuseColor.rgb = vShot.z > 0.9 ? shot : vShot.z > 0.3 ? mix(shot, vec3(0.75, 0.95, 0.92), 0.55) : shot * 0.35;`)
          .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * (vShot.z > 0.3 ? 0.34 : 0.1);")
      }
      const mesh = new THREE.Mesh(shape, m)
      mesh.frustumCulled = false
      rig.add(mesh)
      return { mesh, ...own }
    })
    // At rest one whole sheet lies right behind the pieces, so no crack shows.
    const sheet = new THREE.PlaneGeometry(w, h)
    sheet.setAttribute("mid", new THREE.Float32BufferAttribute(new Float32Array(8), 2))
    sheet.setAttribute("luck", new THREE.Float32BufferAttribute(new Float32Array(16), 4))
    sheet.setAttribute("face", new THREE.Float32BufferAttribute([1, 1, 1, 1], 1))
    const whole = new THREE.Mesh(sheet, panes[0].mesh.material)
    whole.position.z = 0.0651
    whole.frustumCulled = false
    rig.add(whole)
    sun.castShadow = false
    sun.position.set(-3, 5, 8)
    let pull = 300
    const lean = new THREE.Vector2()
    reel.listen(stage, () => pull)
    return {
      resize: () => {
        const room = small ? [w + 0.7, h + 2] : [w + 2.4, h + 1.5]
        camera.position.set(0, 0, stage.fit(room[0], room[1]))
        camera.lookAt(0, -0.22, 0)
        pull = Math.min(stage.width * 0.8, 620)
      },
      frame: (dt) => {
        const busy = reel.step(dt, stage.reduced, 26, 9.4)
        const base = Math.floor(reel.at + 1e-4)
        const t = Math.max(0, reel.at - base)
        const [front, back] = panes
        front.layer.value = wrap(base, slides.length)
        back.layer.value = wrap(base + 1, slides.length)
        front.gone.value = t
        back.gone.value = 1 - t
        whole.visible = t < 0.001
        front.mesh.visible = t > 0.001 && t < 0.999
        back.mesh.visible = t > 0.001
        if (t < 0.02 || t > 0.98) hit.value.set(reel.touch.x * w * 0.5, reel.touch.y * h * 0.5)
        lean.x += (reel.speed * 0.1 - lean.x) * (1 - Math.exp(-dt * 5))
        rig.rotation.y = stage.reduced ? 0 : THREE.MathUtils.clamp(-lean.x, -0.35, 0.35)
        return busy || (!stage.reduced && Math.abs(lean.x) > 0.001)
      },
      dispose: () => photos.dispose(),
    }
  }, { background, fov: 30 })
  const { index, reel, go } = useReel(slides, stage, onIndexChange)
  return <CarouselFrame slot="shatter-carousel" {...{ slides, index, go, host, state, background, ...frame }} />
}
