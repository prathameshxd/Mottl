import * as THREE from "three"

/** Paints a label or any other flat picture. */
export function paint(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  draw(canvas.getContext("2d")!)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}
const mesh = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(g, m)
  o.position.set(x, y, z)
  return o
}
const group = (...all: THREE.Object3D[]) => new THREE.Group().add(...all)
const display = '"Funnel Display", "Hanken Grotesk", sans-serif'
const text = (c: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, colour: string, weight = 800, align: CanvasTextAlign = "center") => {
  c.font = `${weight} ${size}px ${display}`
  c.textAlign = align
  c.textBaseline = "middle"
  c.fillStyle = colour
  c.fillText(s, x, y)
}

export function orange() {
  const g = new THREE.SphereGeometry(0.42, 64, 48)
  const skin = paint(512, 256, (c) => {
    c.fillStyle = "#808080"
    c.fillRect(0, 0, 512, 256)
    for (let i = 0; i < 5200; i++) {
      c.fillStyle = `rgba(0,0,0,${0.25 + Math.random() * 0.4})`
      c.beginPath()
      c.arc(Math.random() * 512, Math.random() * 256, 0.6 + Math.random() * 1.1, 0, 7)
      c.fill()
    }
  })
  skin.wrapS = skin.wrapT = THREE.RepeatWrapping
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) * 0.95 - Math.exp(-(p.getX(i) ** 2 + p.getZ(i) ** 2) * 60) * Math.sign(p.getY(i)) * 0.03)
  g.computeVertexNormals()
  const peel = new THREE.MeshPhysicalMaterial({ color: "#ff7a0a", roughness: 0.42, bumpMap: skin, bumpScale: 1.4, clearcoat: 0.35, clearcoatRoughness: 0.4 })
  return group(mesh(g, peel), mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.035, 5), new THREE.MeshStandardMaterial({ color: "#4d6b2a", roughness: 0.8 }), 0, 0.385))
}

export function milk() {
  const side = (front: boolean) =>
    paint(300, 420, (c) => {
      c.fillStyle = "#fdfdfb"
      c.fillRect(0, 0, 300, 420)
      c.fillStyle = "#1f4fe0"
      c.beginPath()
      c.moveTo(0, 250)
      c.bezierCurveTo(80, 190, 150, 320, 300, 235)
      c.lineTo(300, 420)
      c.lineTo(0, 420)
      c.fill()
      if (front) {
        text(c, "milk", 150, 122, 122, "#1f4fe0")
        text(c, "1 litre", 150, 355, 40, "#fff", 600)
      } else {
        text(c, "Shake", 150, 110, 58, "#1f4fe0")
        text(c, "me first", 150, 172, 58, "#1f4fe0")
      }
    })
  const mat = (map: THREE.Texture | null, color = "#fdfdfb") => new THREE.MeshPhysicalMaterial({ map, color: map ? "#fff" : color, roughness: 0.42, clearcoat: 0.25 })
  const a = mat(side(true))
  const b = mat(side(false))
  const w = mat(null)
  const body = mesh(new THREE.BoxGeometry(0.7, 0.95, 0.7), [b, b, w, w, a, a] as unknown as THREE.Material, 0, -0.17)
  const roof = new THREE.BufferGeometry()
  const h = 0.35
  const y0 = 0.305
  const y1 = 0.56
  const v = [
    [-h, y0, h], [h, y0, h], [h, y1, 0.02], [-h, y0, h], [h, y1, 0.02], [-h, y1, 0.02],
    [h, y0, -h], [-h, y0, -h], [-h, y1, -0.02], [h, y0, -h], [-h, y1, -0.02], [h, y1, -0.02],
    [h, y0, h], [h, y0, -h], [h - 0.12, y1, 0], [-h, y0, -h], [-h, y0, h], [-h + 0.12, y1, 0],
  ].flat()
  roof.setAttribute("position", new THREE.Float32BufferAttribute(v, 3))
  roof.computeVertexNormals()
  return group(body, mesh(roof, new THREE.MeshPhysicalMaterial({ color: "#1f4fe0", roughness: 0.42, side: THREE.DoubleSide })), mesh(new THREE.BoxGeometry(0.7, 0.12, 0.045), w, 0, 0.6))
}

export function tin() {
  const label = paint(1024, 320, (c) => {
    c.fillStyle = "#e02a1c"
    c.fillRect(0, 0, 1024, 320)
    c.fillStyle = "#fff4dc"
    c.fillRect(0, 0, 1024, 26)
    c.fillRect(0, 294, 1024, 26)
    for (const x of [256, 768]) {
      text(c, "Pomodori", x, 132, 96, "#fff4dc")
      text(c, "peeled plum tomatoes", x, 212, 34, "#fff4dc", 600)
      c.fillStyle = "#1d7a3c"
      c.beginPath()
      c.ellipse(x + 250, 160, 36, 15, 0.7, 0, 7)
      c.fill()
    }
  })
  const steel = new THREE.MeshStandardMaterial({ color: "#d9dadd", metalness: 1, roughness: 0.26 })
  const paper = new THREE.MeshPhysicalMaterial({ map: label, roughness: 0.5, clearcoat: 0.2 })
  const lid = [[0, 0.5], [0.12, 0.5], [0.13, 0.49], [0.22, 0.49], [0.23, 0.5], [0.33, 0.5], [0.35, 0.485], [0.375, 0.485], [0.38, 0.525], [0.4, 0.525], [0.405, 0.48], [0.385, 0.46]].map(([x, y]) => new THREE.Vector2(x, y))
  const top = mesh(new THREE.LatheGeometry(lid, 64), new THREE.MeshStandardMaterial({ color: "#d9dadd", metalness: 1, roughness: 0.26, side: THREE.DoubleSide }))
  const bottom = top.clone()
  bottom.rotation.x = Math.PI
  return group(mesh(new THREE.CylinderGeometry(0.385, 0.385, 0.95, 64, 1, true), steel), mesh(new THREE.CylinderGeometry(0.391, 0.391, 0.84, 64, 1, true), paper), top, bottom)
}

export function baguette() {
  const g = new THREE.CapsuleGeometry(0.25, 1.7, 24, 40, 40)
  const p = g.attributes.position
  const colour = new Float32Array(p.count * 3)
  const crust = new THREE.Color("#b8692a")
  const pale = new THREE.Color("#efc98d")
  const c = new THREE.Color()
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)]
    // Slashes across the top, where the pale crumb opens up.
    const s = ((y * 2.6 + x * 1.7 + 20) % 1) - 0.5
    const open = Math.exp(-(s * s) / 0.022) * THREE.MathUtils.smoothstep(z, 0.02, 0.2) * (Math.abs(y) < 0.95 ? 1 : 0)
    const k = (1 + open * 0.16) * (1 - (Math.abs(y) / 1.1) ** 4 * 0.24)
    p.setXYZ(i, x * k, y, z * (z < 0 ? 0.72 : 1) * k)
    c.copy(crust).lerp(pale, Math.min(1, open * 0.95 + (z < -0.1 ? 0.35 : 0) + Math.random() * 0.05))
    colour.set([c.r, c.g, c.b], i * 3)
  }
  g.setAttribute("color", new THREE.BufferAttribute(colour, 3))
  g.computeVertexNormals()
  return group(mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.72 })))
}

export function jam() {
  const label = paint(512, 256, (c) => {
    c.fillStyle = "#fffaf0"
    c.fillRect(0, 0, 512, 256)
    text(c, "Plum", 256, 100, 96, "#5b1038")
    text(c, "jam, with bits", 256, 180, 40, "#5b1038", 600)
  })
  const jelly = new THREE.MeshPhysicalMaterial({ color: "#6d0f3f", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, emissive: "#3c0420", emissiveIntensity: 0.5 })
  const pot = [[0, -0.36], [0.29, -0.36], [0.345, -0.33], [0.36, -0.27], [0.36, 0.17], [0.345, 0.225], [0.29, 0.255], [0, 0.255]].map(([x, y]) => new THREE.Vector2(x, y))
  const check = paint(256, 64, (c) => {
    c.fillStyle = "#fff"
    c.fillRect(0, 0, 256, 64)
    c.fillStyle = "rgba(214,31,44,.55)"
    for (let i = 0; i < 8; i++) c.fillRect(i * 32, 0, 16, 64)
    for (let i = 0; i < 2; i++) c.fillRect(0, i * 32, 256, 16)
  })
  check.wrapS = check.wrapT = THREE.RepeatWrapping
  const roundLid = new THREE.MeshPhysicalMaterial({ map: check, roughness: 0.35, clearcoat: 0.6 })
  return group(
    mesh(new THREE.LatheGeometry(pot, 64), jelly),
    mesh(new THREE.CylinderGeometry(0.364, 0.364, 0.31, 64, 1, true, -1, 2), new THREE.MeshStandardMaterial({ map: label, roughness: 0.7 }), 0, -0.06),
    mesh(new THREE.CylinderGeometry(0.33, 0.33, 0.13, 64), roundLid, 0, 0.32),
  )
}

export function cheese() {
  const s = new THREE.Shape()
  s.moveTo(-0.55, -0.3)
  s.quadraticCurveTo(-0.62, 0, -0.55, 0.3)
  s.lineTo(0.55, 0)
  s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.44, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 16 })
  g.center()
  g.rotateX(-Math.PI / 2)
  const inside = new THREE.MeshPhysicalMaterial({ color: "#ffc845", roughness: 0.45, clearcoat: 0.2 })
  const hole = new THREE.MeshStandardMaterial({ color: "#d9972a", roughness: 0.6 })
  const all: THREE.Object3D[] = [mesh(g, inside)]
  for (const [x, z, r] of [[-0.3, 0.05, 0.09], [-0.05, -0.05, 0.065], [0.17, 0.02, 0.05], [-0.38, -0.14, 0.05], [-0.16, 0.13, 0.045]]) {
    const h = mesh(new THREE.SphereGeometry(r, 24, 16), hole, x, 0.235, z)
    h.scale.y = 0.12
    all.push(h)
  }
  return group(...all)
}
