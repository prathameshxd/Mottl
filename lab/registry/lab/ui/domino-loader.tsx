"use client"

import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { clamp01, frameUp, Loader, type LoaderProps, over } from "@/registry/lab/hooks/use-loader"
import { shadowFloor } from "@/registry/lab/hooks/use-stage"

const COUNT = 24

/** A ring of dominoes that never stops falling, because the first ones stand up again in time. */
export function DominoLoader({ colors = ["#ff3d6e", "#ffb01f"], ...props }: LoaderProps & { /** Runs from one to the other and back round the ring. */ colors?: [string, string] }) {
  return (
    <Loader
      slot="domino-loader"
      {...props}
      build={(stage) => {
        const { scene, sun } = stage
        const shape = new RoundedBoxGeometry(0.62, 1.16, 0.17, 5, 0.065).translate(0, 0.58, 0.085)
        const [a, b] = colors.map((c) => new THREE.Color(c))
        const all = Array.from({ length: COUNT }, (_, i) => {
          const stand = new THREE.Group()
          const angle = (i / COUNT) * Math.PI * 2
          stand.position.set(Math.cos(angle) * 1.95, 0, Math.sin(angle) * 1.95)
          // Its back faces the next one.
          stand.rotation.y = -angle
          const mix = 1 - Math.abs((i / COUNT) * 2 - 1)
          const one = new THREE.Mesh(shape, new THREE.MeshPhysicalMaterial({ color: a.clone().lerp(b, mix), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 }))
          one.castShadow = one.receiveShadow = true
          stand.add(one)
          scene.add(stand)
          return one
        })
        scene.add(shadowFloor(0, 0.24))
        sun.position.set(-3, 9, 3)
        Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
        let t = 0.3
        return {
          resize: () => frameUp(stage, new THREE.Vector3(0, 1, 1.25), 5.1, 0.3),
          frame: (dt) => {
            if (!stage.reduced) t += dt * 0.36
            all.forEach((d, i) => {
              const k = THREE.MathUtils.euclideanModulo(t - i / COUNT, 1)
              const down = clamp01(k / 0.085) ** 2.2
              const up = over(clamp01((k - 0.52) / 0.16), 2.2)
              d.rotation.x = 1.08 * down * (k > 0.52 ? 1 - up : 1)
            })
            return !stage.reduced
          },
        }
      }}
    />
  )
}
