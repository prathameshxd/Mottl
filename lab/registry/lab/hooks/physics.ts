import type * as Rapier from "@dimforge/rapier3d-compat"

let ready: Promise<typeof Rapier> | undefined

/** Loads Rapier once, the first time something needs to fall. */
export function loadPhysics() {
  ready ??= import("@dimforge/rapier3d-compat").then(async (r) => {
    await r.init()
    return r
  })
  return ready
}

/** Physics runs in equal steps, however fast the screen is. Returns a function to call each frame. */
export function steps(world: Rapier.World, each?: () => void, rate = 1 / 90) {
  let left = 0
  world.timestep = rate
  return (dt: number) => {
    left = Math.min(left + dt, 0.06)
    while (left >= rate) {
      each?.()
      world.step()
      left -= rate
    }
  }
}
