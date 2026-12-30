"use client"

import * as React from "react"
import type * as THREE from "three"

/** All of Three.js. It is big, so it is loaded only when a stage comes near the screen. */
export type Three = typeof THREE

export interface StageDrag {
  /** Where the finger went down, from -1 to 1, up being positive. */
  start: (x: number, y: number) => void
  /** How far it has moved since, in pixels. */
  move: (dx: number) => void
  /** `tap` is true when it didn't move. */
  end: (tap: boolean) => void
}

export interface Stage {
  THREE: Three
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  /** The main light, which throws the shadow. */
  sun: THREE.DirectionalLight
  host: HTMLElement
  width: number
  height: number
  /** The person has asked for less motion: go straight to the end. */
  readonly reduced: boolean
  /** How far back the camera has to be to see something this big. */
  fit: (width: number, height: number) => number
  drag: (handlers: StageDrag) => void
}

export interface Act {
  /** Draws one frame. Return true while something still moves. */
  frame: (dt: number) => boolean | void
  resize: () => void
  dispose: () => void
}

/** Asked before Three.js is loaded, so a browser without WebGL doesn't download it for nothing. */
let can = false
function able() {
  if (can) return true
  const gl = document.createElement("canvas").getContext("webgl2")
  can = !!gl
  gl?.getExtension("WEBGL_lose_context")?.loseContext()
  return can
}

/** A photo studio: big soft lamps in a grey room, which is what glossy things reflect. */
function studio(T: Three) {
  const room = new T.Scene()
  const lamp = (power: number, w: number, h: number, x: number, y: number, z: number, tint = 0xffffff) => {
    const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(power), side: T.DoubleSide }))
    m.position.set(x, y, z)
    m.lookAt(0, 0, 0)
    room.add(m)
  }
  room.add(new T.Mesh(new T.SphereGeometry(30, 32, 16), new T.MeshBasicMaterial({ color: 0x8b8b90, side: T.BackSide })))
  const ground = new T.Mesh(new T.CircleGeometry(26, 32), new T.MeshBasicMaterial({ color: 0x55555a }))
  ground.rotation.x = -Math.PI / 2
  ground.position.y = -9
  room.add(ground)
  lamp(9, 13, 9, 0, 17, 3)
  lamp(6, 5, 15, -16, 5, 8)
  lamp(4, 3, 14, 17, 4, 5)
  lamp(3, 16, 2.5, 0, 6, 19)
  lamp(3.5, 9, 6, 6, 8, -17)
  // Dark flags between the lamps, so shiny things get black edges and not a grey fog.
  lamp(0.02, 4, 15, -10, 4, 14, 0x111111)
  lamp(0.02, 5, 15, 13, 3, 13, 0x111111)
  return room
}

interface Desk {
  renderer: THREE.WebGLRenderer
  env: THREE.WebGLRenderTarget
}
let desk: Desk | undefined
/** The stages that are being drawn, and what to do when the browser takes the canvas away. */
const guests = new Map<object, () => void>()

/** Browsers allow only a few 3D canvases on a page, so every stage takes turns with one renderer. */
function arrive(T: Three, guest: object, lost: () => void) {
  if (!desk) {
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: "high-performance" })
    renderer.setPixelRatio(1)
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = T.NeutralToneMapping
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.setScissorTest(true)
    const maker = new T.PMREMGenerator(renderer)
    const room = studio(T)
    const env = maker.fromScene(room, 0.015)
    maker.dispose()
    empty(room)
    const mine = (desk = { renderer, env })
    renderer.domElement.addEventListener("webglcontextlost", () => {
      if (desk !== mine) return
      desk = undefined
      for (const tell of [...guests.values()]) tell()
    })
  }
  guests.set(guest, lost)
  return desk
}
/** The last one out gives the canvas back to the browser. */
function leave(guest: object) {
  if (!guests.delete(guest) || guests.size || !desk) return
  const { renderer, env } = desk
  desk = undefined
  env.dispose()
  renderer.dispose()
  renderer.forceContextLoss()
}

/**
 * Sets up Three.js in a div: camera, lamps, size, and a loop that stops when nothing moves or the stage is
 * off the screen. It is built shortly before it comes into view, and taken down again when it is far away.
 */
export function useStage(build: (stage: Stage) => Promise<Act>, fov: number, /** Builds it again when this changes. */ key?: string) {
  const host = React.useRef<HTMLDivElement>(null)
  const wake = React.useRef(() => {})
  const latest = React.useRef(build)
  latest.current = build
  const [state, setState] = React.useState<"loading" | "ready" | "failed">("loading")

  React.useEffect(() => {
    const box = host.current!
    const quiet = matchMedia("(prefers-reduced-motion: reduce)")
    const paper = document.createElement("canvas")
    const ink = paper.getContext("2d")!
    paper.setAttribute("aria-hidden", "true")
    paper.style.cssText = "position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y"
    box.append(paper)
    let [close, seen] = [false, false]
    let losses = 0
    // Falls when frames come too slowly, so an older phone gets softer pixels and not a stutter.
    let sharp = 2
    let show: { off: AbortController; down: () => void } | undefined

    const start = async () => {
      const off = new AbortController()
      const guest = {}
      let act: Act | undefined
      let [frame, last, slow] = [0, 0, 0]
      let scene: THREE.Scene | undefined
      const mine = (show = {
        off,
        down: () => {
          off.abort()
          cancelAnimationFrame(frame)
          wake.current = () => {}
          act?.dispose()
          if (scene) empty(scene)
          leave(guest)
          if (show === mine) show = undefined
        },
      })
      if (!able()) {
        mine.down()
        return setState("failed")
      }
      try {
        const T = await import("three")
        if (off.signal.aborted) return
        const { renderer, env } = arrive(T, guest, () => {
          mine.down()
          if (++losses > 3) setState("failed")
          else if (close) void start()
        })
        scene = new T.Scene()
        scene.environment = env.texture
        const sun = new T.DirectionalLight(0xffffff, 1.6)
        sun.castShadow = true
        sun.shadow.mapSize.set(2048, 2048)
        sun.shadow.radius = 9
        sun.shadow.bias = -0.0004
        sun.shadow.normalBias = 0.03
        scene.add(sun, sun.target)
        const camera = new T.PerspectiveCamera(fov, 1, 0.1, 100)
        const stage: Stage = {
          THREE: T, scene, camera, sun, host: box, width: 1, height: 1,
          get reduced() { return quiet.matches },
          fit: (w, h) => Math.max(h, w / camera.aspect) / 2 / Math.tan((camera.fov * Math.PI) / 360),
          drag: (to) => listen(paper, to, () => wake.current(), off.signal),
        }
        const measure = () => {
          stage.width = Math.max(1, box.clientWidth)
          stage.height = Math.max(1, box.clientHeight)
          camera.aspect = stage.width / stage.height
          camera.updateProjectionMatrix()
        }
        measure()
        const made = await latest.current(stage)
        if (off.signal.aborted) return made.dispose()
        act = made
        act.resize()
        await renderer.compileAsync(scene, camera)
        if (off.signal.aborted) return

        const draw = (dt: number) => {
          const moving = made.frame(dt)
          const k = Math.min(sharp, devicePixelRatio)
          const [W, H] = [Math.round(stage.width * k), Math.round(stage.height * k)]
          const all = renderer.domElement
          if (all.width < W || all.height < H) renderer.setSize(Math.max(all.width, W), Math.max(all.height, H), false)
          renderer.setViewport(0, 0, W, H)
          renderer.setScissor(0, 0, W, H)
          renderer.render(scene!, camera)
          if (paper.width !== W || paper.height !== H) {
            paper.width = W
            paper.height = H
          }
          ink.globalCompositeOperation = "copy"
          ink.drawImage(all, 0, all.height - H, W, H, 0, 0, W, H)
          return moving
        }
        const tick = (now: number) => {
          frame = 0
          const gap = last ? now - last : 16
          last = now
          slow = Math.max(0, slow + (gap > 27 ? 1 : -0.5))
          if (slow > 40 && sharp > 1) {
            sharp = Math.max(1, sharp - 0.4)
            slow = 0
          }
          if (draw(Math.min(0.05, gap / 1000))) wake.current()
          else last = 0
        }
        wake.current = () => {
          if (seen) frame ||= requestAnimationFrame(tick)
          else last = 0
        }
        // Drawn at once, or the canvas is stretched while the window is pulled.
        const sizes = new ResizeObserver(() => {
          measure()
          made.resize()
          draw(0)
          wake.current()
        })
        sizes.observe(box)
        off.signal.addEventListener("abort", () => sizes.disconnect())
        setState("ready")
      } catch (error) {
        if (off.signal.aborted) return
        console.error(error)
        mine.down()
        losses++
        setState("failed")
      }
    }

    const nearby = new IntersectionObserver(([entry]) => {
      close = entry.isIntersecting
      if (close && !show && losses < 4) void start()
    }, { rootMargin: "300px 0px" })
    const faraway = new IntersectionObserver(([entry]) => {
      // The last picture stays on the paper.
      if (!entry.isIntersecting) show?.down()
    }, { rootMargin: "150% 0px" })
    const inView = new IntersectionObserver(([entry]) => {
      seen = entry.isIntersecting
      wake.current()
    })
    for (const o of [nearby, faraway, inView]) o.observe(box)
    return () => {
      for (const o of [nearby, faraway, inView]) o.disconnect()
      show?.down()
      paper.remove()
    }
  }, [fov, key])

  return { host, state, wake: React.useCallback(() => wake.current(), []) }
}

/** Fingers and mice on the canvas. Moving up or down still scrolls the page. */
function listen(el: HTMLElement, to: StageDrag, wake: () => void, signal: AbortSignal) {
  let id = -1
  let far = false
  let from = 0
  el.addEventListener("pointerdown", (e) => {
    if (id >= 0 || e.button) return
    const b = el.getBoundingClientRect()
    id = e.pointerId
    far = false
    from = e.clientX
    el.setPointerCapture(id)
    to.start(((e.clientX - b.left) / b.width) * 2 - 1, 1 - ((e.clientY - b.top) / b.height) * 2)
  }, { signal })
  el.addEventListener("pointermove", (e) => {
    if (e.pointerId !== id) return
    if (Math.abs(e.clientX - from) > 7) far = true
    if (far) to.move(e.clientX - from)
    wake()
  }, { signal })
  const up = (e: PointerEvent) => {
    if (e.pointerId !== id) return
    id = -1
    if (far || e.type === "pointerup") to.end(!far)
    wake()
  }
  el.addEventListener("pointerup", up, { signal })
  el.addEventListener("pointercancel", up, { signal })
}

/** Gives back the memory of everything inside. */
function empty(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = o as THREE.Mesh
    m.geometry?.dispose()
    for (const one of [m.material, m.customDepthMaterial].flat()) one?.dispose()
    ;(o as THREE.DirectionalLight).shadow?.dispose()
  })
}

/** Always positive, so counting backwards works too. */
export const wrap = (i: number, n: number) => ((i % n) + n) % n
export const clamp = (n: number, low: number, high: number) => Math.min(high, Math.max(low, n))
