"use client"

import * as React from "react"
import * as THREE from "three"

export interface StagePoint {
  /** Where the pointer is on the canvas, from -1 to 1, up being positive. */
  x: number
  y: number
  /** How far it has moved since it went down, in pixels. */
  dx: number
  dy: number
}

export interface StageDrag {
  /** Return true to hold the page still, for when a finger has picked something up. */
  start?: (p: StagePoint) => boolean | void
  move?: (p: StagePoint) => void
  end?: (p: StagePoint, tap: boolean) => void
  /** A mouse passing over, with nothing pressed. Null when it leaves. */
  hover?: (p: StagePoint | null) => void
}

export interface Stage {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  renderer: THREE.WebGLRenderer
  /** The main light, which throws the shadow. */
  sun: THREE.DirectionalLight
  host: HTMLElement
  width: number
  height: number
  /** The person has asked for less motion: go straight to the end. */
  reduced: boolean
  /** Starts drawing again after everything came to rest. */
  wake: () => void
  /** How far back the camera has to be to see something this big. */
  fit: (width: number, height: number) => number
  /** A ray from the camera through a point on the canvas. */
  ray: (p: { x: number; y: number }) => THREE.Raycaster
  /** Where a place in the scene is on the canvas, in pixels. */
  pixel: (v: THREE.Vector3) => { x: number; y: number }
  drag: (handlers: StageDrag) => void
}

export interface Act {
  /** Draws one frame. Return true while something still moves. */
  frame: (dt: number, time: number) => boolean | void
  resize?: () => void
  dispose?: () => void
}

/** A photo studio: big soft lamps in a grey room, which is what glass, metal and foil reflect. */
function studio() {
  const room = new THREE.Scene()
  const lamp = (power: number, w: number, h: number, x: number, y: number, z: number, tint = 0xffffff) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(tint).multiplyScalar(power), side: THREE.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  room.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 16), new THREE.MeshBasicMaterial({ color: 0x8b8b90, side: THREE.BackSide })))
  const ground = new THREE.Mesh(new THREE.CircleGeometry(26, 32), new THREE.MeshBasicMaterial({ color: 0x55555a }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -9
  room.add(ground)
  lamp(9, 13, 9, 0, 17, 3)
  lamp(6, 5, 15, -16, 5, 8)
  lamp(4, 3, 14, 17, 4, 5)
  lamp(3, 16, 2.5, 0, 6, 19)
  lamp(3.5, 9, 6, 6, 8, -17)
  // Dark flags between the lamps, so metal gets black edges and not a grey fog.
  lamp(0.02, 4, 15, -10, 4, 14, 0x111111)
  lamp(0.02, 5, 15, 13, 3, 13, 0x111111)
  return room
}

interface Desk {
  renderer: THREE.WebGLRenderer
  env: THREE.Texture
}
let desk: Desk | null | undefined

/** Browsers allow only a few 3D canvases on a page, so every stage takes turns with one renderer. */
function getDesk() {
  if (desk !== undefined) return desk
  try {
    const r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" })
    r.setPixelRatio(1)
    r.toneMapping = THREE.NeutralToneMapping
    r.shadowMap.enabled = true
    r.shadowMap.type = THREE.PCFShadowMap
    r.setScissorTest(true)
    const maker = new THREE.PMREMGenerator(r)
    const room = studio()
    const env = maker.fromScene(room, 0.015).texture
    maker.dispose()
    empty(room)
    r.domElement.addEventListener("webglcontextlost", () => (desk = undefined))
    desk = { renderer: r, env }
  } catch {
    desk = null
  }
  return desk
}

/**
 * Sets up Three.js in a div: renderer, camera, lamps, size, and a loop that
 * stops when nothing moves or the stage is off the screen.
 */
export function useStage(build: (stage: Stage) => Act | Promise<Act>, { background, fov = 26 }: { /** Null leaves the page visible behind it. */ background: string | null; fov?: number }) {
  const host = React.useRef<HTMLDivElement>(null)
  const stage = React.useRef<Stage | null>(null)
  const colour = React.useRef(background)
  const latest = React.useRef(build)
  const [state, setState] = React.useState<"loading" | "ready" | "failed">("loading")

  React.useEffect(() => {
    colour.current = background
    stage.current?.wake()
  }, [background])

  React.useEffect(() => {
    const box = host.current!
    const off = new AbortController()
    let act: Act | undefined
    let raf = 0
    let last = 0
    let seen = false
    let started = false
    // Falls when frames come too slowly, so an older phone gets softer pixels and not a stutter.
    let sharp = 2
    let slow = 0
    let measure = () => {}
    let renderer: THREE.WebGLRenderer | undefined
    let paper: HTMLCanvasElement | undefined
    let ink: CanvasRenderingContext2D | null = null
    const scene = new THREE.Scene()
    const clear = new THREE.Color(colour.current ?? "#000")
    const wanted = new THREE.Color()

    const tick = (now: number) => {
      raf = 0
      const s = stage.current
      if (!s || !act || !renderer) return
      if (last) slow = Math.max(0, slow + (now - last > 27 ? 1 : -0.5))
      if (slow > 40 && sharp > 1) {
        sharp = Math.max(1, sharp - 0.4)
        slow = 0
        measure()
        act.resize?.()
      }
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60
      last = now
      wanted.set(colour.current ?? "#000")
      const turning = Math.abs(wanted.r - clear.r) + Math.abs(wanted.g - clear.g) + Math.abs(wanted.b - clear.b) > 0.004
      const changed = !clear.equals(wanted)
      clear.lerp(wanted, turning && !s.reduced ? 1 - Math.exp(-dt * 5) : 1)
      // What is around the canvas changes with it, so there is no seam.
      if (changed && colour.current && box.parentElement) box.parentElement.style.background = `#${clear.getHexString()}`
      const moving = act.frame(dt, now / 1000)
      const [W, H] = [paper!.width, paper!.height]
      const all = renderer.domElement
      if (all.width < W || all.height < H) renderer.setSize(Math.max(all.width, W), Math.max(all.height, H), false)
      renderer.setViewport(0, 0, W, H)
      renderer.setScissor(0, 0, W, H)
      renderer.setClearColor(clear, colour.current ? 1 : 0)
      renderer.render(scene, s.camera)
      ink!.globalCompositeOperation = "copy"
      ink!.drawImage(all, 0, all.height - H, W, H, 0, 0, W, H)
      if (moving || turning) s.wake()
      else last = 0
    }

    const start = async () => {
      started = true
      const g = getDesk()
      if (!g) return setState("failed")
      const r = (renderer = g.renderer)
      const el = (paper = document.createElement("canvas"))
      ink = el.getContext("2d")
      el.setAttribute("aria-hidden", "true")
      el.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block"
      box.prepend(el)
      r.domElement.addEventListener("webglcontextlost", () => !off.signal.aborted && setState("failed"), { signal: off.signal })
      scene.environment = g.env

      const sun = new THREE.DirectionalLight(0xffffff, 1.6)
      sun.position.set(-4, 9, 5)
      sun.castShadow = true
      sun.shadow.mapSize.set(2048, 2048)
      sun.shadow.radius = 9
      sun.shadow.bias = -0.0004
      sun.shadow.normalBias = 0.03
      scene.add(sun, sun.target)

      const camera = new THREE.PerspectiveCamera(fov, 1, 0.1, 100)
      const caster = new THREE.Raycaster()
      const spot = new THREE.Vector3()
      const s: Stage = {
        scene, camera, renderer: r, sun, host: box, width: 1, height: 1,
        reduced: matchMedia("(prefers-reduced-motion: reduce)").matches,
        wake: () => {
          if (!raf && seen && act) raf = requestAnimationFrame(tick)
        },
        fit: (w, h) => Math.max(h, w / camera.aspect) / 2 / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)),
        ray: (p) => {
          caster.setFromCamera(new THREE.Vector2(p.x, p.y), camera)
          return caster
        },
        pixel: (v) => {
          spot.copy(v).project(camera)
          return { x: ((spot.x + 1) / 2) * s.width, y: ((1 - spot.y) / 2) * s.height }
        },
        drag: (h) => {
          const signal = off.signal
          let id = -1
          let held = false
          let far = false
          let from = { x: 0, y: 0 }
          const at = (e: PointerEvent): StagePoint => {
            const b = el.getBoundingClientRect()
            return { x: ((e.clientX - b.left) / b.width) * 2 - 1, y: 1 - ((e.clientY - b.top) / b.height) * 2, dx: id < 0 ? 0 : e.clientX - from.x, dy: id < 0 ? 0 : e.clientY - from.y }
          }
          el.style.touchAction = "pan-y"
          el.addEventListener("pointerdown", (e) => {
            if (id >= 0 || e.button) return
            id = e.pointerId
            far = false
            from = { x: e.clientX, y: e.clientY }
            held = h.start?.(at(e)) === true
            el.setPointerCapture(id)
            s.wake()
          }, { signal })
          // A finger only stops the page from scrolling when it has something in its grip.
          el.addEventListener("touchstart", (e) => held && e.cancelable && e.preventDefault(), { signal, passive: false })
          el.addEventListener("pointermove", (e) => {
            if (id < 0) {
              if (e.pointerType === "mouse") h.hover?.(at(e))
            } else if (e.pointerId === id) {
              const p = at(e)
              if (Math.hypot(p.dx, p.dy) > 7) far = true
              if (far) h.move?.(p)
            }
            s.wake()
          }, { signal })
          const up = (e: PointerEvent) => {
            if (e.pointerId !== id) return
            const p = at(e)
            id = -1
            held = false
            h.end?.(p, !far && e.type === "pointerup")
            s.wake()
          }
          el.addEventListener("pointerup", up, { signal })
          el.addEventListener("pointercancel", up, { signal })
          el.addEventListener("pointerleave", () => {
            h.hover?.(null)
            s.wake()
          }, { signal })
        },
      }
      measure = () => {
        s.width = Math.max(1, box.clientWidth)
        s.height = Math.max(1, box.clientHeight)
        const k = Math.min(sharp, devicePixelRatio)
        el.width = Math.round(s.width * k)
        el.height = Math.round(s.height * k)
        camera.aspect = s.width / s.height
        camera.updateProjectionMatrix()
      }
      measure()
      try {
        const made = await latest.current(s)
        if (off.signal.aborted) return made.dispose?.()
        act = made
      } catch (error) {
        console.error(error)
        if (!off.signal.aborted) setState("failed")
        return
      }
      stage.current = s
      act.resize?.()
      const sizes = new ResizeObserver(() => {
        measure()
        act?.resize?.()
        // Drawn at once, or the canvas flashes empty while the window is pulled.
        if (seen) {
          cancelAnimationFrame(raf)
          tick(performance.now())
        }
      })
      sizes.observe(box)
      off.signal.addEventListener("abort", () => sizes.disconnect())
      setState("ready")
      s.wake()
    }

    // Each one waits until it is nearly in view, so a long page opens fast.
    const near = new IntersectionObserver(([e]) => {
      if (e.isIntersecting && !started) void start()
    }, { rootMargin: "300px" })
    const inView = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      last = 0
      if (seen) stage.current?.wake()
    })
    near.observe(box)
    inView.observe(box)

    return () => {
      off.abort()
      near.disconnect()
      inView.disconnect()
      cancelAnimationFrame(raf)
      act?.dispose?.()
      act = undefined
      stage.current = null
      scene.environment = null
      empty(scene)
      paper?.remove()
    }
  }, [fov])

  return { host, stage, state }
}

/** Gives back the memory of everything inside. */
export function empty(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    for (const one of [m.material ?? []].flat() as THREE.Material[]) {
      for (const v of Object.values(one)) if (v instanceof THREE.Texture) v.dispose()
      one.dispose()
    }
  })
}

/** A floor you can't see, only the shadow on it. */
export function shadowFloor(y = 0, opacity = 0.25) {
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.ShadowMaterial({ opacity }))
  floor.rotation.x = -Math.PI / 2
  floor.position.y = y
  floor.receiveShadow = true
  return floor
}
