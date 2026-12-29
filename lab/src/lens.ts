import * as THREE from "three"

import type { TakeApartPart } from "@/registry/lab/ui/take-apart"
import { paint } from "./things"

// A made-up 35 mm camera lens, turned on a lathe. Everything points along z.
const black = () => new THREE.MeshPhysicalMaterial({ color: "#25252a", metalness: 0.5, roughness: 0.42, clearcoat: 0.25, clearcoatRoughness: 0.5 })
const steel = () => new THREE.MeshStandardMaterial({ color: "#dcdde0", metalness: 1, roughness: 0.22 })
const brass = () => new THREE.MeshStandardMaterial({ color: "#e0a94a", metalness: 1, roughness: 0.26 })
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.z = z
  return o
}
const group = (...all: THREE.Object3D[]) => new THREE.Group().add(...all)

/** A ring with soft edges. */
function ring(out: number, inner: number, length: number, soft = 0.02) {
  const h = length / 2
  const p = [[inner + soft, -h], [out - soft, -h], [out, -h + soft], [out, h - soft], [out - soft, h], [inner + soft, h], [inner, h - soft], [inner, -h + soft], [inner + soft, -h]]
  const g = new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 128)
  g.rotateX(Math.PI / 2)
  return flat(g)
}
/** Lathes smooth over hard corners, which makes metal look like soap. */
function flat(g: THREE.BufferGeometry) {
  const f = g.toNonIndexed()
  const p = f.attributes.position
  const smooth = g.toNonIndexed().attributes.normal
  f.computeVertexNormals()
  const n = f.attributes.normal
  const c = new THREE.Vector3()
  // Smooth around the axis, sharp along it.
  for (let i = 0; i < p.count; i++) {
    const flatRadial = Math.hypot(n.getX(i), n.getY(i))
    const r = Math.hypot(p.getX(i), p.getY(i)) || 1
    const way = Math.sign(n.getX(i) * p.getX(i) + n.getY(i) * p.getY(i)) || 1
    c.set((p.getX(i) / r) * flatRadial * way, (p.getY(i) / r) * flatRadial * way, n.getZ(i)).normalize()
    if (Number.isFinite(c.x)) n.setXYZ(i, c.x, c.y, c.z)
    else n.setXYZ(i, smooth.getX(i), smooth.getY(i), smooth.getZ(i))
  }
  return f
}

/** A ring with grooves for your fingers. */
function knurl(out: number, inner: number, length: number, teeth: number) {
  const s = new THREE.Shape()
  const n = teeth * 4
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2
    const r = out - (i % 4 < 2 ? 0 : 0.028)
    s[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r)
  }
  const hole = new THREE.Path()
  hole.absarc(0, 0, inner, 0, Math.PI * 2, true)
  s.holes.push(hole)
  const g = new THREE.ExtrudeGeometry(s, { depth: length - 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.015, bevelSegments: 2, curveSegments: 64 })
  g.translate(0, 0, -(length - 0.03) / 2)
  return g
}

/** One element of glass. The numbers are how far each face bulges. */
function glass(radius: number, front: number, back: number, edge: number, tint: string) {
  const p: THREE.Vector2[] = []
  for (let i = 0; i <= 24; i++) {
    const r = (i / 24) * radius
    p.push(new THREE.Vector2(r, -edge / 2 - back * (1 - (r / radius) ** 2)))
  }
  for (let i = 24; i >= 0; i--) {
    const r = (i / 24) * radius
    p.push(new THREE.Vector2(r, edge / 2 + front * (1 - (r / radius) ** 2)))
  }
  const g = new THREE.LatheGeometry(p, 96)
  g.rotateX(Math.PI / 2)
  g.computeVertexNormals()
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({
    color: "#ffffff", roughness: 0, transmission: 1, thickness: 0.7, ior: 1.62, dispersion: 0.6,
    iridescence: 1, iridescenceIOR: 1.9, iridescenceThicknessMinimum: 330, iridescenceThicknessMaximum: 330, attenuationColor: new THREE.Color(tint), attenuationDistance: 2.4, specularIntensity: 1,
  }))
}

/** Words that run around a barrel. */
function band(radius: number, length: number, words: [string, number, string][], back = "#17171a") {
  const w = 4096
  const h = Math.round((w * length) / (Math.PI * 2 * radius))
  const map = paint(w, h, (c) => {
    c.fillStyle = back
    c.fillRect(0, 0, w, h)
    c.textBaseline = "middle"
    c.textAlign = "center"
    for (const [word, turn, colour] of words) {
      c.save()
      c.translate(((turn % 1) + 1) % 1 * w, h / 2)
      c.fillStyle = colour
      c.font = `600 ${Math.round(h * 0.62)}px "Hanken Grotesk", sans-serif`
      c.fillText(word, 0, 0)
      c.restore()
    }
  })
  map.wrapS = THREE.RepeatWrapping
  const g = new THREE.CylinderGeometry(radius, radius, length, 128, 1, true)
  g.rotateX(Math.PI / 2)
  return new THREE.Mesh(g, new THREE.MeshPhysicalMaterial({ map, metalness: 0.4, roughness: 0.42 }))
}

function frontRing() {
  const words = "NORR 35 MM  F/1.4   ASPHERICAL   Ø 58"
  const map = paint(1024, 1024, (c) => {
    c.fillStyle = "#121214"
    c.fillRect(0, 0, 1024, 1024)
    c.translate(512, 512)
    c.font = '600 44px "Hanken Grotesk", sans-serif'
    c.textAlign = "center"
    c.textBaseline = "middle"
    c.fillStyle = "#f4f1ea"
    const step = 0.074
    ;[...words].forEach((ch, i) => {
      c.save()
      c.rotate((i - (words.length - 1) / 2) * step)
      c.fillText(ch, 0, -434)
      c.restore()
    })
    c.fillStyle = "#ff5c1c"
    c.beginPath()
    c.arc(0, 434, 17, 0, 7)
    c.fill()
  })
  const face = new THREE.Mesh(new THREE.RingGeometry(0.74, 0.95, 128, 1), new THREE.MeshPhysicalMaterial({ map, roughness: 0.5, metalness: 0.3 }))
  face.position.z = 0.06
  const slope = new THREE.CylinderGeometry(0.74, 0.7, 0.16, 96, 1, true)
  slope.rotateX(Math.PI / 2)
  return group(mesh(ring(1.0, 0.95, 0.26), black(), 0.02), mesh(ring(0.965, 0.74, 0.1), black()), face, mesh(slope, new THREE.MeshStandardMaterial({ color: "#0d0d0f", roughness: 0.6, side: THREE.DoubleSide }), -0.02), mesh(ring(1.006, 0.96, 0.03, 0.006), steel(), -0.09))
}

function iris() {
  const s = new THREE.Shape()
  const [ro, ri, long] = [0.9, 0.56, 1.75]
  s.absarc(0, 0, ro, 0, long, false)
  s.absarc(0, 0, ri, long, 0, true)
  const g = new THREE.ShapeGeometry(s, 32)
  const pivot = 0.76
  g.translate(-pivot, 0, 0)
  const all = new THREE.Group()
  const count = 9
  for (let i = 0; i < count; i++) {
    const spoke = new THREE.Group()
    spoke.rotation.z = (i / count) * Math.PI * 2
    const blade = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: "#3b3c42", metalness: 0.95, roughness: 0.34, side: THREE.DoubleSide }))
    blade.position.set(pivot, 0, 0)
    // A slight tilt lets every blade lie over the next one, all the way round.
    blade.rotation.set(0.035, 0.02, 0)
    blade.name = "blade"
    spoke.add(blade)
    all.add(spoke)
  }
  return group(all, mesh(ring(0.93, 0.64, 0.05), brass(), 0.075), mesh(ring(0.93, 0.64, 0.05), black(), -0.075), mesh(ring(0.94, 0.88, 0.16), brass()))
}

function focusRing() {
  const marks: [string, number, string][] = [["∞", 0.0, "#f4f1ea"], ["5", 0.075, "#f4f1ea"], ["3", 0.14, "#f4f1ea"], ["2", 0.2, "#f4f1ea"], ["1.5", 0.26, "#f4f1ea"], ["1", 0.33, "#f4f1ea"], ["0.7", 0.4, "#f4f1ea"], ["0.5", 0.47, "#f4f1ea"], ["0.3 m", 0.56, "#ff5c1c"]]
  return group(mesh(knurl(1.13, 0.99, 0.46, 84), new THREE.MeshPhysicalMaterial({ color: "#26262a", roughness: 0.55, metalness: 0.2 }), 0.12), mesh(ring(1.085, 0.99, 0.25), black(), -0.23), band(1.088, 0.19, marks))
}

function barrel() {
  const stops: [string, number, string][] = ["1.4", "2", "2.8", "4", "5.6", "8", "11", "16"].map((n, i) => [n, i * 0.062, i === 0 ? "#ff5c1c" : "#f4f1ea"])
  const b = band(1.053, 0.17, stops)
  b.position.z = 0.2
  return group(mesh(ring(1.05, 0.95, 0.7), black()), b, mesh(knurl(1.1, 0.98, 0.17, 70), black(), -0.03), mesh(ring(1.058, 0.96, 0.03, 0.006), steel(), 0.32))
}

function mount() {
  const metal = steel()
  const all = group(mesh(ring(1.05, 0.62, 0.12), black(), 0.09), mesh(ring(1.02, 0.7, 0.09), metal), mesh(ring(0.82, 0.66, 0.22), metal, -0.13))
  for (let i = 0; i < 3; i++) {
    const s = new THREE.Shape()
    s.absarc(0, 0, 0.92, 0, 0.95, false)
    s.absarc(0, 0, 0.8, 0.95, 0, true)
    const tab = mesh(new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.008, bevelThickness: 0.008, curveSegments: 24 }), metal, -0.24)
    tab.rotation.z = (i / 3) * Math.PI * 2
    all.add(tab)
    const screw = new THREE.CylinderGeometry(0.035, 0.035, 0.02, 24)
    screw.rotateX(Math.PI / 2)
    const sc = mesh(screw, brass(), -0.05)
    sc.position.x = Math.cos((i / 3) * Math.PI * 2 + 1.5) * 0.965
    sc.position.y = Math.sin((i / 3) * Math.PI * 2 + 1.5) * 0.965
    all.add(sc)
  }
  for (let i = 0; i < 8; i++) {
    const a = -Math.PI / 2 + (i - 3.5) * 0.11
    const pin = mesh(new THREE.SphereGeometry(0.026, 20, 12), brass(), -0.245)
    pin.position.x = Math.cos(a) * 0.74
    pin.position.y = Math.sin(a) * 0.74
    all.add(pin)
  }
  return all
}

export const lensParts: TakeApartPart[] = [
  { id: "ring", name: "Front ring", text: "Holds filters and keeps stray light off the glass. Its inside is matte black, so nothing bounces.", object: frontRing, whole: 0.92, apart: 4.1 },
  { id: "front", name: "Front glass", text: "Gathers the light. The purple sheen is a coating thinner than a soap bubble, which cuts reflections.", object: () => group(glass(0.76, 0.24, 0.02, 0.14, "#eaf6ff"), mesh(ring(0.82, 0.755, 0.17), black())), whole: 0.72, apart: 2.85 },
  { id: "focus", name: "Focus ring", text: "Turn it and the glass slides forwards or back. The numbers are the distance in metres.", object: focusRing, whole: 0.42, apart: 1.5 },
  {
    id: "iris", name: "Iris", text: "Nine blades that close like the pupil of an eye. A smaller hole keeps more of the picture sharp.", object: iris, whole: 0.16, apart: 0.1,
    update: (o, apart, time) => {
      const shut = 0.12 + Math.min(1, apart) * (0.36 + Math.sin(time * 0.9) * 0.24)
      o.traverse((b) => {
        if (b.name === "blade") b.rotation.z = shut
      })
    },
  },
  { id: "rear", name: "Rear glass", text: "Two elements that work as a pair. They straighten the light, so lines at the edge stay straight.", object: () => {
    const a = glass(0.62, 0.05, 0.16, 0.12, "#fff2dc")
    a.position.z = 0.15
    const b = glass(0.6, 0.16, 0.03, 0.1, "#fff2dc")
    b.position.z = -0.17
    return group(a, b, mesh(ring(0.7, 0.62, 0.52), brass()))
  }, whole: -0.18, apart: -1.15 },
  { id: "barrel", name: "Barrel", text: "Milled from one piece of aluminium. The ring around it sets how wide the iris opens.", object: barrel, whole: -0.3, apart: -2.45 },
  { id: "mount", name: "Mount", text: "Locks onto the camera with a quarter turn. The gold pins tell it which lens this is.", object: mount, whole: -0.78, apart: -3.95 },
]
