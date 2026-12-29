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
    signal: "oklch(0.53 0.225 262)",
    "signal-solid": "oklch(0.53 0.225 262)",
    "signal-foreground": "oklch(0.99 0.003 262)",
    "signal-soft": "oklch(0.965 0.017 262)",
    positive: "oklch(0.52 0.13 155)",
    "destructive-solid": "oklch(0.53 0.2 25)",
    "destructive-foreground": "oklch(0.99 0.003 25)",
  },
  dark: {
    signal: "oklch(0.7 0.165 262)",
    "signal-solid": "oklch(0.53 0.225 262)",
    "signal-foreground": "oklch(0.99 0.003 262)",
    "signal-soft": "oklch(0.255 0.045 262)",
    positive: "oklch(0.77 0.14 155)",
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

export const css = {
  "@keyframes agent-sweep": {
    from: { "mask-position": "150% 0" },
    to: { "mask-position": "-50% 0" },
  },
  "@keyframes agent-word": {
    from: { opacity: "0", filter: "blur(3px)" },
    to: { opacity: "1", filter: "blur(0)" },
  },
  "@keyframes agent-rise": {
    from: { opacity: "0", transform: "translateY(6px)" },
    to: { opacity: "1", transform: "none" },
  },
  "@keyframes agent-chase": {
    "0%": { opacity: "1", transform: "scale(1)" },
    "70%, 100%": { opacity: "0.16", transform: "scale(0.55)" },
  },
  "@keyframes agent-beat": {
    "0%, 100%": { transform: "scale(1)" },
    "50%": { transform: "scale(0.7)" },
  },
  "@keyframes agent-dots": {
    from: { "mask-position": "-80% 0" },
    to: { "mask-position": "180% 0" },
  },
  "@utility agent-dots": {
    "background-image": "radial-gradient(circle, currentColor 1.1px, transparent 1.5px)",
    "background-size": "5px 5px",
    "background-position": "0 0",
  },
  "@utility agent-dots-moving": {
    "mask-image": "linear-gradient(90deg, transparent, #000 50%, transparent)",
    "mask-size": "55% 100%",
    "mask-repeat": "no-repeat",
    animation: "agent-dots 1.5s linear infinite",
    "@media (prefers-reduced-motion: reduce)": { animation: "none", "mask-image": "none" },
  },
  "@keyframes agent-hum": {
    "0%, 100%": { height: "4px" },
    "50%": { height: "18px" },
  },
  "@utility agent-sweep": {
    "mask-image": "linear-gradient(100deg, #000 40%, rgb(0 0 0 / 0.35) 50%, #000 60%)",
    "mask-size": "200% 100%",
    animation: "agent-sweep 1.8s linear infinite",
    "@media (prefers-reduced-motion: reduce)": { animation: "none", "mask-image": "none" },
  },
  "@utility agent-word": {
    animation: "agent-word 420ms cubic-bezier(0.22, 1, 0.36, 1) both",
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  },
  "@utility agent-rise": {
    animation: "agent-rise 320ms cubic-bezier(0.22, 1, 0.36, 1) both",
    "@media (prefers-reduced-motion: reduce)": { animation: "none" },
  },
}
