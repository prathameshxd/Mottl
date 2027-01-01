"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface DiscTrack {
  title: string
  artist: string
  /** How long it is, in seconds. */
  seconds: number
  /** The sound. Without one the disc plays in silence, which is fine for a demo. */
  src?: string
  /** What is printed on the disc. */
  print: { ink: string; text: string; pattern: "sun" | "stripes" | "petals" }
}

export interface DiscPlayerProps {
  tracks: DiscTrack[]
  className?: string
}

const SIZE = 320
/** The picture of the light is soft, so a small one is enough. */
const SMALL = 240
const HOLE = 0.125
const HUB = 0.3
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches
const clock = (t: number) => `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, "0")}`

/** The colour of light by its wavelength, from 380 to 780 nanometres. */
const spectrum = (() => {
  const out = new Float32Array(401 * 3)
  const hill = (x: number, at: number, left: number, right: number) => Math.exp(-0.5 * ((x - at) / (x < at ? left : right)) ** 2)
  for (let i = 0; i <= 400; i++) {
    const l = 380 + i
    out[i * 3] = hill(l, 612, 34, 40) + 0.34 * hill(l, 432, 16, 24)
    out[i * 3 + 1] = hill(l, 544, 36, 40)
    out[i * 3 + 2] = hill(l, 456, 20, 34)
  }
  return out
})()

/**
 * A disc is a mirror with a spiral of tiny grooves, 1600 nanometres apart, and that splits light into colours.
 * For each point: how far apart are the paths of light from two neighbouring grooves, and which colours does that add up to?
 */
function shine(image: ImageData, lx: number, ly: number) {
  const d = image.data
  const lamps = [[lx * 1.5 - 0.5, ly * 1.5 - 1.1, 1.25, 1], [0.9 - lx, 1.1 - ly * 0.8, 1.5, 0.75]]
  for (let j = 0, o = 0; j < SMALL; j++)
    for (let i = 0; i < SMALL; i++, o += 4) {
      const x = (i + 0.5) / (SMALL / 2) - 1
      const y = (j + 0.5) / (SMALL / 2) - 1
      const r = Math.sqrt(x * x + y * y)
      if (r > 1.02 || r < HOLE - 0.02) {
        d[o + 3] = 0
        continue
      }
      const [cx, cy] = [x / r, y / r]
      const eye = Math.sqrt(x * x + y * y + 5.8)
      let [red, green, blue, bare] = [0, 0, 0, 0]
      for (let k = 0; k < 2; k++) {
        const [ax, ay, az, power] = lamps[k]
        const [dx, dy] = [ax - x, ay - y]
        const far = Math.sqrt(dx * dx + dy * dy + az * az)
        const hx = dx / far - x / eye
        const hy = dy / far - y / eye
        const along = Math.abs(hx * cx + hy * cy)
        const across = hx * -cy + hy * cx
        const fan = Math.exp(-across * across * 13) * power
        bare += Math.exp(-across * across * 4) * power
        if (fan < 0.01) continue
        for (let n = 1; n < 5; n++) {
          const l = ((along * 1600) / n - 380) | 0
          if (l < 0 || l > 400) continue
          const much = fan * (n === 1 ? 1.15 : 0.8)
          red += spectrum[l * 3] * much
          green += spectrum[l * 3 + 1] * much
          blue += spectrum[l * 3 + 2] * much
        }
      }
      // Light from several orders at once goes white. Real discs keep more of the colour.
      const pale = Math.min(red, green, blue) * 0.6
      const base = 92 + bare * 54
      const data = r > HUB + 0.03 && r < 0.965 ? 1 : 0.12
      d[o] = base + (red - pale) * 225 * data
      d[o + 1] = base + 2 + (green - pale) * 205 * data
      d[o + 2] = base + 9 + (blue - pale) * 235 * data
      d[o + 3] = 255
    }
}

/** What is printed on top. The gaps are bare, so the light shows through. */
function print(track: DiscTrack, sharp: number) {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = SIZE * sharp
  const c = canvas.getContext("2d")!
  c.scale((SIZE / 2) * sharp, (SIZE / 2) * sharp)
  c.translate(1, 1)
  const { ink, text, pattern } = track.print
  c.beginPath()
  c.arc(0, 0, 0.972, 0, Math.PI * 2)
  c.moveTo(HUB + 0.045, 0)
  c.arc(0, 0, HUB + 0.045, 0, Math.PI * 2, true)
  c.clip()
  c.fillStyle = ink
  if (pattern === "stripes") {
    for (let i = 0; i < 9; i++) c.fillRect(-1, -0.94 + i * 0.145, 2, 0.145 * (0.94 - i * 0.085))
    c.fillRect(-1, 0.42, 2, 0.6)
  } else if (pattern === "petals") {
    for (let i = 0; i < 9; i++) {
      c.save()
      c.rotate((i / 9) * Math.PI * 2)
      c.beginPath()
      c.ellipse(0, -0.68, 0.19, 0.345, 0, 0, 7)
      c.fill()
      c.restore()
    }
  } else {
    // A sun going down into lines.
    c.beginPath()
    c.arc(0, -0.28, 0.78, Math.PI, 0)
    c.fill()
    for (let i = 0; i < 6; i++) c.fillRect(-0.78, -0.24 + i * 0.125, 1.56, 0.088 - i * 0.012)
  }
  // The name, set round the rim.
  const family = getComputedStyle(document.body).fontFamily
  c.textAlign = "center"
  c.textBaseline = "middle"
  const around = (words: string, at: number, size: number, color: string, r: number) => {
    c.font = `600 100px ${family}`
    const k = size / 100
    const wide = [...words].map((l) => c.measureText(l).width * k + size * 0.05)
    let a = at - wide.reduce((x, y) => x + y, 0) / r / 2
    ;[...words].forEach((l, i) => {
      a += wide[i] / r / 2
      c.save()
      c.rotate(a)
      c.translate(0, -r)
      c.scale(k, k)
      c.fillStyle = color
      c.fillText(l, 0, 0)
      c.restore()
      a += wide[i] / r / 2
    })
  }
  if (pattern === "petals") around(text, 0, 0.088, ink, 0.455)
  else around(text, 0, 0.13, "#fff", 0.8)
  return canvas
}

/** A player with a real disc in it. Turn it by hand to move through the song, and the light runs over it in rainbows. */
export function DiscPlayer({ tracks, className }: DiscPlayerProps) {
  const root = React.useRef<HTMLDivElement>(null)
  const audio = React.useRef<HTMLAudioElement>(null)
  const [index, setIndex] = React.useState(0)
  const [playing, setPlaying] = React.useState(false)
  const [time, setTime] = React.useState(0)
  const track = tracks[index]
  const live = React.useRef({ playing, seconds: track.seconds, src: track.src })
  const act = React.useRef({ wake: () => {}, seek: (_: number) => {}, swap: (_: DiscTrack, _way: number) => {}, grab: (_: number) => {}, turn: (_: number) => {}, drop: () => {}, look: (_x: number, _y: number) => {} })
  const list = React.useRef(tracks)
  React.useEffect(() => {
    list.current = tracks
    live.current = { playing, seconds: track.seconds, src: track.src }
  })

  React.useEffect(() => {
    const el = root.current!
    const disc = el.querySelector<HTMLElement>("[data-disc]")!
    const tilt = el.querySelector<HTMLElement>("[data-tilt]")!
    const canvas = el.querySelector("canvas")!
    const sharp = Math.min(3, Math.max(2, window.devicePixelRatio || 1))
    canvas.width = canvas.height = SIZE * sharp
    const c = canvas.getContext("2d")!
    c.scale(sharp, sharp)
    const fit = el.querySelector<HTMLElement>("[data-fit]")!
    const resize = () => {
      const k = Math.min(1, el.clientWidth / (SIZE + 24))
      fit.style.scale = String(k)
      fit.parentElement!.style.height = `${(SIZE + 64) * k}px`
    }
    resize()
    const size = new ResizeObserver(() => requestAnimationFrame(resize))
    size.observe(el)
    const light = document.createElement("canvas")
    light.width = light.height = SMALL
    const lit = light.getContext("2d")!
    const image = lit.createImageData(SMALL, SMALL)
    // The spiral itself, as fine rings. It is the same all the way round, so it never has to turn.
    const rings = document.createElement("canvas")
    rings.width = rings.height = SIZE * sharp
    const ringInk = rings.getContext("2d")!
    ringInk.scale(sharp, sharp)
    for (let r = (SIZE / 2) * HUB; r < SIZE / 2 - 4; r += 1.15) {
      ringInk.strokeStyle = `rgba(${Math.random() < 0.5 ? "255,255,255" : "0,0,20"},${Math.random() * 0.085})`
      ringInk.lineWidth = 0.6
      ringInk.beginPath()
      ringInk.arc(SIZE / 2, SIZE / 2, r, 0, 7)
      ringInk.stroke()
    }
    let art = print(list.current[0], sharp)
    const s = { angle: -0.25, speed: 0, lx: 0, ly: 0, tx: 0, ty: 0, x: 0, time: 0, told: 0 }
    let hand: { last: number; at: number; speed: number } | null = null
    let move: { from: number; t: number; way: number; track: DiscTrack; swapped: boolean } | null = null
    let [frame, last, dirty] = [0, 0, true]

    const paint = () => {
      if (dirty) {
        shine(image, s.lx, s.ly)
        lit.putImageData(image, 0, 0)
        dirty = false
      }
      const R = SIZE / 2
      c.clearRect(0, 0, SIZE, SIZE)
      c.save()
      c.beginPath()
      c.arc(R, R, R - 1, 0, Math.PI * 2)
      c.moveTo(R + R * HOLE, R)
      c.arc(R, R, R * HOLE, 0, Math.PI * 2, true)
      c.clip()
      c.imageSmoothingQuality = "high"
      c.drawImage(light, 0, 0, SIZE, SIZE)
      // The print turns and the light stays where the lamp is.
      const blur = clamp(Math.abs(s.speed) / 9, 0, 1)
      const many = blur > 0.12 ? 4 : 1
      for (let i = 0; i < many; i++) {
        c.save()
        c.translate(R, R)
        c.rotate(s.angle - (s.speed * 0.011 * i) / 1)
        c.globalAlpha = many === 1 ? 0.94 : 1 / (many - i)
        c.globalAlpha *= 0.97
        c.drawImage(art, -R, -R, SIZE, SIZE)
        c.restore()
      }
      c.globalAlpha = 1
      // Ink is glossy too.
      c.globalCompositeOperation = "soft-light"
      c.globalAlpha = 0.5
      c.drawImage(light, 0, 0, SIZE, SIZE)
      c.globalAlpha = 1
      c.globalCompositeOperation = "source-over"
      c.drawImage(rings, 0, 0, SIZE, SIZE)
      // The clear plastic in the middle.
      const hub = c.createRadialGradient(R, R, R * HOLE, R, R, R * (HUB + 0.02))
      hub.addColorStop(0, "rgba(255,255,255,0.5)")
      hub.addColorStop(0.12, "rgba(210,216,230,0.3)")
      hub.addColorStop(0.5, "rgba(240,244,250,0.5)")
      hub.addColorStop(0.56, "rgba(120,128,150,0.5)")
      hub.addColorStop(0.62, "rgba(250,252,255,0.62)")
      hub.addColorStop(0.92, "rgba(190,198,216,0.3)")
      hub.addColorStop(1, "rgba(70,76,96,0.6)")
      c.fillStyle = hub
      c.beginPath()
      c.arc(R, R, R * (HUB + 0.02), 0, 7)
      c.fill()
      c.restore()
      for (const [r, a, w] of [[R - 1.4, 0.85, 1.4], [R - 3.6, 0.28, 1], [R * HOLE + 1, 0.9, 1.6], [R * (HUB + 0.045), 0.3, 1]]) {
        c.strokeStyle = `rgba(255,255,255,${a})`
        c.lineWidth = w
        c.beginPath()
        c.arc(R, R, r, 0, 7)
        c.stroke()
      }
      c.strokeStyle = "rgba(20,24,44,0.35)"
      c.lineWidth = 0.8
      c.beginPath()
      c.arc(R, R, R - 0.5, 0, 7)
      c.stroke()
      disc.style.transform = `translateX(${s.x.toFixed(2)}px)`
      tilt.style.transform = `rotateX(${(-s.ly * 15).toFixed(2)}deg) rotateY(${(s.lx * 17).toFixed(2)}deg)`
    }
    const say = (t: number) => {
      s.time = t
      if (Math.abs(t - s.told) > 0.24) setTime((s.told = t))
    }
    const loop = (now: number) => {
      const dt = clamp((now - last) / 1000, 0.001, 0.033)
      last = now
      const { playing: on, seconds, src } = live.current
      const sound = src ? audio.current : null
      if (move) {
        // The old disc rolls away like a wheel, and the next one rolls in.
        move.t += dt / 0.95
        const t = clamp(move.t)
        const far = el.clientWidth / 2 + SIZE
        const before = s.x
        if (t < 0.5) s.x = -move.way * far * (t * 2) ** 2.4
        else {
          if (!move.swapped) {
            move.swapped = true
            art = print(move.track, sharp)
            s.x = move.way * far
          } else {
            const k = 1 - (t - 0.5) * 2
            s.x = move.way * far * k ** 2.6
          }
        }
        if (Math.abs(s.x - before) < far) {
          s.angle += (s.x - before) / (SIZE / 2)
          s.speed = (s.x - before) / (SIZE / 2) / dt
        }
        if (t === 1) {
          move = null
          s.x = 0
        }
      } else if (hand) {
        s.speed += (hand.speed - s.speed) * Math.min(1, dt * 24)
        hand.speed *= 1 - Math.min(1, dt * 10)
      } else {
        // It takes a moment to come up to speed, and longer to stop.
        s.speed += ((on ? 3.6 : 0) - s.speed) * (1 - Math.exp(-dt * (on ? 2.1 : 1.3)))
        s.angle += s.speed * dt
        if (sound) say(sound.currentTime)
        else if (on) say(Math.min(seconds, s.time + dt))
        if (!sound && on && s.time >= seconds) {
          setPlaying(false)
          live.current.playing = false
        }
      }
      const [px, py] = [s.lx, s.ly]
      s.lx += (s.tx - s.lx) * Math.min(1, dt * 7)
      s.ly += (s.ty - s.ly) * Math.min(1, dt * 7)
      if (Math.abs(px - s.lx) + Math.abs(py - s.ly) > 0.0004) dirty = true
      paint()
      const still = !on && !hand && !move && Math.abs(s.speed) < 0.012 && !dirty && Math.abs(s.tx - s.lx) + Math.abs(s.ty - s.ly) < 0.002
      frame = still || !seen ? 0 : requestAnimationFrame(loop)
    }
    let seen = true
    const wake = () => {
      if (frame || !seen) return
      last = performance.now()
      frame = requestAnimationFrame(loop)
    }
    const watch = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      if (seen) wake()
    })
    watch.observe(el)
    const seek = (t: number) => {
      const to = clamp(t, 0, live.current.seconds)
      if (live.current.src && audio.current) audio.current.currentTime = to
      s.time = s.told = to
      setTime(to)
    }
    act.current = {
      wake,
      seek,
      swap: (next, way) => {
        s.time = s.told = 0
        if (calm()) {
          art = print(next, sharp)
          paint()
          return
        }
        move = { from: s.x, t: 0, way, track: next, swapped: false }
        wake()
      },
      grab: (a) => {
        hand = { last: a, at: performance.now(), speed: 0 }
        wake()
      },
      turn: (a) => {
        if (!hand) return
        const by = Math.atan2(Math.sin(a - hand.last), Math.cos(a - hand.last))
        const now = performance.now()
        hand.speed = by / Math.max(0.008, (now - hand.at) / 1000)
        hand.last = a
        hand.at = now
        s.angle += by
        // One turn is ten seconds.
        seek(s.time + (by / (Math.PI * 2)) * 10)
        wake()
      },
      drop: () => {
        hand = null
        wake()
      },
      look: (x, y) => {
        if (calm()) return
        s.tx = clamp(x, -1, 1)
        s.ty = clamp(y, -1, 1)
        wake()
      },
    }
    paint()
    return () => {
      cancelAnimationFrame(frame)
      watch.disconnect()
      size.disconnect()
    }
  }, [])

  React.useEffect(() => {
    act.current.wake()
    const sound = audio.current
    if (!sound || !track.src) return
    if (playing) void sound.play().catch(() => setPlaying(false))
    else sound.pause()
  }, [playing, track.src])

  const go = (way: number) => {
    const next = (index + way + tracks.length) % tracks.length
    setIndex(next)
    setTime(0)
    act.current.swap(tracks[next], way)
  }
  const angle = (e: React.PointerEvent) => {
    const box = e.currentTarget.getBoundingClientRect()
    return Math.atan2(e.clientY - box.top - box.height / 2, e.clientX - box.left - box.width / 2)
  }
  const key = "grid size-14 place-items-center rounded-full outline-none transition-[scale,background-color] duration-200 hover:bg-foreground/8 focus-visible:ring-2 focus-visible:ring-ring active:scale-90 motion-reduce:transition-none"
  return (
    <section ref={root} data-slot="disc-player" aria-label="Music player" className={cn("flex w-full flex-col items-center", className)}>
      <div
        className="relative w-full overflow-hidden [perspective:1000px]"
        style={{ height: SIZE + 64 }}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect()
          act.current.look(((e.clientX - box.left) / box.width) * 2 - 1, ((e.clientY - box.top) / box.height) * 2 - 1)
        }}
        onPointerLeave={() => act.current.look(0, 0)}
      >
        <div data-fit="" className="absolute left-1/2 top-3 -ml-40 origin-top" style={{ width: SIZE }}>
          <div data-disc="" className="relative will-change-transform" style={{ width: SIZE, height: SIZE }}>
            <span aria-hidden="true" className="absolute inset-x-6 -bottom-4 h-14 rounded-[50%] bg-[#10142c]/45 blur-xl" />
            <div data-tilt="" className="absolute inset-0 will-change-transform">
              <canvas aria-hidden="true" className="absolute inset-0 size-full rounded-full [filter:drop-shadow(0_6px_7px_rgb(14_18_44/0.28))]" />
            </div>
            <span
              aria-hidden="true"
              onPointerDown={(e) => {
                if (e.button) return
                e.currentTarget.setPointerCapture(e.pointerId)
                act.current.grab(angle(e))
              }}
              onPointerMove={(e) => act.current.turn(angle(e))}
              onPointerUp={() => act.current.drop()}
              onPointerCancel={() => act.current.drop()}
              className="absolute inset-0 cursor-grab touch-none rounded-full active:cursor-grabbing"
            />
          </div>
        </div>
      </div>
      <div className="-mt-5 w-full max-w-[26rem] px-2 text-center" aria-live="polite">
        <p className="truncate text-[1.75rem] font-semibold leading-tight tracking-[-0.035em]">{track.title}</p>
        <p className="truncate text-[17px] text-muted-foreground">{track.artist}</p>
      </div>
      <div className="mt-4 flex w-full max-w-[26rem] items-center gap-3 px-2 text-[15px] tabular-nums text-muted-foreground">
        <span className="w-10">{clock(time)}</span>
        <span className="relative h-6 flex-1">
          <span aria-hidden="true" className="absolute inset-x-0 top-1/2 h-1 -translate-y-1/2 overflow-hidden rounded-full bg-foreground/15"><span className="block h-full origin-left rounded-full bg-foreground" style={{ width: `${(time / track.seconds) * 100}%` }} /></span>
          <input
            type="range"
            aria-label="Place in the song"
            aria-valuetext={`${clock(time)} of ${clock(track.seconds)}`}
            min={0}
            max={track.seconds}
            step={1}
            value={Math.round(time)}
            onChange={(e) => act.current.seek(Number(e.currentTarget.value))}
            className="peer absolute inset-0 m-0 size-full cursor-pointer appearance-none opacity-0"
          />
          <span aria-hidden="true" className="pointer-events-none absolute -inset-x-1 inset-y-0 rounded-full peer-focus-visible:ring-2 peer-focus-visible:ring-ring" />
        </span>
        <span className="w-10 text-right">{clock(track.seconds)}</span>
      </div>
      <div className="mt-2 flex items-center gap-4">
        <button type="button" aria-label="Previous song" className={key} onClick={() => go(-1)}><svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 fill-current"><path d="M18.6 6.1v11.8c0 .9-1 1.4-1.7.9L8.6 13v5a1.3 1.3 0 0 1-2.6 0V6a1.3 1.3 0 0 1 2.6 0v5l8.3-5.8c.7-.5 1.7 0 1.7.9Z" /></svg></button>
        <button type="button" aria-label={playing ? "Pause" : "Play"} className={cn(key, "size-[4.5rem] bg-foreground text-background hover:bg-foreground")} onClick={() => {
          if (!playing && time >= track.seconds) act.current.seek(0)
          setPlaying(!playing)
        }}>
          <svg aria-hidden="true" viewBox="0 0 24 24" className="size-8 fill-current">{playing ? <path d="M8.2 5.2c.9 0 1.6.7 1.6 1.6v10.4a1.6 1.6 0 0 1-3.2 0V6.8c0-.9.7-1.6 1.6-1.6Zm7.6 0c.9 0 1.6.7 1.6 1.6v10.4a1.6 1.6 0 0 1-3.2 0V6.8c0-.9.7-1.6 1.6-1.6Z" /> : <path d="M8 6.2c0-1.2 1.3-2 2.3-1.3l8.6 5.8c.9.6.9 2 0 2.6l-8.6 5.8c-1 .7-2.3-.1-2.3-1.3Z" />}</svg>
        </button>
        <button type="button" aria-label="Next song" className={key} onClick={() => go(1)}><svg aria-hidden="true" viewBox="0 0 24 24" className="size-7 rotate-180 fill-current"><path d="M18.6 6.1v11.8c0 .9-1 1.4-1.7.9L8.6 13v5a1.3 1.3 0 0 1-2.6 0V6a1.3 1.3 0 0 1 2.6 0v5l8.3-5.8c.7-.5 1.7 0 1.7.9Z" /></svg></button>
      </div>
      {track.src ? <audio key={track.src} ref={audio} src={track.src} preload="metadata" onEnded={() => setPlaying(false)} /> : null}
    </section>
  )
}
