"use client"

import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { CarouselFrame, type CarouselProps, loadPhotos, useReel } from "@/registry/lab/hooks/use-carousel"
import { useStage } from "@/registry/lab/hooks/use-stage"

const turn = /* glsl */ `
attribute vec2 cell;
uniform float roll, spread;
uniform vec2 hit, grid;
varying vec3 vFace;
varying float vShow;
float quarter() {
  // The wave starts at your finger. Each cube waits for its turn.
  float base = floor(roll + 1e-4);
  float t = roll - base;
  vec2 p = cell - hit;
  float late = min(1.0, length(p) / length(grid) * 1.25) * 0.62;
  float k = clamp((t - late) / 0.38, 0.0, 1.0);
  k = k * k * (3.0 - 2.0 * k);
  return base + k;
}
mat3 spin(float a) { float c = cos(a), s = sin(a); return mat3(c, 0.0, -s, 0.0, 1.0, 0.0, s, 0.0, c); }`

/** A wall of cubes with a different picture on every side. Swipe and they turn in a wave from your finger. */
export function CubeCarousel({ slides, onIndexChange, background = "#1f3df2", ...frame }: CarouselProps) {
  const { host, stage, state } = useStage(async (stage) => {
    const { scene, camera, sun } = stage
    const small = stage.width < 620
    const [cols, rows] = small ? [8, 10] : [15, 10]
    const photos = await loadPhotos(slides, small ? 896 : 1200, small ? 1120 : 800)
    const uniforms = { roll: { value: 0 }, spread: { value: 0 }, hit: { value: new THREE.Vector2() }, grid: { value: new THREE.Vector2(cols, rows) }, photos: { value: photos }, count: { value: slides.length } }
    const box = new RoundedBoxGeometry(0.992, 0.992, 0.992, 4, 0.05)
    const g = new THREE.InstancedBufferGeometry()
    for (const [k, v] of Object.entries(box.attributes)) g.setAttribute(k, v)
    g.index = box.index
    g.setAttribute("cell", new THREE.InstancedBufferAttribute(Float32Array.from({ length: cols * rows * 2 }, (_, i) => (i % 2 ? Math.floor(i / 2 / cols) - (rows - 1) / 2 : (Math.floor(i / 2) % cols) - (cols - 1) / 2)), 2))
    g.instanceCount = cols * rows
    const patch = <T extends THREE.Material>(m: T, lit: boolean) => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms)
        s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${turn}`).replace("#include <begin_vertex>", `
          float q_ = quarter();
          float part = fract(q_);
          float jump = sin(part * 3.14159);
          vec3 transformed = spin(-q_ * 1.5707963) * position * (1.0 - jump * 0.06) + vec3(cell * (1.0 + jump * 0.02), jump * 1.5);
          // Which side of the cube this is, and which picture belongs on it right now.
          vec3 an = abs(normal);
          float side = an.y > 0.72 ? -1.0 : an.z > an.x ? (normal.z > 0.0 ? 0.0 : 2.0) : (normal.x > 0.0 ? 1.0 : 3.0);
          vec2 on = an.z > an.x ? vec2(position.x * sign(normal.z), position.y) : vec2(-position.z * sign(normal.x), position.y);
          vFace = vec3((cell + on) / grid + 0.5, side + 4.0 * floor((q_ - side) / 4.0 + 0.5));
          vShow = side < 0.0 ? 0.0 : 1.0;`)
        if (!lit) return
        s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", "vec3 objectNormal = spin(-quarter() * 1.5707963) * normal;")
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform highp sampler2DArray photos; uniform float count; varying vec3 vFace; varying float vShow;")
          .replace("#include <map_fragment>", `
            float layer = mod(floor(vFace.z + 0.5), count);
            vec3 shot = texture(photos, vec3(vFace.x, 1.0 - vFace.y, layer)).rgb;
            diffuseColor.rgb = mix(vec3(0.94, 0.93, 0.9), shot, step(0.5, vShow));`)
          .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * 0.3;")
      }
      return m
    }
    const wall = new THREE.Mesh(g, patch(new THREE.MeshPhysicalMaterial({ roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.25, envMapIntensity: 0.8 }), true))
    wall.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false)
    wall.castShadow = wall.receiveShadow = true
    wall.frustumCulled = false
    const rig = new THREE.Group()
    rig.add(wall)
    scene.add(rig)
    sun.position.set(-7, 10, 14)
    Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 9, bottom: -9, near: 1, far: 40 })
    sun.shadow.radius = 5
    let pull = 300
    let lean = 0
    reel.listen(stage, () => pull)
    return {
      resize: () => {
        camera.position.set(0, 0, stage.fit(cols + (small ? 1.6 : 3.4), rows + (small ? 4.6 : 4.4)))
        camera.lookAt(0, small ? -0.7 : -0.6, 0)
        pull = Math.min(stage.width * 0.8, 640)
      },
      frame: (dt) => {
        const busy = reel.step(dt, stage.reduced, 24, 9.2)
        uniforms.roll.value = reel.at
        const t = reel.at - Math.floor(reel.at + 1e-4)
        if (t < 0.02 || t > 0.98) uniforms.hit.value.set((reel.touch.x * cols) / 2, (reel.touch.y * rows) / 2)
        lean += (THREE.MathUtils.clamp(reel.speed * 0.16, -0.3, 0.3) - lean) * (stage.reduced ? 1 : 1 - Math.exp(-dt * 4))
        rig.rotation.set(0.03, stage.reduced ? 0 : -0.07 - lean, 0)
        return busy || (!stage.reduced && Math.abs(lean) > 0.001)
      },
      dispose: () => photos.dispose(),
    }
  }, { background, fov: 26 })
  const { index, reel, go } = useReel(slides, stage, onIndexChange)
  return <CarouselFrame slot="cube-carousel" {...{ slides, index, go, host, state, background, ...frame }} />
}
