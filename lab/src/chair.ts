import * as THREE from "three"
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js"

import type { QuickChangeOption, SolidBox } from "@/registry/lab/ui/quick-change"
import { paint } from "./things"

export const chairSolid: SolidBox[] = [
  { at: [0, 0.62, 0.02], size: [1.5, 0.5, 1.45], round: 0.16 },
  { at: [0, 0.93, 0.14], size: [1.26, 0.34, 1.3], round: 0.15 },
  { at: [0, 1.32, -0.62], size: [1.9, 1.5, 0.42], round: 0.2, lean: -0.14 },
  { at: [0.84, 0.86, 0.02], size: [0.42, 0.98, 1.56], round: 0.2 },
  { at: [-0.84, 0.86, 0.02], size: [0.42, 0.98, 1.56], round: 0.2 },
]

/** Threads run at the same size on every part, whichever way it faces. */
function threads(g: THREE.BufferGeometry) {
  const { position: p, normal: n, uv } = g.attributes
  for (let i = 0; i < p.count; i += 3) {
    let [x, y, z] = [0, 0, 0]
    for (let k = i; k < i + 3; k++) {
      x += Math.abs(n.getX(k))
      y += Math.abs(n.getY(k))
      z += Math.abs(n.getZ(k))
    }
    for (let k = i; k < i + 3; k++) {
      if (y >= x && y >= z) uv.setXY(k, p.getX(k), p.getZ(k))
      else if (x > z) uv.setXY(k, p.getZ(k), p.getY(k))
      else uv.setXY(k, p.getX(k), p.getY(k))
    }
  }
  return g
}

export function armchair() {
  const all = new THREE.Group()
  chairSolid.forEach((b) => {
    const m = new THREE.Mesh(threads(new RoundedBoxGeometry(...b.size, 10, b.round)))
    m.position.set(...b.at)
    m.rotation.x = b.lean ?? 0
    m.name = "fabric"
    all.add(m)
  })
  const wood = new THREE.MeshPhysicalMaterial({ color: "#5a3420", roughness: 0.4, clearcoat: 0.4 })
  for (const x of [-0.72, 0.72])
    for (const z of [-0.55, 0.6]) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.045, 0.42, 24), wood)
      leg.position.set(x, 0.21, z)
      leg.rotation.z = Math.sign(x) * 0.1
      leg.rotation.x = -Math.sign(z) * 0.1
      all.add(leg)
    }
  return all
}

export const dressChair = (o: THREE.Object3D, material: THREE.Material) =>
  o.traverse((m) => {
    if (m.name === "fabric") (m as THREE.Mesh).material = material
  })

type Draw = (c: CanvasRenderingContext2D, s: number) => void
const S = 512
const weave = (tight: number): Draw => (c, s) => {
  c.fillStyle = "#777"
  c.fillRect(0, 0, s, s)
  const n = Math.round(s / tight)
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = 120 + Math.random() * 110
      c.fillStyle = `rgb(${v},${v},${v})`
      if ((x + y) % 2) c.fillRect(x * tight, y * tight + 0.5, tight, tight - 1.5)
      else c.fillRect(x * tight + 0.5, y * tight, tight - 1.5, tight)
    }
}
const loops: Draw = (c, s) => {
  c.fillStyle = "#444"
  c.fillRect(0, 0, s, s)
  for (let i = 0; i < 1500; i++) {
    const [x, y, r] = [Math.random() * s, Math.random() * s, 8 + Math.random() * 9]
    for (const ox of [-s, 0, s])
      for (const oy of [-s, 0, s]) {
        if (x + ox < -30 || x + ox > s + 30 || y + oy < -30 || y + oy > s + 30) continue
        const v = 130 + Math.random() * 110
        const g = c.createRadialGradient(x + ox, y + oy, 1, x + ox, y + oy, r)
        g.addColorStop(0, `rgba(${v},${v},${v},1)`)
        g.addColorStop(1, `rgba(${v * 0.4},${v * 0.4},${v * 0.4},0)`)
        c.fillStyle = g
        c.beginPath()
        c.arc(x + ox, y + oy, r, 0, 7)
        c.fill()
      }
  }
}
const cloth = (bump: Draw, depth: number, often: number, extra: THREE.MeshPhysicalMaterialParameters, print?: Draw) => () => {
  const b = paint(S, S, (c) => bump(c, S))
  b.colorSpace = THREE.NoColorSpace
  b.wrapS = b.wrapT = THREE.RepeatWrapping
  b.repeat.set(often, often)
  const m = new THREE.MeshPhysicalMaterial({ roughness: 0.95, bumpMap: b, bumpScale: depth, ...extra })
  if (print) {
    m.map = paint(S, S, (c) => print(c, S))
    m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping
  }
  return m
}

export const fabrics: QuickChangeOption[] = [
  { id: "boucle", name: "Oat bouclé", text: "Wool and cotton loops", color: "#eee5d3", background: "#d9b894", material: cloth(loops, 5, 1.6, { color: "#f1e9d9", sheen: 0.4, sheenRoughness: 0.8, sheenColor: new THREE.Color("#fff") }) },
  { id: "velvet", name: "Moss velvet", text: "Cotton velvet, very soft", color: "#2f6b3c", background: "#b9d39b", material: cloth(weave(3), 0.25, 2, { color: "#14502a", roughness: 0.75, sheen: 1, sheenRoughness: 0.32, sheenColor: new THREE.Color("#7fd08a") }) },
  { id: "gingham", name: "Cherry gingham", text: "Washed cotton check", color: "repeating-conic-gradient(#d8232f 0 25%, #f6b9b4 0 50%) 50% / 14px 14px", background: "#ffb3bd", material: cloth(weave(4), 0.8, 2, { color: "#fff", sheen: 0.2 }, (c, s) => {
    c.fillStyle = "#fff8f2"
    c.fillRect(0, 0, s, s)
    c.fillStyle = "rgba(214,24,38,.62)"
    const n = 10
    for (let i = 0; i < n; i += 2) {
      c.fillRect((i * s) / n, 0, s / n, s)
      c.fillRect(0, (i * s) / n, s, s / n)
    }
  }) },
  { id: "stripe", name: "Deckchair stripe", text: "Heavy cotton canvas", color: "repeating-linear-gradient(90deg, #1746c9 0 6px, #fff6e6 6px 12px)", background: "#ffd24d", material: cloth(weave(5), 1.2, 2, { color: "#fff" }, (c, s) => {
    c.fillStyle = "#fff6e6"
    c.fillRect(0, 0, s, s)
    c.fillStyle = "#1746c9"
    for (let i = 0; i < 4; i++) c.fillRect((i * s) / 4, 0, s / 8, s)
  }) },
  { id: "satin", name: "Orchid satin", text: "Silk satin, for the brave", color: "linear-gradient(135deg, #f6a8ee, #b62fae 60%, #f3b4ee)", background: "#e9c5f5", material: cloth(weave(2), 0.05, 2, { color: "#c33ab9", roughness: 0.3, metalness: 0.15, sheen: 0.6, sheenColor: new THREE.Color("#ffc2f5"), anisotropy: 0.6, clearcoat: 0.2, clearcoatRoughness: 0.35 }) },
]
