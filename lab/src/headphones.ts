import * as THREE from "three"

/** A pair of headphones for the box. */
export function headphones() {
  const all = new THREE.Group()
  const shell = new THREE.MeshPhysicalMaterial({ color: "#ff5a1f", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.12 })
  const soft = new THREE.MeshPhysicalMaterial({ color: "#2a1712", roughness: 0.75, sheen: 1, sheenColor: new THREE.Color("#a06a55") })
  const metal = new THREE.MeshPhysicalMaterial({ color: "#f3ece6", metalness: 1, roughness: 0.2 })
  const arc = new THREE.CatmullRomCurve3(Array.from({ length: 21 }, (_, i) => {
    const a = (i / 20) * Math.PI
    return new THREE.Vector3(Math.cos(a) * 0.56, 0.06 + Math.sin(a) * 0.6, 0)
  }))
  const band = new THREE.Mesh(new THREE.TubeGeometry(arc, 80, 0.055, 16), shell)
  band.scale.z = 2.1
  const cushion = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arc.getPoints(40).slice(12, 29).map((p) => p.multiplyScalar(0.9))), 50, 0.05, 16), soft)
  cushion.scale.z = 1.9
  all.add(band, cushion)
  for (const s of [-1, 1]) {
    const cup = new THREE.Group()
    const side = [[0, 0.17], [0.16, 0.17], [0.27, 0.14], [0.325, 0.07], [0.33, 0], [0.31, -0.05], [0, -0.05]].map(([x, y]) => new THREE.Vector2(x, y))
    const back = new THREE.Mesh(new THREE.LatheGeometry(new THREE.SplineCurve(side.slice(0, 6)).getPoints(40), 56), shell)
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 48), metal)
    cap.position.y = 0.172
    const pad = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.1, 24, 56), soft)
    pad.rotation.x = Math.PI / 2
    pad.position.y = -0.09
    const cloth = new THREE.Mesh(new THREE.CircleGeometry(0.2, 40), soft)
    cloth.rotation.x = Math.PI / 2
    cloth.position.y = -0.07
    cup.add(back, cap, pad, cloth)
    cup.scale.z = 1.18
    cup.rotation.set(0, 0, -s * Math.PI / 2)
    cup.position.set(s * 0.5, -0.24, 0)
    const rod = new THREE.Mesh(new THREE.CapsuleGeometry(0.028, 0.26, 8, 16), metal)
    rod.position.set(s * 0.56, 0.0, 0)
    all.add(cup, rod)
  }
  all.rotation.z = 0.12
  const holder = new THREE.Group()
  holder.add(all)
  return holder
}
