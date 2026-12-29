// Single source for every colour and motion value. `npm run tokens` writes
// src/tokens.css (used by the showcase) and registry.json (used by installs).

// The full palette. Optional for people who already have a shadcn theme.
export const palette = {
  light: {
    background: "oklch(0.988 0.0015 100)",
    foreground: "oklch(0.205 0.004 100)",
    card: "oklch(1 0 0)",
    "card-foreground": "oklch(0.205 0.004 100)",
    popover: "oklch(1 0 0)",
    "popover-foreground": "oklch(0.205 0.004 100)",
    primary: "oklch(0.205 0.004 100)",
    "primary-foreground": "oklch(0.988 0.0015 100)",
    secondary: "oklch(0.962 0.002 100)",
    "secondary-foreground": "oklch(0.205 0.004 100)",
    muted: "oklch(0.962 0.002 100)",
    "muted-foreground": "oklch(0.5 0.005 100)",
    accent: "oklch(0.94 0.0025 100)",
    "accent-foreground": "oklch(0.205 0.004 100)",
    destructive: "oklch(0.53 0.2 25)",
    border: "oklch(0.915 0.003 100)",
    input: "oklch(0.86 0.004 100)",
    ring: "oklch(0.53 0.225 262)",
    radius: "0.75rem",
  },
  dark: {
    background: "oklch(0.165 0.003 100)",
    foreground: "oklch(0.955 0.002 100)",
    card: "oklch(0.2 0.003 100)",
    "card-foreground": "oklch(0.955 0.002 100)",
    popover: "oklch(0.22 0.003 100)",
    "popover-foreground": "oklch(0.955 0.002 100)",
    primary: "oklch(0.955 0.002 100)",
    "primary-foreground": "oklch(0.185 0.003 100)",
    secondary: "oklch(0.245 0.004 100)",
    "secondary-foreground": "oklch(0.955 0.002 100)",
    muted: "oklch(0.245 0.004 100)",
    "muted-foreground": "oklch(0.71 0.005 100)",
    accent: "oklch(0.28 0.004 100)",
    "accent-foreground": "oklch(0.955 0.002 100)",
    destructive: "oklch(0.7 0.18 25)",
    border: "oklch(0.285 0.004 100)",
    input: "oklch(0.36 0.005 100)",
    ring: "oklch(0.7 0.165 262)",
  },
}

// The few extra roles the components need on top of shadcn's own names.
export const roles = {
  light: {
    love: "oklch(0.6 0.23 15)",
    "destructive-solid": "oklch(0.53 0.2 25)",
    "destructive-foreground": "oklch(0.99 0.003 25)",
  },
  dark: {
    love: "oklch(0.68 0.21 15)",
    "destructive-solid": "oklch(0.53 0.2 25)",
    "destructive-foreground": "oklch(0.99 0.003 25)",
  },
}

// A real spring, written as a CSS easing curve. Lower damping means more bounce.
function spring(damping, turns) {
  const w = turns * Math.PI * 2
  const d = w * Math.sqrt(1 - damping ** 2)
  const points = Array.from({ length: 41 }, (_, i) => {
    const t = i / 40
    const at = 1 - Math.exp(-damping * w * t) * (Math.cos(d * t) + ((damping * w) / d) * Math.sin(d * t))
    return i === 40 ? "1" : at.toFixed(3).replace(/\.?0+$/, "")
  })
  return `linear(${points.join(", ")})`
}

export const theme = {
  "ease-spring": spring(0.66, 1.5),
  "ease-bounce": spring(0.46, 1.9),
  "ease-agent": "cubic-bezier(0.22, 1, 0.36, 1)",
}

// One moment from start to end, for everything that should respect reduced motion.
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } }

export const css = {
  "@utility ui-pop": { animation: "ui-pop 480ms var(--ease-bounce) both", ...still },
  "@utility ui-rise": { animation: "ui-rise 320ms var(--ease-agent) both", ...still },
  "@keyframes ui-pop": {
    from: { opacity: "0", transform: "scale(0.6)" },
    to: { opacity: "1", transform: "none" },
  },
  "@keyframes ui-rise": {
    from: { opacity: "0", transform: "translateY(8px)" },
    to: { opacity: "1", transform: "none" },
  },
  "@keyframes ui-fade": { from: { opacity: "0" }, to: { opacity: "1" } },
  "@keyframes ui-word-in": {
    from: { opacity: "0", transform: "translateY(0.45em)" },
    to: { opacity: "1", transform: "none" },
  },
  "@keyframes ui-word-slide": { from: { transform: "translateX(var(--from))" }, to: { transform: "none" } },
  "@keyframes ui-word-ink": { from: { opacity: "0.25" }, to: { opacity: "1" } },
  "@keyframes ui-picture-wipe": { from: { "clip-path": "var(--in)" }, to: { "clip-path": "inset(0)" } },
  "@keyframes ui-stub-print": {
    from: { opacity: "0", transform: "scale(1.9) rotate(-14deg)" },
    to: { opacity: "1", transform: "rotate(-3deg)" },
  },
}
