/** Breaks a headline into the lines that give the biggest letters in this space. */
export function breakLines(text: string, wide: (line: string) => number, aspect: number, leading = 1, side = 0.3, ends = 0.4) {
  const words = text.trim().split(/\s+/).filter(Boolean)
  let best = { lines: [words.join(" ")], scale: 0 }
  for (let cuts = 0; cuts < 1 << Math.min(8, Math.max(0, words.length - 1)); cuts++) {
    const lines: string[] = []
    words.forEach((w, i) => {
      if (i && !((cuts >> (i - 1)) & 1)) lines[lines.length - 1] += ` ${w}`
      else lines.push(w)
    })
    const most = Math.max(0.1, ...lines.map(wide))
    // Of two that fit as well, the one with the most even lines.
    const scale = Math.min(aspect / (most + side), 1 / (lines.length * leading + ends)) - most * 1e-3
    if (scale > best.scale) best = { lines, scale }
  }
  return best.lines
}
