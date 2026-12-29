"use client"

import * as React from "react"
import type * as THREE from "three"

import { type Act, type Stage, useStage } from "@/registry/lab/hooks/use-stage"
import { cn } from "@/lib/utils"

export interface LoaderProps {
  /** Read out by screen readers. */
  label?: string
  className?: string
}

/** What every 3D loader shares: a clear canvas, words for screen readers, and a still picture for people who asked for less motion. */
export function Loader({ slot, label = "Loading", value, className, fov = 20, build }: LoaderProps & { slot: string; value?: number; fov?: number; build: (stage: Stage) => Act }) {
  const { host, stage, state } = useStage(build, { background: null, fov })
  React.useEffect(() => {
    stage.current?.wake()
  }, [value, stage])
  const how = value === undefined ? { role: "status" } : { role: "progressbar", "aria-valuemin": 0, "aria-valuemax": 100, "aria-valuenow": Math.round(value), "aria-label": label }
  return (
    <div {...how} data-slot={slot} data-state={state} className={cn("relative size-64 max-w-full", className)}>
      <div ref={host} aria-hidden="true" className="pointer-events-none absolute inset-0" />
      {value === undefined ? <span className={state === "failed" ? "absolute inset-0 grid place-items-center" : "sr-only"}>{label}</span> : null}
    </div>
  )
}

/** Puts the camera so that a ball of this size always fits. */
export function frameUp(stage: Stage, from: THREE.Vector3, size: number, y = 0) {
  stage.camera.position.copy(from).normalize().multiplyScalar(stage.fit(size, size))
  stage.camera.position.y += y
  stage.camera.lookAt(0, y, 0)
}

/** Goes past the end a little and comes back. */
export const over = (t: number, much = 1.4) => {
  const x = t - 1
  return 1 + x * x * ((much + 1) * x + much)
}
export const clamp01 = (t: number) => Math.min(1, Math.max(0, t))
