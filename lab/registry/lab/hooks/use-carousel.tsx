"use client"

import * as React from "react"
import * as THREE from "three"

import type { Stage, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface Slide {
  src: string
  /** What is in the picture. */
  alt: string
  /** Shown under the picture. */
  name: string
}

export interface CarouselProps {
  /** What the pictures are, for screen readers. */
  label: string
  /** They go round for ever. Three to ten work best. */
  slides: Slide[]
  background?: string
  /** The colour of the words. */
  ink?: string
  onIndexChange?: (index: number) => void
  className?: string
}

/** Always positive, so counting backwards works too. */
export const wrap = (i: number, n: number) => ((i % n) + n) % n

/** Where the carousel is, counted in pictures, on a spring. It never jumps back at the end. */
export class Reel {
  at = 0
  to = 0
  speed = 0
  held = false
  /** Where the finger went down, from -1 to 1. */
  touch = { x: 0, y: 0 }
  constructor(private told: (index: number) => void) {}
  go(by: number) {
    this.to = Math.round(this.to) + by
    this.told(this.to)
  }
  step(dt: number, reduced: boolean, stiff = 95, damp = 15) {
    if (reduced && !this.held) {
      this.at = this.to
      this.speed = 0
      return false
    }
    const [k, d] = this.held ? [620, 46] : [stiff, damp]
    for (let i = 0; i < 2; i++) {
      this.speed += ((this.to - this.at) * k - this.speed * d) * (dt / 2)
      this.at += this.speed * (dt / 2)
    }
    if (Math.abs(this.to - this.at) + Math.abs(this.speed) < 0.0012 && !this.held) {
      this.at = this.to
      this.speed = 0
      return false
    }
    return true
  }
  /** Lets a finger pull it. `pixels` is how far it has to move for one picture. */
  listen(stage: Stage, pixels: () => number, tap?: (p: { x: number; y: number }) => number) {
    let from = 0
    stage.drag({
      start: (p) => {
        from = this.at
        this.touch = { x: p.x, y: p.y }
      },
      move: (p) => {
        this.held = true
        stage.host.style.cursor = "grabbing"
        this.to = from - p.dx / pixels()
      },
      end: (p, tapped) => {
        stage.host.style.cursor = "grab"
        this.held = false
        if (tapped) return this.go(tap ? tap(p) : p.x < -0.25 ? -1 : 1)
        // A quick flick carries on to the next one.
        const moved = this.at + THREE.MathUtils.clamp(this.speed * 0.2, -0.9, 0.9) - from
        this.to = Math.round(from) + (Math.abs(moved) < 0.18 ? 0 : Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved))))
        this.told(this.to)
      },
    })
    stage.host.style.cursor = "grab"
  }
}

/** Puts all the pictures in one texture, each cropped to the same shape. */
export async function loadPhotos(slides: Slide[], width: number, height: number) {
  const c = Object.assign(document.createElement("canvas"), { width, height })
  const x = c.getContext("2d", { willReadFrequently: true })!
  const data = new Uint8Array(width * height * 4 * slides.length)
  const images = await Promise.all(
    slides.map(async ({ src }) => {
      const i = new Image()
      i.crossOrigin = "anonymous"
      i.src = src
      await i.decode()
      return i
    }),
  )
  images.forEach((img, n) => {
    const s = Math.max(width / img.naturalWidth, height / img.naturalHeight)
    x.drawImage(img, (width - img.naturalWidth * s) / 2, (height - img.naturalHeight * s) / 2, img.naturalWidth * s, img.naturalHeight * s)
    data.set(x.getImageData(0, 0, width, height).data, n * width * height * 4)
  })
  const map = new THREE.DataArrayTexture(data, width, height, slides.length)
  map.colorSpace = THREE.SRGBColorSpace
  map.minFilter = THREE.LinearMipmapLinearFilter
  map.magFilter = THREE.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

export function useReel(slides: Slide[], stage: React.RefObject<Stage | null>, onIndexChange?: (index: number) => void) {
  const [index, setIndex] = React.useState(0)
  const told = React.useRef(onIndexChange)
  React.useEffect(() => {
    told.current = onIndexChange
  })
  const [reel] = React.useState(
    () =>
      new Reel((to) => {
        const i = wrap(to, slides.length)
        setIndex(i)
        told.current?.(i)
      }),
  )
  const go = (by: number) => {
    reel.touch = { x: Math.sign(by) * 0.7, y: 0 }
    reel.go(by)
    stage.current?.wake()
  }
  return { index, reel, go }
}

/** The words, the keys and the buttons that every 3D carousel has. */
export function CarouselFrame({ slot, label, slides, index, go, host, state, background, ink = "#fff", className }: Omit<CarouselProps, "onIndexChange"> & Pick<ReturnType<typeof useStage>, "host" | "state"> & { slot: string; index: number; go: (by: number) => void }) {
  const now = slides[index]
  return (
    <section
      role="group"
      aria-roledescription="carousel"
      aria-label={label}
      tabIndex={0}
      data-slot={slot}
      data-state={state}
      onKeyDown={(e) => {
        const by = { ArrowRight: 1, ArrowLeft: -1 }[e.key]
        if (!by) return
        e.preventDefault()
        go(by)
      }}
      className={cn("relative isolate h-[34rem] w-full overflow-hidden rounded-[2rem] outline-none focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring sm:h-[40rem]", className)}
      style={{ background, color: ink }}
    >
      <div ref={host} className="absolute inset-0 select-none" />
      {state === "failed" ? <img src={now.src} alt={now.alt} className="absolute inset-0 -z-10 m-auto h-3/4 rounded-3xl object-cover" /> : null}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-end justify-between gap-6 p-5 sm:p-7">
        <p aria-live="polite" className="text-2xl font-semibold tracking-[-0.02em] sm:text-3xl">
          {now.name}
          <span className="sr-only">. {now.alt}. {index + 1} of {slides.length}</span>
        </p>
        <p aria-hidden="true" className="text-lg font-medium tabular-nums">{index + 1}/{slides.length}</p>
      </div>
      {([[-1, "Previous"], [1, "Next"]] as const).map(([by, name]) => (
        <button key={name} type="button" tabIndex={-1} onClick={() => go(by)} className="sr-only">{name} picture</button>
      ))}
    </section>
  )
}
