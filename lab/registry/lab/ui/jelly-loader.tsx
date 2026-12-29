"use client"

import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { clamp01, frameUp, Loader, type LoaderProps } from "@/registry/lab/hooks/use-loader"
import { shadowFloor } from "@/registry/lab/hooks/use-stage"

/** A cube of jelly that hops round a square, and wobbles every time it lands. */
export function JellyLoader({ color = "#ff2f86", ...props }: LoaderProps & { color?: string }) {
  return (
    <Loader
      slot="jelly-loader"
      {...props}
      build={(stage) => {
        const { scene, sun } = stage
        const uniforms = { bend: { value: new THREE.Vector2() }, flat_: { value: 0 } }
        const jelly = <T extends THREE.Material>(m: T, lit: boolean) => {
          m.onBeforeCompile = (s) => {
            Object.assign(s.uniforms, uniforms)
            s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>
              uniform vec2 bend; uniform float flat_;
              // Works in the room, not in the cube, so it always sags downwards.
              vec4 wobble(vec4 w) {
                float h = max(0.0, w.y);
                vec3 c = vec3(modelMatrix[3].x, 0.0, modelMatrix[3].z);
                vec2 q = w.xz - c.xz;
                float belly = 1.0 + flat_ * (0.75 - 0.35 * h);
                q *= belly;
                q += bend * h * h * 0.34;
                return vec4(q.x + c.x, h * (1.0 - flat_ * 0.55), q.y + c.z, 1.0);
              }`)
              .replace("#include <project_vertex>", "vec4 bent = wobble(modelMatrix * vec4(transformed, 1.0)); vec4 mvPosition = viewMatrix * bent; gl_Position = projectionMatrix * mvPosition;")
              .replace("#include <worldpos_vertex>", lit ? "vec4 worldPosition = bent;" : "")
            if (lit)
              s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `
                // Light gets in at the edges and comes out coloured.
                float rim = 1.0 - abs(dot(normalize(vViewPosition), normal));
                totalEmissiveRadiance += diffuseColor.rgb * (0.22 + 0.75 * rim * rim);`)
          }
          return m
        }
        const cube = new THREE.Mesh(new RoundedBoxGeometry(1.5, 1.5, 1.5, 14, 0.27), jelly(new THREE.MeshPhysicalMaterial({ color, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.1 }), true))
        cube.customDepthMaterial = jelly(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }), false)
        cube.castShadow = true
        scene.add(cube, shadowFloor(0, 0.24))
        sun.position.set(-3, 9, 4)
        Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
        const stops = [[-0.85, 0.85], [0.85, 0.85], [0.85, -0.85], [-0.85, -0.85]]
        const spin = new THREE.Quaternion()
        const done = new THREE.Quaternion()
        const axis = new THREE.Vector3()
        let side = 0
        let t = 0.2
        let flat = 0
        let flatSpeed = 0
        const bend = new THREE.Vector2()
        const bendSpeed = new THREE.Vector2()
        let landed = false
        return {
          resize: () => frameUp(stage, new THREE.Vector3(0.35, 0.72, 1), 4.6, 0.62),
          frame: (dt) => {
            if (!stage.reduced) t += dt * 1.45
            if (t >= 1) {
              t -= 1
              done.premultiply(spin.setFromAxisAngle(axis, Math.PI / 2))
              side = (side + 1) % 4
              landed = false
            }
            const [a, b] = [stops[side], stops[(side + 1) % 4]]
            const [dx, dz] = [Math.sign(b[0] - a[0]), Math.sign(b[1] - a[1])]
            axis.set(dz, 0, -dx)
            const k = clamp01((t - 0.18) / 0.5)
            const go = k * k * (3 - 2 * k)
            const air = 4 * k * (1 - k)
            cube.position.set(a[0] + (b[0] - a[0]) * go, 0.75 + air * 0.72, a[1] + (b[1] - a[1]) * go)
            cube.quaternion.copy(done).premultiply(spin.setFromAxisAngle(axis, (go * Math.PI) / 2))
            if (k >= 1 && !landed) {
              landed = true
              flatSpeed += 6.4
              bendSpeed.x += dx * 7
              bendSpeed.y += dz * 7
            }
            // It ducks before it jumps.
            const duck = t < 0.18 ? Math.sin((t / 0.18) * Math.PI) * 0.16 : air * -0.1
            for (let i = 0; i < 2; i++) {
              const d = dt / 2
              flatSpeed += (-flat * 420 - flatSpeed * 11) * d
              flat += flatSpeed * d
              bendSpeed.addScaledVector(bend, -300 * d).multiplyScalar(Math.exp(-8 * d))
              bend.addScaledVector(bendSpeed, d)
            }
            if (stage.reduced) flat = 0
            uniforms.flat_.value = THREE.MathUtils.clamp(flat + (stage.reduced ? 0 : duck), -0.3, 0.5)
            uniforms.bend.value.copy(bend)
            return !stage.reduced
          },
        }
      }}
    />
  )
}
