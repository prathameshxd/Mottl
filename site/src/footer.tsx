import * as React from "react"
import { ArrowRight } from "lucide-react"

import { to } from "./go"
import { Mark } from "./mark"
import { places, total } from "./packages"

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches

/** The name, set in dots as wide as the page. They swell under your pointer, and the o keeps an eye on you. */
function DotName() {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    const el = canvas.current!
    const pen = el.getContext("2d")!
    let dots: { x: number; y: number; ink: number; grow: number }[] = []
    let [wide, tall, gap, frame, last, clock] = [0, 0, 8, 0, 0, 0]
    let eye = { x: 0, y: 0, r: 0 }
    const look = { x: 0, y: 0 }
    let pointer: { x: number; y: number } | null = null
    let rings: { x: number; y: number; at: number }[] = []
    let seen = false

    const build = () => {
      wide = el.clientWidth
      if (!wide) return
      gap = Math.max(5, wide / 150)
      const sheet = document.createElement("canvas")
      const ink = sheet.getContext("2d", { willReadFrequently: true })!
      const set = (size: number) => { ink.font = `700 ${size}px "Funnel Display Variable", "Hanken Grotesk Variable", sans-serif`; ink.letterSpacing = `${-size * 0.035}px` }
      set(100)
      const size = (100 * wide * 0.985) / ink.measureText("Mottl").width
      tall = Math.round(size * 0.86)
      sheet.width = Math.ceil(wide)
      sheet.height = tall
      set(size)
      const base = size * 0.775
      ink.fillText("Mottl", 0, base)
      const before = ink.measureText("M").width
      const o = ink.measureText("Mo").width - before
      eye = { x: before + o / 2, y: base - size * 0.265, r: size * 0.1 }
      const { data } = ink.getImageData(0, 0, sheet.width, tall)
      dots = []
      for (let y = gap / 2; y < tall; y += gap)
        for (let x = gap / 2; x < wide; x += gap) {
          let sum = 0
          for (const [dx, dy] of [[0, 0], [-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]])
            sum += data[(Math.min(tall - 1, Math.max(0, Math.round(y + dy * gap))) * sheet.width + Math.min(sheet.width - 1, Math.max(0, Math.round(x + dx * gap)))) * 4 + 3] ?? 0
          dots.push({ x, y, ink: sum / 1275, grow: 0 })
        }
      const scale = Math.min(2, devicePixelRatio || 1)
      el.style.height = `${tall}px`
      el.width = Math.round(wide * scale)
      el.height = Math.round(tall * scale)
      pen.setTransform(scale, 0, 0, scale, 0, 0)
      paint()
    }
    const paint = () => {
      pen.clearRect(0, 0, wide, tall)
      pen.fillStyle = "#fff"
      const reach = Math.max(70, wide * 0.085)
      for (const strength of [0, 1]) {
        pen.globalAlpha = strength ? 1 : 0.34
        pen.beginPath()
        for (const d of dots) {
          const on = d.ink > 0.35
          if (on !== Boolean(strength)) continue
          // Room for the eyes.
          if (!on && Math.hypot(d.x - eye.x, d.y - eye.y) < eye.r * 1.15) continue
          let want = 0
          if (pointer) want = Math.max(0, 1 - Math.hypot(d.x - pointer.x, d.y - pointer.y) / reach)
          for (const r of rings) {
            const off = Math.hypot(d.x - r.x, d.y - r.y) - (clock - r.at) * wide * 0.75
            want = Math.max(want, Math.exp(-((off / 34) ** 2)) * Math.max(0, 1 - (clock - r.at) / 1.6))
          }
          d.grow += (want - d.grow) * 0.2
          const size = on ? gap * (0.3 + d.ink * 0.1 - d.grow * 0.2) : gap * (0.09 + d.grow * 0.34)
          pen.moveTo(d.x + size, d.y)
          pen.arc(d.x, d.y, size, 0, 7)
        }
        pen.fill()
      }
      const blink = clock % 4.6 > 4.45 ? 0.12 : 1
      pen.globalAlpha = 1
      for (const side of [-1, 1]) {
        pen.beginPath()
        pen.ellipse(eye.x + side * eye.r * 0.42 + look.x * eye.r * 0.38, eye.y + look.y * eye.r * 0.45, eye.r * 0.2, eye.r * 0.3 * blink, 0, 0, 7)
        pen.fill()
      }
    }
    const loop = (now: number) => {
      clock += Math.min(0.05, last ? (now - last) / 1000 : 0)
      last = now
      rings = rings.filter((r) => clock - r.at < 1.6)
      paint()
      frame = seen ? requestAnimationFrame(loop) : 0
    }
    // The eyes follow the pointer anywhere on the page.
    const move = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      const [x, y] = [e.clientX - box.left, e.clientY - box.top]
      const far = Math.hypot(x - eye.x, y - eye.y) || 1
      const pull = Math.min(1, far / 160)
      look.x = ((x - eye.x) / far) * pull
      look.y = ((y - eye.y) / far) * pull
      pointer = e.pointerType === "mouse" && y > -60 && y < tall + 60 ? { x, y } : null
    }
    const down = (e: PointerEvent) => {
      const box = el.getBoundingClientRect()
      rings.push({ x: e.clientX - box.left, y: e.clientY - box.top, at: clock })
    }
    const size = new ResizeObserver(build)
    size.observe(el.parentElement!)
    document.fonts.load('700 40px "Funnel Display Variable"').then(build, build)
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (!seen || frame || calm()) return
      last = 0
      rings.push({ x: 0, y: tall / 2, at: clock })
      frame = requestAnimationFrame(loop)
    })
    watch.observe(el)
    if (!calm()) {
      addEventListener("pointermove", move, { passive: true })
      el.addEventListener("pointerdown", down)
    }
    return () => {
      cancelAnimationFrame(frame)
      seen = false
      size.disconnect()
      watch.disconnect()
      removeEventListener("pointermove", move)
      el.removeEventListener("pointerdown", down)
    }
  }, [])
  return <div className="w-full"><canvas ref={canvas} aria-hidden="true" className="block w-full touch-pan-y" /></div>
}

const link = "inline-flex min-h-11 items-center rounded-lg py-1 text-[17px] leading-tight font-medium text-white underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-white lg:min-h-9"

export function Footer() {
  return (
    <footer className="mt-8 overflow-hidden rounded-t-[2.5rem] bg-signal-solid text-white lg:rounded-t-[4rem]">
      <div className="mx-auto grid max-w-[84rem] gap-x-10 gap-y-14 px-4 pb-12 pt-16 sm:px-6 sm:pt-20 lg:grid-cols-12 lg:pb-20 lg:pt-28">
        <div className="lg:col-span-7">
          <h2 className="max-w-[11ch] font-display text-[3.5rem] font-semibold leading-[0.95] tracking-[-0.04em] sm:text-[5.5rem] lg:text-[6rem]">Make the web fun again</h2>
          <p className="mt-5 max-w-[30ch] text-balance text-lg leading-snug sm:text-xl sm:leading-snug">Every component is free, and the code is yours to keep.</p>
          <a href={to("components")} className="group mt-8 inline-flex min-h-14 items-center gap-2.5 whitespace-nowrap max-[340px]:px-5 rounded-full bg-white px-7 text-[17px] font-semibold text-neutral-950 outline-none transition-[scale] duration-500 ease-bounce active:scale-95 active:duration-100 focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-4 focus-visible:ring-offset-signal-solid motion-reduce:transition-none">
            Browse all {total} components
            <ArrowRight aria-hidden="true" className="size-[18px] transition-transform duration-500 ease-spring group-hover:translate-x-1 motion-reduce:transition-none" />
          </a>
        </div>
        <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-10 lg:col-span-5 lg:pt-4">
          <ul aria-label="Packages">
            {places.map((p) => <li key={p.id}><a href={to(p.id)} className={link}>{p.name}</a></li>)}
          </ul>
          <ul aria-label="More">
            <li><a href={to("home")} className={link}><Mark className="mr-2.5 size-6" />Home</a></li>
            <li><a href={to("community-submit")} className={link}>Submit a component</a></li>
            <li><a href={to("mobile-request")} className={link}>Ask for a component</a></li>
            <li><a href="https://github.com/prathameshxd/Mottl" className={link}>Code on GitHub</a></li>
            <li><a href="https://github.com/prathameshxd/Mottl/blob/main/LICENSE" className={link}>Free, MIT licence</a></li>
            <li><a href="https://github.com/prathameshxd/Mottl/blob/main/cards-carousels/src/photos/CREDITS.md" className={link}>Photo credits</a></li>
          </ul>
        </nav>
      </div>
      <div className="mx-auto max-w-[96rem] px-4 sm:px-6"><DotName /></div>
    </footer>
  )
}
