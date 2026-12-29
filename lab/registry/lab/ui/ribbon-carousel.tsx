"use client"

import * as THREE from "three"

import { CarouselFrame, type CarouselProps, loadPhotos, useReel, wrap } from "@/registry/lab/hooks/use-carousel"
import { useStage } from "@/registry/lab/hooks/use-stage"

const WIDE = 3.9
const HIGH = 2.6
const PITCH = WIDE + 0.28

// One long strip. In the middle it is flat, and on both sides it winds away.
const path = /* glsl */ `
uniform float roll, rush, clock, narrow;
varying vec2 vStrip;
vec3 strip(vec2 p) {
  float s = p.x;
  float side = sign(s);
  float out_ = max(0.0, abs(s) - mix(1.75, 1.35, narrow));
  float bend = out_ * out_ * out_ / (out_ * out_ + 1.3);
  float turn = side * bend * mix(0.92, 1.05, narrow) + rush * 0.05 * s;
  float ring = 1.0 - exp(-out_ * out_ * 0.3);
  vec3 mid = vec3(s - side * bend * 0.16, side * ring * 1.15 + sin(s * 0.9 + clock * 0.8) * 0.05, -bend * 0.62);
  mid.y += sin(turn * 1.0) * 0.45 * ring;
  mid.z += 0.16 * sin(s * 1.5 - clock * 1.3) * (0.35 + 0.65 * ring) + sin(s * 2.4 + roll * 7.0) * rush * 0.1;
  vec3 up = vec3(0.0, cos(turn), sin(turn));
  up = normalize(up + vec3(-side * 0.22 * ring, 0.0, 0.0));
  // Paper curls a little across its width.
  float curl = p.y * p.y * 0.05;
  return mid + up * p.y + vec3(0.0, -sin(turn), cos(turn)) * curl;
}`

/** Pictures printed on one long ribbon that winds through the room. Pull it and it runs. */
export function RibbonCarousel({ slides, onIndexChange, background = "#e9572b", ...frame }: CarouselProps) {
  const { host, stage, state } = useStage(async (stage) => {
    const { scene, camera, sun } = stage
    const photos = await loadPhotos(slides, 1152, 768)
    const uniforms = { roll: { value: 0 }, rush: { value: 0 }, clock: { value: 0 }, narrow: { value: 0 }, photos: { value: photos }, count: { value: slides.length } }
    const patch = (m: THREE.Material, lit: boolean) => {
      m.onBeforeCompile = (s) => {
        Object.assign(s.uniforms, uniforms)
        s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${path}`).replace("#include <begin_vertex>", "vec3 transformed = strip(position.xy); vStrip = position.xy;")
        if (!lit) return
        s.vertexShader = s.vertexShader.replace("#include <beginnormal_vertex>", `
          vec3 sx = strip(position.xy + vec2(0.02, 0.0)) - strip(position.xy - vec2(0.02, 0.0));
          vec3 sy = strip(position.xy + vec2(0.0, 0.02)) - strip(position.xy - vec2(0.0, 0.02));
          vec3 objectNormal = normalize(cross(sx, sy));`)
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nuniform highp sampler2DArray photos; uniform float roll, count; varying vec2 vStrip;")
          .replace("#include <map_fragment>", `
            float s = vStrip.x / ${PITCH.toFixed(2)} + roll;
            float n = floor(s + 0.5);
            vec2 in_ = vec2((s - n) * ${PITCH.toFixed(2)} / ${WIDE.toFixed(2)}, vStrip.y / ${HIGH.toFixed(2)});
            vec2 uv_ = vec2(in_.x + 0.5, 0.5 - in_.y);
            vec2 dx = dFdx(vStrip) / vec2(${WIDE.toFixed(2)}, -${HIGH.toFixed(2)}), dy = dFdy(vStrip) / vec2(${WIDE.toFixed(2)}, -${HIGH.toFixed(2)});
            vec3 shot = textureGrad(photos, vec3(uv_, mod(n, count)), dx, dy).rgb;
            float edge = max(abs(in_.x), abs(in_.y));
            float soft = max(fwidth(in_.y), 0.0005);
            vec3 paper = vec3(0.93, 0.91, 0.87);
            vec3 front = mix(shot, paper, max(smoothstep(0.5 - soft, 0.5 + soft, abs(in_.x)), smoothstep(0.5 - soft, 0.5 + soft, abs(in_.y))));
            diffuseColor.rgb = gl_FrontFacing ? front : paper;`)
          .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance += diffuseColor.rgb * (gl_FrontFacing ? 0.3 : 0.08);")
      }
      return m
    }
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(26, HIGH + 0.3, 900, 14), patch(new THREE.MeshPhysicalMaterial({ side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3, envMapIntensity: 0.8 }), true))
    strip.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, side: THREE.DoubleSide }), false) as THREE.MeshDepthMaterial
    strip.castShadow = strip.receiveShadow = true
    strip.frustumCulled = false
    scene.add(strip)
    sun.position.set(-3, 7, 9)
    sun.intensity = 1.2
    Object.assign(sun.shadow.camera, { left: -9, right: 9, top: 7, bottom: -7, far: 34 })
    // The shadow it throws on the wall behind it.
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(60, 40), new THREE.ShadowMaterial({ opacity: 0.2 }))
    wall.position.z = -6.4
    wall.receiveShadow = true
    scene.add(wall)
    let pull = 300
    reel.listen(stage, () => pull)
    return {
      resize: () => {
        const small = camera.aspect < 0.95
        uniforms.narrow.value = small ? 1 : 0
        camera.position.set(0, 0, stage.fit(small ? WIDE + 0.5 : 9.4, small ? 6.2 : 5.3))
        camera.lookAt(0, small ? -0.1 : -0.22, 0)
        pull = (stage.width / (small ? WIDE + 0.5 : Math.max(9.4, 5.3 * camera.aspect))) * PITCH
      },
      frame: (dt) => {
        reel.step(dt, stage.reduced)
        uniforms.roll.value = wrap(reel.at, slides.length)
        uniforms.rush.value += (THREE.MathUtils.clamp(reel.speed * 0.5, -1.6, 1.6) - uniforms.rush.value) * (stage.reduced ? 1 : 1 - Math.exp(-dt * 8))
        if (!stage.reduced) uniforms.clock.value += dt
        // A ribbon always moves a little in the air.
        return !stage.reduced || reel.held
      },
      dispose: () => photos.dispose(),
    }
  }, { background, fov: 24 })
  const { index, reel, go } = useReel(slides, stage, onIndexChange)
  return <CarouselFrame slot="ribbon-carousel" {...{ slides, index, go, host, state, background, ...frame }} />
}
