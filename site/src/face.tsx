import * as React from "react"

import { cn } from "@/lib/utils"

/* Everyone who has a component here gets a face, drawn in dots like the one in the logo.
   It comes from their handle, so it is always the same one and no picture has to be loaded. */

const [WIDE, TALL] = [9, 11]
/** Each part is a small picture: # is a big dot. The first row sits at the row in front. */
const hair: [number, string[]][] = [
  [0, []],
  [0, ["  #   #  ", "  ## ##  ", " ####### "]],
  [0, ["    #    ", "  #####  ", " ####### "]],
  [0, ["    #    ", "    #    ", "   ###   "]],
  [0, [" #     # ", " ##   ## ", "         "]],
  [1, [" ####### ", " ###     "]],
  [1, [" # # # # ", "  # # #  "]],
  [0, ["   ###   ", "   ###   ", " ########"]],
  [1, ["  #####  ", " #     # ", " #     # "]],
]
const eyes: string[][] = [
  ["  #   #  ", "  #   #  "],
  ["         ", "  #   #  "],
  ["  #   #  ", " # # # # "],
  ["  #      ", "  #  ### "],
  ["         ", " ### ### "],
  [" ##   ## ", " ##   ## "],
]
const mouths: string[][] = [
  ["  #   #  ", "   ###   "],
  ["  #####  ", "   ###   "],
  ["    #    ", "    #    "],
  ["         ", "   ###   "],
  ["      #  ", "  ####   "],
  [" # # # # ", "  # # #  "],
]
/** Someone who isn't there yet. */
const nobody: [number, string[]] = [2, ["   ###   ", "  #   #  ", "      #  ", "     #   ", "    #    ", "         ", "    #    "]]
const skins = [["#ffc22e", "#1d1503"], ["#f7b8d0", "#47091f"], ["#cfe8f8", "#0b2540"], ["#c8f03c", "#10150a"], ["#1b3df5", "#ffffff"], ["#ff5a26", "#1d0a00"], ["#0d5c46", "#ffffff"], ["#ffe9d6", "#4a1a00"]]

function hash(text: string) {
  let h = 2166136261
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619)
  // Stirred once more, because names that differ by a letter would look alike.
  h = Math.imul(h ^ (h >>> 15), 2246822507)
  h = Math.imul(h ^ (h >>> 13), 3266489909)
  return (h ^ (h >>> 16)) >>> 0
}

const spots = (from: number, rows: string[]) => rows.flatMap((row, y) => [...row].flatMap((c, x) => (c === "#" ? [(from + y) * WIDE + x] : [])))

function draw(handle: string) {
  const name = handle.trim().replace(/^@/, "").toLowerCase()
  if (!name) return { on: new Set(spots(...nobody)), look: [], paint: ["var(--face-empty, var(--muted))", "currentColor"], wait: 0 }
  const h = hash(name)
  const pick = <T,>(list: T[], at: number) => list[Math.floor(h / at) % list.length]
  return { on: new Set([...spots(...pick(hair, 1)), ...spots(8, pick(mouths, 9))]), look: spots(4, pick(eyes, 54)), paint: pick(skins, 324), wait: (h % 47) / 10 }
}

const at = (spot: number) => ({ cx: (spot % WIDE) + 0.5, cy: Math.floor(spot / WIDE) + 0.5 })

/** With no handle it is an empty seat. The eyes follow --look-x and --look-y, from -1 to 1. */
export function Face({ handle, className }: { handle: string; className?: string }) {
  const { on, look, paint, wait } = draw(handle)
  return (
    <span aria-hidden="true" style={{ background: paint[0], color: paint[1] }} className={cn("grid aspect-[9/10] place-items-center rounded-[22%] transition-[background-color] duration-300", className)}>
      <svg viewBox={`0 0 ${WIDE} ${TALL}`} className="w-[78%] overflow-visible">
        {Array.from({ length: WIDE * TALL }, (_, i) => (
          <circle
            key={i}
            {...at(i)}
            r={0.46}
            fill="currentColor"
            style={{ transitionDelay: `${Math.hypot((i % WIDE) - 4, Math.floor(i / WIDE) - 5) * 22}ms` }}
            className={cn("[transform-box:fill-box] origin-center transition-[scale] duration-500 ease-spring motion-reduce:transition-none", on.has(i) ? "scale-100" : "scale-[0.24]")}
          />
        ))}
        <g className="transition-[translate] duration-500 ease-spring motion-reduce:transition-none [translate:calc(var(--look-x,0)*0.7px)_calc(var(--look-y,0)*0.5px)]">
          <g style={{ transformOrigin: "4.5px 5.4px", animationDelay: `${wait}s` }} className="animate-[site-blink_5.2s_infinite] motion-reduce:animate-none">
            {look.map((i) => <circle key={i} {...at(i)} r={0.46} fill="currentColor" />)}
          </g>
        </g>
      </svg>
    </span>
  )
}

/** Makes every face inside look at the pointer. */
export function useLooks() {
  const box = React.useRef<HTMLDivElement>(null)
  React.useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return
    let frame = 0
    const move = (e: PointerEvent) => {
      cancelAnimationFrame(frame)
      frame = requestAnimationFrame(() => {
        const area = box.current?.getBoundingClientRect()
        if (!area || area.bottom < 0 || area.top > innerHeight) return
        for (const face of box.current!.querySelectorAll<HTMLElement>("[data-face]")) {
          const r = face.getBoundingClientRect()
          const [x, y] = [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height * 0.45]
          const far = Math.max(r.width * 0.6, Math.hypot(x, y))
          face.style.setProperty("--look-x", (x / far).toFixed(2))
          face.style.setProperty("--look-y", (y / far).toFixed(2))
        }
      })
    }
    addEventListener("pointermove", move, { passive: true })
    addEventListener("pointerdown", move, { passive: true })
    return () => {
      cancelAnimationFrame(frame)
      removeEventListener("pointermove", move)
      removeEventListener("pointerdown", move)
    }
  }, [])
  return box
}
