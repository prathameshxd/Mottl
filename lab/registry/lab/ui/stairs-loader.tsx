"use client"

import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { frameUp, Loader, type LoaderProps } from "@/registry/lab/hooks/use-loader"

const STEPS = 25
const TURN = (Math.PI * 2) / 13
const DROP = 0.3

/** A ball that bounces down a spiral staircase without an end. */
export function StairsLoader({ color = "#5b4bff", ball = "#ff5a1f", ...props }: LoaderProps & { color?: string; ball?: string }) {
  return (
    <Loader
      slot="stairs-loader"
      {...props}
      build={(stage) => {
        const { scene, sun } = stage
        const shape = new RoundedBoxGeometry(1.75, 0.24, 0.86, 5, 0.09).translate(1.1, -0.12, 0)
        const rig = new THREE.Group()
        scene.add(rig)
        const steps = Array.from({ length: STEPS }, () => {
          const m = new THREE.Mesh(shape, new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 }))
          m.castShadow = m.receiveShadow = true
          rig.add(m)
          return m
        })
        const pole = new THREE.Mesh(new THREE.CapsuleGeometry(0.42, 5.6, 16, 48), steps[0].material)
        pole.castShadow = pole.receiveShadow = true
        rig.add(pole)
        const b = new THREE.Mesh(new THREE.SphereGeometry(0.33, 48, 32), new THREE.MeshPhysicalMaterial({ color: ball, roughness: 0.16, clearcoat: 1 }))
        b.castShadow = true
        rig.add(b)
        sun.position.set(-1.5, 9, 4)
        Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
        let t = 0.35
        return {
          resize: () => frameUp(stage, new THREE.Vector3(0, 0.5, 1), 6.7),
          frame: (dt) => {
            if (!stage.reduced) t += dt * 1.75
            const base = Math.floor(t)
            const k = t - base
            steps.forEach((s, i) => {
              const n = i - 12
              // The stairs turn and rise, and the ball stays in front.
              const at = n - k
              s.rotation.y = -at * TURN - Math.PI / 2 + 0.25
              // The one that was just hit gives in a little.
              const hit = n === 0 ? Math.exp(-k * 7) * Math.sin(k * 16) * 0.13 : 0
              s.position.y = -at * DROP - hit
              const show = THREE.MathUtils.smoothstep(at, -11.5, -8.5) * (1 - THREE.MathUtils.smoothstep(at, 8.5, 11.5))
              s.scale.setScalar(Math.max(0.001, show))
            })
            const high = 4 * k * (1 - k) * 1.05
            // It lands on the next step just as that one arrives.
            const a = -Math.PI / 2 + 0.25
            b.position.set(Math.cos(a) * 1.45, 0.33 + high, -Math.sin(a) * 1.45)
            const squash = Math.max(0, 1 - Math.min(k, 1 - k) * 11)
            b.scale.set(1 + squash * 0.24, 1 - squash * 0.3 + (1 - squash) * Math.abs(0.5 - k) * 0.16, 1 + squash * 0.24)
            b.position.y -= squash * 0.1
            return !stage.reduced
          },
        }
      }}
    />
  )
}
