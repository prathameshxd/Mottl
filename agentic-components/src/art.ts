/** Paints the sample picture for Image reveal, so the page needs no image files. */
export function paintCoast() {
  const w = 1600
  const h = 1000
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext("2d")!
  const blend = (y0: number, y1: number, stops: [number, string][]) => {
    const g = c.createLinearGradient(0, y0, 0, y1)
    stops.forEach(([at, colour]) => g.addColorStop(at, colour))
    return g
  }
  const sea = 610
  c.fillStyle = blend(0, sea, [[0, "#0b2a8f"], [0.4, "#3f6df2"], [0.72, "#ff9c86"], [1, "#ffd9a8"]])
  c.fillRect(0, 0, w, sea)
  const glow = c.createRadialGradient(800, 470, 60, 800, 470, 520)
  glow.addColorStop(0, "rgb(255 236 200 / 0.9)")
  glow.addColorStop(1, "rgb(255 180 140 / 0)")
  c.fillStyle = glow
  c.fillRect(0, 0, w, sea)
  c.fillStyle = blend(290, 650, [[0, "#1546e0"], [1, "#0a1f86"]])
  c.beginPath()
  c.arc(800, 470, 180, 0, Math.PI * 2)
  c.fill()
  // Hills, far to near.
  ;[["#a55b86", 520, 46, 0.006, 1], ["#5d3a86", 565, 58, 0.0048, 3.4], ["#241f66", 598, 40, 0.0066, 5.2]].forEach(([colour, base, tall, rate, seed]) => {
    c.fillStyle = colour as string
    c.beginPath()
    c.moveTo(0, sea)
    for (let x = 0; x <= w; x += 8) {
      const edge = (Math.abs(x - 800) / 800) ** 1.6
      const rise = Math.sin(x * (rate as number) + (seed as number)) + 0.5 * Math.sin(x * (rate as number) * 2.7 + (seed as number) * 2)
      c.lineTo(x, (base as number) + 40 - (tall as number) * edge * 3.6 - rise * (tall as number) * 0.45 * (0.2 + edge))
    }
    c.lineTo(w, sea)
    c.fill()
  })
  c.fillStyle = blend(sea, h, [[0, "#ffb596"], [0.18, "#7f78d8"], [0.55, "#1d3fb8"], [1, "#071447"]])
  c.fillRect(0, sea, w, h - sea)
  // The sun's path on the water.
  for (let y = sea + 6; y < h; y += 13) {
    const near = (y - sea) / (h - sea)
    const reach = 150 + near * 170
    for (let i = 0; i < 5; i++) {
      const wobble = Math.sin(y * 1.7 + i * 2.3)
      const long = (50 + 110 * Math.abs(Math.cos(y * 0.9 + i))) * (0.6 + near)
      c.fillStyle = i % 2 ? `rgb(255 214 176 / ${0.55 - near * 0.4})` : `rgb(20 60 210 / ${0.5 - near * 0.2})`
      c.beginPath()
      c.roundRect(800 + wobble * reach - long / 2, y, long, 4 + near * 6, 5)
      c.fill()
    }
  }
  return canvas.toDataURL("image/jpeg", 0.88)
}
