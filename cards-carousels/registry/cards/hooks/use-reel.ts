"use client"

import * as React from "react"
import type { DataArrayTexture } from "three"

import { clamp, useStage, wrap, type Act, type Stage, type Three } from "@/registry/cards/hooks/use-stage"

export interface ReelItem {
  id: string
  title: string
  /** The address of a picture. */
  src: string
  /** The part to keep in view when it is cropped, such as "50% 30%". */
  focus?: string
}

/** Where a carousel is, counted in pictures, on a spring. It never jumps back at the end. */
export class Reel {
  at: number
  to: number
  speed = 0
  held = false
  /** Where the finger went down, from -1 to 1. */
  touch = { x: 0, y: 0 }
  told: (index: number) => void = () => {}
  constructor(at: number) {
    this.at = this.to = at
  }
  go(by: number) {
    this.to = Math.round(this.to) + by
    this.told(this.to)
  }
  /** Moves on, and says whether it still moves. */
  step(dt: number, reduced: boolean, pull = 95, drag = 15) {
    const [k, d] = this.held ? [620, 46] : [pull, drag]
    for (let i = 0; i < 2; i++) {
      this.speed += ((this.to - this.at) * k - this.speed * d) * (dt / 2)
      this.at += this.speed * (dt / 2)
    }
    if (this.held || (!reduced && Math.abs(this.to - this.at) + Math.abs(this.speed) > 0.0012)) return true
    this.at = this.to
    this.speed = 0
    return false
  }
  /** Lets a finger pull it. `pixels` is how far it has to move for one picture. */
  listen(stage: Stage, pixels: () => number, tap: (x: number, y: number) => number = (x) => (x < -0.25 ? -1 : 1)) {
    let from = 0
    stage.host.style.cursor = "grab"
    stage.drag({
      start: (x, y) => {
        from = this.at
        this.touch = { x, y }
      },
      move: (dx) => {
        this.held = true
        stage.host.style.cursor = "grabbing"
        this.to = from - dx / pixels()
      },
      end: (tapped) => {
        stage.host.style.cursor = "grab"
        this.held = false
        if (tapped) return this.go(tap(this.touch.x, this.touch.y))
        // A quick flick carries on to the next one.
        const moved = this.at + clamp(this.speed * 0.2, -0.9, 0.9) - from
        this.to = Math.round(from) + (Math.abs(moved) < 0.18 ? 0 : Math.sign(moved) * Math.max(1, Math.round(Math.abs(moved))))
        this.told(this.to)
      },
    })
  }
}

/** Puts all the pictures in one texture, each cropped to the same shape. */
export async function loadPhotos(T: Three, items: readonly ReelItem[], width: number, height: number) {
  const pen = Object.assign(document.createElement("canvas"), { width, height }).getContext("2d", { willReadFrequently: true })!
  const data = new Uint8Array(width * height * 4 * items.length)
  await Promise.all(items.map(async ({ src, focus }, n) => {
    const img = new Image()
    img.crossOrigin = "anonymous"
    img.src = src
    await img.decode()
    // One at a time, so the page can scroll in between.
    await new Promise((next) => setTimeout(next, n * 8))
    const [x = 50, y = 50] = (focus?.match(/[\d.]+(?=%)/g) ?? []).map(Number)
    const s = Math.max(width / img.naturalWidth, height / img.naturalHeight)
    pen.drawImage(img, ((width - img.naturalWidth * s) * x) / 100, ((height - img.naturalHeight * s) * y) / 100, img.naturalWidth * s, img.naturalHeight * s)
    data.set(pen.getImageData(0, 0, width, height).data, n * width * height * 4)
  }))
  const map: DataArrayTexture = new T.DataArrayTexture(data, width, height, items.length)
  map.colorSpace = T.SRGBColorSpace
  map.minFilter = T.LinearMipmapLinearFilter
  map.magFilter = T.LinearFilter
  map.generateMipmaps = true
  map.anisotropy = 8
  map.needsUpdate = true
  return map
}

export interface ReelOptions {
  items: readonly ReelItem[]
  value: string
  onValueChange: (id: string) => void
}

/** A 3D carousel: `build` makes the scene, and the reel says which picture it should show. */
export function useReel({ items, value, onValueChange }: ReelOptions, build: (stage: Stage, reel: Reel) => Promise<Act>, fov: number) {
  const count = items.length
  const at = Math.max(0, items.findIndex((i) => i.id === value))
  const [reel] = React.useState(() => new Reel(at))
  const { host, state, wake } = useStage((stage) => build(stage, reel), fov, items.map((i) => i.src).join())
  React.useEffect(() => {
    reel.told = (to) => {
      const next = items[wrap(to, count)]
      if (next.id !== value) onValueChange(next.id)
    }
  })
  React.useEffect(() => {
    // Set from outside: go there the short way round.
    const by = Math.round(wrap(at - reel.to + count / 2, count) - count / 2)
    if (by && !reel.held) {
      reel.touch = { x: Math.sign(by) * 0.7, y: 0 }
      reel.to = Math.round(reel.to) + by
    }
    wake()
  }, [at, count, reel, wake])
  const go = (by: number) => {
    reel.touch = { x: Math.sign(by) * 0.7, y: 0 }
    reel.go(by)
    wake()
  }
  return { at, go, host, state }
}
