"use client"

import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { clamp01, frameUp, Loader, type LoaderProps, over } from "@/registry/lab/hooks/use-loader"

/** A cube of 27 pieces that keeps twisting itself, one layer after another. */
export function TwistLoader({ colors = ["#15131a", "#ffffff", "#c6ff3d"], ...props }: LoaderProps & { /** One for each direction. */ colors?: [string, string, string] }) {
  return (
    <Loader
      slot="twist-loader"
      {...props}
      build={(stage) => {
        const { scene, sun } = stage
        const rig = new THREE.Group()
        scene.add(rig)
        const paint = colors.map((color) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }))
        // The rounded box has six groups, one for each side: x, x, y, y, z, z.
        const shape = new RoundedBoxGeometry(0.96, 0.96, 0.96, 5, 0.15)
        const sides = [paint[0], paint[0], paint[1], paint[1], paint[2], paint[2]]
        const bits: THREE.Mesh[] = []
        for (let i = 0; i < 27; i++) {
          const m = new THREE.Mesh(shape, sides)
          m.position.set((i % 3) - 1, (Math.floor(i / 3) % 3) - 1, Math.floor(i / 9) - 1)
          m.castShadow = m.receiveShadow = true
          rig.add(m)
          bits.push(m)
        }
        sun.position.set(-4, 8, 6)
        Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
        const hand = new THREE.Group()
        rig.add(hand)
        let axis = 0
        let layer = 1
        let way = 1
        let t = 0
        const take = () => {
          // Never the same direction twice, or it would look like it takes a move back.
          axis = (axis + 1 + Math.floor(Math.random() * 2)) % 3
          layer = Math.floor(Math.random() * 3) - 1
          way = Math.random() < 0.5 ? -1 : 1
          hand.rotation.set(0, 0, 0)
          for (const b of bits) if (Math.round(b.position.getComponent(axis)) === layer) hand.attach(b)
        }
        const put = () => {
          hand.updateMatrixWorld()
          for (const b of [...hand.children]) {
            rig.attach(b)
            b.position.round()
            // Straight again, so small errors don't add up.
            const e = new THREE.Matrix4().makeRotationFromQuaternion(b.quaternion)
            e.elements.forEach((v, i) => (e.elements[i] = Math.round(v)))
            b.quaternion.setFromRotationMatrix(e)
          }
        }
        const turnTo = (k: number) => hand.rotation.set(axis === 0 ? k : 0, axis === 1 ? k : 0, axis === 2 ? k : 0)
        // Starts already mixed.
        for (let i = 0; i < 12; i++) {
          take()
          turnTo((way * Math.PI) / 2)
          put()
        }
        take()
        return {
          resize: () => frameUp(stage, new THREE.Vector3(1, 0.9, 1.2), 5.3),
          frame: (dt) => {
            if (stage.reduced) return false
            t += dt / 0.58
            turnTo(((way * Math.PI) / 2) * over(clamp01(t / 0.84), 1.9))
            if (t >= 1) {
              turnTo((way * Math.PI) / 2)
              put()
              take()
              t = 0
            }
            rig.rotation.y += dt * 0.35
            return true
          },
        }
      }}
    />
  )
}
