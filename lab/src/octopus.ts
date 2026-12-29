import * as THREE from "three"

const ARMS = 8
const RINGS = 34
const SIDES = 14
const CUPS = 13

/** An octopus for the trading card. Its front arms reach out through the window. */
export function octopus() {
  const all = new THREE.Group()
  const body = new THREE.Group()
  all.add(body)
  body.position.set(0, 0.18, -0.6)
  const skin = new THREE.MeshPhysicalMaterial({ color: "#ff6a3d", roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.08, iridescence: 1, iridescenceIOR: 1.7, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, sheen: 1, sheenColor: new THREE.Color("#ff2fa0") })
  const pale = new THREE.MeshPhysicalMaterial({ color: "#ffd9c7", roughness: 0.3, clearcoat: 1 })
  const white = new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.1, clearcoat: 1 })
  const black = new THREE.MeshPhysicalMaterial({ color: "#0c0718", roughness: 0.05, clearcoat: 1 })

  const outline = [[0, 1.02], [0.2, 1.0], [0.4, 0.88], [0.53, 0.66], [0.55, 0.42], [0.46, 0.2], [0.36, 0.04], [0.37, -0.12], [0.3, -0.26], [0, -0.32]].map(([x, y]) => new THREE.Vector2(x, y))
  const head = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(outline).getPoints(60), 56), skin)
  body.add(head)
  const eyes = [-1, 1].map((s) => {
    const eye = new THREE.Group()
    eye.position.set(s * 0.25, 0.13, 0.33)
    eye.add(new THREE.Mesh(new THREE.SphereGeometry(0.165, 32, 24), white))
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.105, 32, 24), black)
    pupil.scale.z = 0.5
    const spark = new THREE.Mesh(new THREE.SphereGeometry(0.028, 16, 12), new THREE.MeshBasicMaterial({ color: "#fff" }))
    eye.add(pupil, spark)
    body.add(eye)
    return { pupil, spark }
  })

  const arms = Array.from({ length: ARMS }, (_, i) => {
    const g = new THREE.BufferGeometry()
    const n = (RINGS + 1) * (SIDES + 1)
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3))
    const index: number[] = []
    for (let r = 0; r < RINGS; r++)
      for (let s = 0; s < SIDES; s++) {
        const a = r * (SIDES + 1) + s
        index.push(a, a + 1, a + SIDES + 1, a + 1, a + SIDES + 2, a + SIDES + 1)
      }
    g.setIndex(index)
    const mesh = new THREE.Mesh(g, skin)
    mesh.frustumCulled = false
    body.add(mesh)
    return { g, way: ((i + 0.5) / ARMS) * Math.PI * 2 }
  })
  const cups = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 14, 10), pale, ARMS * CUPS)
  cups.frustumCulled = false
  body.add(cups)

  // Bubbles, a few of them in front of the glass.
  const bubble = new THREE.MeshPhysicalMaterial({ color: "#cfe4ff", metalness: 0.15, roughness: 0.02, clearcoat: 1, iridescence: 1, iridescenceIOR: 2, transparent: true, opacity: 0.5 })
  const bubbles = Array.from({ length: 12 }, (_, i) => {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.035 + ((i * 37) % 10) * 0.009, 24, 16), bubble)
    b.userData = { x: Math.sin(i * 4.7) * 0.95, z: -1.6 + ((i * 53) % 12) * 0.18, off: ((i * 29) % 12) / 12 }
    all.add(b)
    return b
  })

  const [e, up, T, N, B, p] = Array.from({ length: 6 }, () => new THREE.Vector3())
  const m = new THREE.Matrix4()
  all.userData.tick = (time: number, look: THREE.Vector2) => {
    body.position.y = 0.18 + Math.sin(time * 1.2) * 0.05
    head.scale.set(1 + Math.sin(time * 1.8) * 0.025, 1 - Math.sin(time * 1.8) * 0.02, 1 + Math.sin(time * 1.8) * 0.025)
    const shut = time % 4.3 < 0.13 ? 0.1 : 1
    eyes.forEach(({ pupil, spark }) => {
      const [x, y] = [look.x * 0.06, look.y * 0.06]
      pupil.position.set(x, y, 0.115)
      pupil.scale.y = shut
      spark.position.set(x + 0.035, y + 0.04, 0.168)
      spark.scale.setScalar(shut)
    })
    arms.forEach(({ g, way }, k) => {
      const pos = g.attributes.position.array as Float32Array
      const nor = g.attributes.normal.array as Float32Array
      // The ones in front are longer.
      const near = Math.sin(way) * 0.5 + 0.5
      const long = 1.5 + near * 0.85
      p.set(Math.cos(way) * 0.22, -0.16, Math.sin(way) * 0.22)
      for (let r = 0; r <= RINGS; r++) {
        const s = r / RINGS
        const yaw = way + Math.sin(time * 0.9 + k * 2.1 + s * 3) * 0.55 * s
        const lift = -0.7 + 0.9 * s + 3.4 * s ** 4 + Math.sin(time * 1.15 + k * 1.7 - s * 4) * 0.45 * s
        e.set(Math.cos(yaw), 0, Math.sin(yaw))
        up.set(0, 1, 0)
        T.copy(e).multiplyScalar(Math.cos(lift)).addScaledVector(up, Math.sin(lift))
        N.copy(e).multiplyScalar(-Math.sin(lift)).addScaledVector(up, Math.cos(lift))
        B.crossVectors(T, N)
        const fat = 0.165 * (1 - s) ** 0.75 + 0.016
        for (let q = 0; q <= SIDES; q++) {
          const a = (q / SIDES) * Math.PI * 2
          const o = (r * (SIDES + 1) + q) * 3
          const [ca, sa] = [Math.cos(a), Math.sin(a)]
          nor[o] = N.x * ca + B.x * sa
          nor[o + 1] = N.y * ca + B.y * sa
          nor[o + 2] = N.z * ca + B.z * sa
          // Flat below, where the suckers are.
          const f = fat * (ca < 0 ? 1 + ca * 0.25 : 1)
          pos[o] = p.x + nor[o] * f
          pos[o + 1] = p.y + nor[o + 1] * f
          pos[o + 2] = p.z + nor[o + 2] * f
        }
        const cup = (r - 4) / 2
        if (Number.isInteger(cup) && cup >= 0 && cup < CUPS) {
          const z = fat * 0.42
          m.makeBasis(T, N, B).scale(new THREE.Vector3(z, z * 0.6, z)).setPosition(p.x - N.x * fat * 0.74, p.y - N.y * fat * 0.74, p.z - N.z * fat * 0.74)
          cups.setMatrixAt(k * CUPS + cup, m)
        }
        p.addScaledVector(T, long / RINGS)
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true
    })
    cups.instanceMatrix.needsUpdate = true
    for (const b of bubbles) {
      const y = (b.userData.off + time * 0.07) % 1
      b.position.set(b.userData.x + Math.sin(time * 1.3 + b.userData.off * 9) * 0.05, -1.5 + y * 3, b.userData.z)
      b.scale.setScalar(Math.min(1, y * 8, (1 - y) * 8))
    }
  }
  return all
}
