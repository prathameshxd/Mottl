"use client"

import * as React from "react"
import * as THREE from "three"

import { empty, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface HoloCardProps {
  name: string
  /** The small line under the name. */
  kind?: string
  /** Bottom left, such as 07/40. */
  number?: string
  /** Bottom right. */
  note?: string
  /**
   * Makes what lives in the card. The card face is at z = 0 and the room goes back to
   * z = -1.9, so everything in front of 0 sticks out. The room is 2.2 wide and 3.2 high.
   * Set userData.tick = (time, look) => {} on it to make it move.
   */
  object: () => THREE.Object3D
  /** The room behind the window, from the middle to the edge. */
  colors?: [string, string]
  background?: string
  className?: string
}

const W = 2.5
const H = 3.5
const RIM = 0.13

function rounded(w: number, h: number, r: number, path: THREE.Path = new THREE.Shape()) {
  const [x, y] = [w / 2, h / 2]
  path.moveTo(-x + r, -y).lineTo(x - r, -y).absarc(x - r, -y + r, r, -Math.PI / 2, 0, false)
  path.lineTo(x, y - r).absarc(x - r, y - r, r, 0, Math.PI / 2, false)
  path.lineTo(-x + r, y).absarc(-x + r, y - r, r, Math.PI / 2, Math.PI, false)
  path.lineTo(-x, -y + r).absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5, false)
  return path
}

const foilHead = /* glsl */ `
uniform vec2 tilt; varying vec3 spot;
float luck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
vec3 rainbow(float t) { return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
vec3 foil(vec2 p) {
  float t = p.x * 0.34 + p.y * 0.22 + tilt.x * 1.5 - tilt.y * 1.1;
  vec3 c = rainbow(t) * (0.35 + 0.65 * pow(0.5 + 0.5 * sin(t * 9.0 + p.y * 2.0), 2.0));
  // Every flake lights up at its own angle.
  vec2 cell = floor(p * 46.0);
  float a = luck(cell) * 6.2832;
  float hit = pow(max(0.0, cos(a + tilt.x * 13.0 + tilt.y * 11.0)), 24.0);
  float dot_ = smoothstep(0.5, 0.15, length(fract(p * 46.0) - 0.5));
  return c + rainbow(luck(cell + 7.0)) * hit * dot_ * 2.4;
}`

/** A trading card with a real room inside it. What lives there can reach out over the edge. */
export function HoloCard({ name, kind, number, note, object, colors = ["#ff5fa8", "#2a0f8f"], background = "#130b33", className }: HoloCardProps) {
  const flip = React.useRef<() => void>(() => {})
  const [front, setFront] = React.useState(true)

  const { host, state } = useStage(async (stage) => {
    const { scene, camera, sun, renderer } = stage
    const family = getComputedStyle(stage.host).fontFamily
    await document.fonts.load(`700 40px ${family}`).catch(() => undefined)
    renderer.localClippingEnabled = true
    const tilt = { value: new THREE.Vector2() }
    const foil = <T extends THREE.Material>(m: T, strength: string) => {
      m.onBeforeCompile = (s) => {
        s.uniforms.tilt = tilt
        s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 spot;").replace("#include <begin_vertex>", "#include <begin_vertex>\nspot = position;")
        s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>\n${foilHead}`).replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${strength}`)
      }
      m.customProgramCacheKey = () => strength
      return m
    }

    const rig = new THREE.Group()
    scene.add(rig)
    const frame = rounded(W, H, 0.16) as THREE.Shape
    frame.holes.push(rounded(W - RIM * 2, H - RIM * 2, 0.09, new THREE.Path()))
    const rim = new THREE.Mesh(
      new THREE.ExtrudeGeometry(frame, { depth: 0.03, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 16 }).translate(0, 0, -0.03),
      foil(new THREE.MeshPhysicalMaterial({ color: "#e9e6f4", metalness: 1, roughness: 0.22, clearcoat: 1 }), "totalEmissiveRadiance += foil(spot.xy) * 0.62;"),
    )
    rim.castShadow = true
    rig.add(rim)

    // The back: a field of foil dots with a face in it.
    const back = new THREE.Mesh(
      new THREE.ShapeGeometry(rounded(W, H, 0.16) as THREE.Shape, 16),
      foil(new THREE.MeshPhysicalMaterial({ color: "#17103a", metalness: 0.6, roughness: 0.3, clearcoat: 1, side: THREE.BackSide }), `
        vec2 g = spot.xy * 6.5; vec2 id = floor(g) + 0.5; vec2 at = id / 6.5;
        float big = 0.17 + 0.12 * sin(length(at) * 5.0 - tilt.x * 8.0);
        float eye = min(length((at - vec2(0.38, 0.32)) * vec2(1.0, 0.62)), length((at - vec2(-0.38, 0.32)) * vec2(1.0, 0.62)));
        float smile = abs(length(at - vec2(0.0, -0.05)) - 0.62) + (at.y < -0.3 ? 0.0 : 9.0);
        if (eye < 0.17 || smile < 0.09) big = 0.46;
        float in_ = step(max(abs(spot.x) - 1.1, abs(spot.y) - 1.6), 0.0);
        totalEmissiveRadiance += foil(spot.xy) * smoothstep(big, big - 0.06, length(g - id)) * 1.15 * in_;`),
    )
    back.position.z = -0.044
    rig.add(back)

    // The room is filmed by the same camera, and the window shows that film.
    const inner = new THREE.Scene()
    inner.environment = scene.environment
    const lamp = new THREE.DirectionalLight(0xffffff, 1.4)
    lamp.position.set(-2, 5, 6)
    inner.add(lamp)
    const den = new THREE.Group()
    inner.add(den)
    const film = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 })
    const walls = new THREE.Mesh(
      new THREE.BoxGeometry(W - 0.2, H - 0.2, 1.9).translate(0, 0, -0.95),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { tilt, a: { value: new THREE.Color(colors[0]) }, b: { value: new THREE.Color(colors[1]) } },
        vertexShader: "varying vec3 spot; void main() { spot = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `${foilHead}
          uniform vec3 a, b;
          void main() {
            float deep = -spot.z / 1.9;
            float r = length(spot.xy * vec2(1.0, 0.8) - vec2(0.0, 0.12));
            float ray = smoothstep(-0.15, 0.15, sin(atan(spot.y - 0.15, spot.x) * 14.0 + tilt.x * 2.0));
            bool end = spot.z < -1.89;
            vec3 c = end ? mix(a, b, smoothstep(0.15, 1.9, r)) * (0.72 + 0.4 * ray) : b * mix(0.95, 0.4, deep);
            c += foil(spot.xy + spot.z) * (end ? 0.1 : 0.05 + 0.08 * step(0.94, fract(spot.z * 5.0)));
            c += a * 0.7 * smoothstep(0.62, 0.0, r) * (end ? 1.0 : 0.0);
            gl_FragColor = vec4(c, 1.0);
          }`,
      }),
    )
    den.add(walls)
    // One stays in the room. The other is cut off at the card face, and is the part that sticks out.
    const lives = [object(), object()]
    den.add(lives[0])
    rig.add(lives[1])
    const cut = new THREE.Plane()
    lives[1].traverse((o) => {
      const m = o as THREE.Mesh
      if (!m.isMesh) return
      m.castShadow = true
      for (const one of [m.material].flat()) Object.assign(one, { clippingPlanes: [cut], clipShadows: true })
    })
    const size = { value: new THREE.Vector2(1, 1) }
    const pane = new THREE.Mesh(
      new THREE.ShapeGeometry(rounded(W - RIM * 2 + 0.02, H - RIM * 2 + 0.02, 0.09) as THREE.Shape, 16),
      new THREE.ShaderMaterial({
        uniforms: { film: { value: film.texture }, size, tilt },
        vertexShader: "varying vec3 spot; void main() { spot = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
        fragmentShader: `${foilHead}
          uniform sampler2D film; uniform vec2 size;
          void main() {
            vec3 c = texture2D(film, gl_FragCoord.xy / size).rgb;
            // One streak of light on the glass.
            float s = spot.x * 0.8 + spot.y * 0.5 - tilt.x * 3.4 + 0.9;
            c += (rainbow(s * 0.6) * 0.5 + 0.5) * (smoothstep(0.34, 0.0, abs(s)) * 0.2 + smoothstep(0.05, 0.0, abs(s - 0.5)) * 0.16);
            gl_FragColor = vec4(c, 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }`,
      }),
    )
    pane.castShadow = true
    rig.add(pane)

    // The words are printed on the glass.
    const c = document.createElement("canvas").getContext("2d")!
    c.canvas.width = 1000
    c.canvas.height = 1400
    c.scale(400, 400)
    c.fillStyle = "#fff"
    const say = (words: string, px: number, weight: number, x: number, y: number, align: CanvasTextAlign = "left") => {
      let big = px
      do c.font = `${weight} ${big}px ${family}`
      while (c.measureText(words).width > 2.05 && (big *= 0.94))
      c.textAlign = align
      c.fillText(words, x, y)
    }
    c.letterSpacing = "-0.012px"
    say(name, 0.4, 700, 0.25, 0.56)
    c.letterSpacing = "0px"
    if (kind) say(kind, 0.125, 500, 0.27, 0.76)
    if (number) say(number, 0.125, 600, 0.27, 3.24)
    if (note) say(note, 0.125, 600, 2.23, 3.24, "right")
    const ink = new THREE.CanvasTexture(c.canvas)
    ink.colorSpace = THREE.SRGBColorSpace
    ink.anisotropy = 8
    const print = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: ink, transparent: true, toneMapped: false, depthWrite: false }))
    print.position.z = 0.014
    rig.add(print)

    sun.position.set(-3, 5, 7)
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 4, bottom: -4 })
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.4 }))
    wall.position.z = -2.4
    wall.receiveShadow = true
    scene.add(wall)

    let side = 0
    const at = { x: 0.1, y: stage.reduced ? 0 : -2.6 }
    const v = { x: 0, y: 0 }
    const to = { x: 0, y: 0 }
    const look = new THREE.Vector2()
    const from = { x: 0, y: 0 }
    let held = false
    let time = 2
    const turn = (n: number) => {
      side += n
      setFront(side % 2 === 0)
      stage.wake()
    }
    flip.current = () => turn(1)
    stage.drag({
      start: () => {
        held = true
        from.x = at.x
        from.y = at.y
      },
      move: (p) => {
        to.x = from.x + p.dy * 0.007
        to.y = from.y + p.dx * 0.011
        look.set(p.x, p.y)
      },
      end: (_, tap) => {
        held = false
        if (tap) return turn(1)
        // A flick carries on to the other side.
        turn(Math.round((at.y + v.y * 0.16) / Math.PI) - side)
      },
      hover: (p) => {
        look.set(p?.x ?? 0, p?.y ?? 0)
      },
    })

    return {
      resize: () => {
        camera.position.set(0, 0, stage.fit(3.5, 4.2))
        camera.lookAt(0, 0, 0)
        const paper = stage.host.querySelector("canvas")!
        size.value.set(paper.width, paper.height)
        film.setSize(paper.width, paper.height)
      },
      frame: (dt) => {
        if (!stage.reduced) time += dt
        if (!held) {
          to.x = -look.y * 0.3 + (stage.reduced ? 0 : Math.sin(time * 0.8) * 0.06)
          to.y = side * Math.PI + look.x * 0.5 + (stage.reduced ? 0 : Math.sin(time * 0.6) * 0.16)
        }
        for (const k of ["x", "y"] as const) {
          if (stage.reduced) at[k] = to[k]
          else {
            v[k] += ((to[k] - at[k]) * (held ? 260 : 52) - v[k] * (held ? 30 : 9.5)) * dt
            at[k] += v[k] * dt
          }
        }
        at.x = THREE.MathUtils.clamp(at.x, -1.1, 1.1)
        rig.rotation.set(at.x, at.y, 0)
        rig.updateMatrixWorld()
        den.rotation.copy(rig.rotation)
        tilt.value.set(at.y, at.x)
        cut.setFromNormalAndCoplanarPoint(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0, 0.004)).applyMatrix4(rig.matrixWorld)
        for (const o of lives) o.userData.tick?.(time, look)
        if (Math.cos(at.y) * Math.cos(at.x) > -0.1) {
          renderer.setRenderTarget(film)
          renderer.render(inner, camera)
          renderer.setRenderTarget(null)
        }
        return !stage.reduced
      },
      dispose: () => {
        flip.current = () => {}
        inner.environment = null
        empty(inner)
        film.dispose()
      },
    }
  }, { background, fov: 24 })

  return (
    <button
      type="button"
      data-slot="holo-card"
      data-state={state}
      aria-pressed={!front}
      aria-label={`${[name, kind, number, note].filter(Boolean).join(", ")}. Turn the card over`}
      // Pointers are handled on the canvas, so only the keyboard gets here.
      onClick={(e) => e.detail === 0 && flip.current()}
      className={cn("relative isolate block h-[32rem] w-full cursor-grab overflow-hidden rounded-[2rem] outline-none focus-visible:ring-4 focus-visible:ring-ring active:cursor-grabbing sm:h-[38rem]", className)}
      style={{ background }}
    >
      {state === "failed" ? <span className="absolute inset-0 grid place-items-center text-4xl font-bold text-white">{name}</span> : null}
      <span ref={host} aria-hidden="true" className="absolute inset-0 select-none" />
    </button>
  )
}
