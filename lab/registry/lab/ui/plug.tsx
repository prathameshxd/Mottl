"use client"

import * as React from "react"
import * as THREE from "three"
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js"

import { shadowFloor, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface PlugProps {
  /** What gets connected, for screen readers. */
  label: string
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  background?: string
  /** The two cables. */
  colors?: [plug: string, socket: string]
  /** The light that runs through when it is connected. */
  spark?: string
  children?: React.ReactNode
  className?: string
}

/** A thick cable: a smooth curve whose two middle points hang on springs, so it sags and swings but never kinks. */
class Cable {
  mid = [new THREE.Vector3(), new THREE.Vector3()]
  speed = [new THREE.Vector3(), new THREE.Vector3()]
  curve = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, () => new THREE.Vector3()), false, "centripetal")
  private bow = new THREE.CubicBezierCurve3()
  private want = new THREE.Vector3()
  constructor(public long: number) {}
  step(dt: number, from: THREE.Vector3, to: THREE.Vector3, way: THREE.Vector3, floor: number, still: boolean) {
    const slack = Math.max(0, this.long - from.distanceTo(to))
    const reach = this.long * 0.27
    this.mid.forEach((m, i) => {
      if (i) this.want.copy(to).addScaledVector(way, reach)
      else this.want.copy(from).addScaledVector(way, -reach)
      this.want.y -= slack * (i ? 0.62 : 0.8)
      if (still) return void m.copy(this.want)
      this.speed[i].addScaledVector(this.want.sub(m), 58 * dt).multiplyScalar(Math.exp(-4.2 * dt))
      m.addScaledVector(this.speed[i], dt)
    })
    this.bow.v0.copy(from)
    this.bow.v1.copy(this.mid[0])
    this.bow.v2.copy(this.mid[1])
    // It leaves the plug straight before it bends.
    this.bow.v3.copy(to).addScaledVector(way, 0.3)
    this.curve.points.forEach((p, i, all) => {
      if (i === all.length - 1) p.copy(to)
      else this.bow.getPoint(i / (all.length - 2), p)
      // Lies down on the floor softly.
      p.y = floor + Math.log(1 + Math.exp((p.y - floor) * 4)) / 4
    })
  }
}

/** A plug on a cable. Pull it into the socket and light runs through. Pull it out and it swings loose. */
export function Plug({ label, checked, onCheckedChange, background = "#2b44ff", colors = ["#ffd21f", "#f5f3ee"], spark = "#ffffff", children, className }: PlugProps) {
  const now = React.useRef({ checked, onCheckedChange })
  const { host, stage, state } = useStage((stage) => {
    const { scene, camera, sun } = stage
    const floor = -1.75
    scene.add(shadowFloor(floor - 0.14, 0.32))
    Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 6, bottom: -6, far: 34 })
    sun.position.set(-3, 11, 5)
    const pulse = { value: -1 }
    const lit = { value: 0 }
    const plastic = (color: string, more: THREE.MeshPhysicalMaterialParameters = {}) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.32, clearcoat: 0.7, clearcoatRoughness: 0.18, ...more })
    const metal = new THREE.MeshPhysicalMaterial({ color: "#e9e4da", metalness: 1, roughness: 0.16 })
    const dark = new THREE.MeshPhysicalMaterial({ color: "#0c0c12", roughness: 0.5 })
    const shade = (m: THREE.Mesh) => ((m.castShadow = m.receiveShadow = true), m)
    const put = (g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
      const one = shade(new THREE.Mesh(g, m))
      one.position.set(x, y, z)
      return one
    }
    const lying = (r1: number, r2: number, l: number) => new THREE.CylinderGeometry(r1, r2, l, 40).rotateZ(-Math.PI / 2)

    // The front of the plug is at x = 0 and the cable leaves on the left.
    const male = new THREE.Group()
    const skin = plastic(colors[0])
    male.add(put(new RoundedBoxGeometry(1.15, 1.02, 0.86, 8, 0.2), skin, -0.62))
    for (const x of [-0.95, -0.8, -0.65]) male.add(put(new RoundedBoxGeometry(0.06, 1.07, 0.6, 4, 0.03), plastic(new THREE.Color(colors[0]).multiplyScalar(0.72).getStyle()), x))
    male.add(put(lying(0.25, 0.15, 0.46), skin, -1.38))
    for (const y of [-0.24, 0.24]) {
      male.add(put(new THREE.CapsuleGeometry(0.085, 0.5, 8, 20).rotateZ(Math.PI / 2), metal, 0.2, y))
      male.add(put(lying(0.13, 0.13, 0.1), dark, -0.02, y))
    }
    const female = new THREE.Group()
    const shell = plastic(colors[1])
    female.add(put(new RoundedBoxGeometry(1.35, 1.3, 1.08, 8, 0.24), shell, 0.68))
    female.add(put(new RoundedBoxGeometry(0.06, 1.0, 0.8, 4, 0.03), dark, 0.0))
    for (const y of [-0.24, 0.24]) female.add(put(new THREE.TorusGeometry(0.115, 0.03, 12, 32).rotateY(Math.PI / 2), metal, -0.03, y))
    female.add(put(lying(0.16, 0.28, 0.46), shell, 1.5))
    const lamp = new THREE.MeshBasicMaterial({ color: "#3a3a44", toneMapped: false })
    const eye = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 16, 48), lamp)
    eye.position.set(0.72, 0, 0.55)
    female.add(eye)
    scene.add(male, female)

    // The light runs from the left cable into the right one.
    const cord = (color: string, first: boolean) => {
      const m = plastic(color, { roughness: 0.42 })
      m.onBeforeCompile = (s) => {
        s.uniforms.pulse = pulse
        s.uniforms.lit = lit
        s.uniforms.spark = { value: new THREE.Color(spark) }
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float along;").replace("#include <begin_vertex>", "#include <begin_vertex>\nalong = uv.x;")
        s.fragmentShader = s.fragmentShader
          .replace("#include <common>", "#include <common>\nvarying float along; uniform float pulse, lit; uniform vec3 spark;")
          .replace("#include <emissivemap_fragment>", `float way = ${first ? "along * 0.5" : "1.0 - along * 0.5"};
            float ball = exp(-pow((way - pulse) * 17.0, 2.0)) + exp(-pow((way - pulse + 0.42) * 17.0, 2.0)) * 0.7;
            totalEmissiveRadiance += spark * ball * lit * 2.6;`)
      }
      const mesh = shade(new THREE.Mesh(new THREE.BufferGeometry(), m))
      mesh.frustumCulled = false
      scene.add(mesh)
      return mesh
    }
    const cords = [cord(colors[0], true), cord(colors[1], false)]
    const flash = new THREE.PointLight(spark, 0, 6)
    scene.add(flash)

    let reach = 5
    const ends = [new THREE.Vector3(), new THREE.Vector3()]
    const joint = new THREE.Vector3(0.1, 0.15, 0)
    const rest = [new THREE.Vector3(), new THREE.Vector3()]
    const p = [new THREE.Vector3(-1.4, 0, 0), new THREE.Vector3(1.4, 0, 0)]
    const speed = [new THREE.Vector3(), new THREE.Vector3()]
    const turn = [0, 0]
    const spin = [0, 0]
    let cables: Cable[] | null = null
    let held = false
    let joined = now.current.checked
    let ready = false
    const grab = new THREE.Vector3()
    const aim = new THREE.Vector3()
    // Where the hand was when it took hold of the joined plug.
    const base = new THREE.Vector3()
    let wait = 0
    const flat = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
    const v = new THREE.Vector3()
    const mouth = new THREE.Vector3()
    const place = (q: { x: number; y: number }, out: THREE.Vector3) => stage.ray(q).ray.intersectPlane(flat, out) ?? out
    const change = (on: boolean) => {
      if (on !== now.current.checked) now.current.onCheckedChange(on)
    }
    const over = (q: { x: number; y: number }) => {
      place(q, v)
      return Math.hypot((v.x - p[0].x + 0.55) / 1.35, v.y - p[0].y) < 0.95
    }
    stage.drag({
      start: (q) => {
        if (!over(q)) return false
        held = true
        grab.copy(p[0]).sub(v)
        aim.copy(p[0])
        base.copy(p[0])
        stage.host.style.cursor = "grabbing"
        return true
      },
      move: (q) => {
        if (!held) return
        place(q, aim).add(grab)
        aim.y = Math.max(aim.y, floor + 0.5)
        if (joined && aim.distanceTo(base) > 0.95) {
          joined = false
          wait = 0.45
          speed[1].x += 5
          change(false)
        }
      },
      end: (_q, tap) => {
        stage.host.style.cursor = ""
        if (held && tap) change(!now.current.checked)
        held = false
      },
      hover: (q) => {
        stage.host.style.cursor = q && over(q) ? "grab" : ""
      },
    })
    const way = new THREE.Vector3()
    const tick = (dt: number) => {
      const on = now.current.checked
      if (on !== joined && !held) {
        joined = on
        if (!on) {
          speed[0].set(-7, 2.4, 0)
          speed[1].set(4, 1, 0)
          spin[0] = 5
        }
      }
      wait -= dt
      const near = !joined && held && wait < 0 && mouth.copy(p[1]).distanceTo(aim) < 0.95
      if (near) {
        joined = true
        base.copy(aim)
        pulse.value = 0.3
        lit.value = 1
        change(true)
      }
      for (const i of [0, 1]) {
        const to = joined ? joint : i ? rest[1] : held ? aim : rest[0]
        const stiff = joined ? 420 : held && !i ? 620 : 46
        const damp = joined ? 26 : held && !i ? 40 : 4.6
        speed[i].addScaledVector(v.copy(to).sub(p[i]), stiff * dt).multiplyScalar(Math.exp(-damp * dt))
        if (joined && held) speed[i].addScaledVector(v.copy(aim).sub(base), 130 * dt)
        p[i].addScaledVector(speed[i], dt)
        // Straight in the socket, loose and hanging outside.
        const close = joined ? 1 : THREE.MathUtils.clamp(1.6 - p[0].distanceTo(p[1]) * 0.5, 0, 1)
        const hang = (i ? 0.2 : -0.34) * (1 - close) + THREE.MathUtils.clamp(speed[i].y * 0.05, -0.5, 0.5) * (1 - close)
        spin[i] += ((hang - turn[i]) * 130 - spin[i] * 9) * dt
        turn[i] += spin[i] * dt
      }
    }
    return {
      resize: () => {
        const wide = camera.aspect > 1.25
        const w = wide ? 9.4 : 6.2
        const back = stage.fit(w, 4.2)
        camera.position.set(-back * 0.1, back * 0.2, back * 0.97)
        camera.lookAt(0, -0.3, 0)
        reach = (back * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect) + 0.9
        ends[0].set(-reach, -0.9, 0.2)
        ends[1].set(reach, 0.5, -0.4)
        rest[0].set(wide ? -1.35 : -0.75, wide ? -0.85 : -1.05, 0.15)
        rest[1].set(wide ? 1.3 : 0.75, wide ? 0.35 : 0.55, 0)
        if (!cables) for (const i of [0, 1]) p[i].copy(joined ? joint : rest[i])
        cables = [0, 1].map((i) => new Cable(reach + (i ? 0.1 : 0.5)))
        ready = false
      },
      frame: (dt) => {
        if (!cables) return
        const steps = ready ? 2 : 90
        for (let n = 0; n < (stage.reduced ? 90 : steps); n++) {
          const d = ready ? Math.max(0.004, dt / 2) : 1 / 90
          tick(d)
          if (stage.reduced && n > 40) for (const s of speed) s.set(0, 0, 0)
          for (const i of [0, 1]) {
            way.set(i ? 1 : -1, 0, 0).applyAxisAngle(v.set(0, 0, 1), turn[i])
            mouth.copy(p[i]).addScaledVector(way, 1.5)
            cables[i].step(d, ends[i], mouth, way, floor, !ready && n < 5)
          }
        }
        ready = true
        male.position.copy(p[0])
        male.rotation.z = turn[0]
        female.position.copy(p[1])
        female.rotation.z = turn[1]
        cords.forEach((m, i) => {
          m.geometry.dispose()
          m.geometry = new THREE.TubeGeometry(cables![i].curve, 110, 0.14, 16)
        })
        const want = joined ? 1 : 0
        lit.value += (want - lit.value) * (stage.reduced ? 1 : 1 - Math.exp(-dt * (want ? 9 : 5)))
        if (!joined) pulse.value = 0.3
        else if (!stage.reduced) pulse.value = (pulse.value + dt * 0.42) % 1.42
        lamp.color.set("#3a3a44").lerp(new THREE.Color("#4dff9d").multiplyScalar(1.5), lit.value)
        flash.position.set(p[1].x, p[1].y + 0.2, 1.1)
        flash.intensity = joined && !stage.reduced ? Math.exp(-Math.max(0, pulse.value - 0.3) * 9) * 26 * (pulse.value >= 0.3 && pulse.value < 0.9 ? 1 : 0) : 0
        if (stage.reduced) return false
        let busy = joined || held
        for (const s of speed) busy ||= s.length() > 0.02
        for (const c of cables) busy ||= c.speed.some((s) => s.length() > 0.02)
        return busy
      },
    }
  }, { background, fov: 22 })
  React.useEffect(() => {
    now.current = { checked, onCheckedChange }
    stage.current?.wake()
  })
  return (
    <div data-slot="plug" data-state={state} className={cn("relative isolate h-[25rem] w-full overflow-hidden rounded-[2rem] has-focus-visible:outline-3 has-focus-visible:outline-offset-4 has-focus-visible:outline-ring", className)} style={{ background }}>
      <input type="checkbox" role="switch" aria-label={label} checked={checked} onChange={(e) => onCheckedChange(e.target.checked)} className={state === "failed" ? "absolute bottom-6 right-6 size-8" : "sr-only"} />
      <div ref={host} className="absolute inset-0 select-none" />
      {children ? <div className="pointer-events-none absolute inset-x-0 top-0 p-5 sm:p-7">{children}</div> : null}
    </div>
  )
}
