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

// The few extra roles the components need. shadcn uses the same chart names. The five
// chart colours stay apart for colour blind people when they sit next to each other in this order.
// Each has an ink, for words written on top of it.
export const roles = {
  light: {
    positive: "oklch(0.5 0.13 155)",
    "chart-1": "#2b59ff",
    "chart-2": "#ff6a2b",
    "chart-3": "#00a884",
    "chart-4": "#eb9f00",
    "chart-5": "#ec5fa4",
    "chart-1-ink": "#ffffff",
    "chart-2-ink": "#1c0a02",
    "chart-3-ink": "#02170f",
    "chart-4-ink": "#1c1200",
    "chart-5-ink": "#25040f",
    love: "oklch(0.6 0.23 15)",
    "destructive-solid": "oklch(0.53 0.2 25)",
    "destructive-foreground": "oklch(0.99 0.003 25)",
  },
  dark: {
    positive: "oklch(0.76 0.15 155)",
    "chart-1": "#5b82ff",
    "chart-2": "#ec6326",
    "chart-3": "#00a884",
    "chart-4": "#cf8f00",
    "chart-5": "#e0508f",
    "chart-1-ink": "#050b24",
    "chart-2-ink": "#1c0a02",
    "chart-3-ink": "#02170f",
    "chart-4-ink": "#1c1200",
    "chart-5-ink": "#25040f",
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

// Real surfaces, made by the browser itself, so there are no texture files to ship.
const surface = (size, filter) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns='http://www.w3.org/2000/svg' width='${size}' height='${size}'><filter id='f' x='0' y='0' width='100%' height='100%'>${filter}</filter><rect width='100%' height='100%' filter='url(#f)'/></svg>`)}")`
const grey = "<feColorMatrix type='saturate' values='0'/><feComponentTransfer><feFuncA type='linear' slope='0' intercept='1'/></feComponentTransfer>"

// One moment from start to end, for everything that should respect reduced motion.
const still = { "@media (prefers-reduced-motion: reduce)": { animation: "none" } }

export const css = {
  "@utility ui-dots": {
    "background-image": "radial-gradient(circle, currentColor 1.1px, transparent 1.5px)",
    "background-size": "5px 5px",
  },
  // Rainbow light, seen only through a grid of dots. Moves with --x and --y.
  "@utility ui-foil": {
    "background-image":
      "linear-gradient(115deg, #ff5f6d, #ffd36e, #5effb1, #5ab8ff, #c56bff, #ff5f6d, #ffd36e, #5effb1, #5ab8ff)",
    "background-size": "300% 300%",
    "background-position": "var(--x, 50%) var(--y, 50%)",
    "mask-image": "radial-gradient(circle, #000 1.6px, transparent 2.1px)",
    "mask-size": "8px 8px",
    "mix-blend-mode": "screen",
  },
  "@utility ui-grain": {
    "background-image": surface(220, `<feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='2' stitchTiles='stitch'/>${grey}`),
  },
  "@utility ui-brushed": {
    "background-image": surface(600, `<feTurbulence type='fractalNoise' baseFrequency='0.003 0.75' numOctaves='3' stitchTiles='stitch'/>${grey}`),
  },
  "@utility ui-pop": { animation: "ui-pop 480ms var(--ease-bounce) both", ...still },
  "@utility ui-rise": { animation: "ui-rise 320ms var(--ease-agent) both", ...still },
  "@utility ui-fade": { animation: "ui-fade 400ms ease both", ...still },
  // Dots running along a line, and drops falling out of a shape.
  "@keyframes ui-flow": { to: { "stroke-dashoffset": "-22" } },
  "@keyframes ui-drip": {
    from: { opacity: "0" },
    "12%": { opacity: "1" },
    to: { transform: "translateY(var(--fall))" },
  },
  "@keyframes ui-pop": {
    from: { opacity: "0", transform: "scale(0.6)" },
    to: { opacity: "1", transform: "none" },
  },
  "@keyframes ui-rise": {
    from: { opacity: "0", transform: "translateY(8px)" },
    to: { opacity: "1", transform: "none" },
  },
  "@keyframes ui-fade": { from: { opacity: "0" }, to: { opacity: "1" } },
  "@keyframes ui-hop": {
    "0%, 60%, 100%": { transform: "none" },
    "30%": { transform: "translateY(-6px)" },
  },
  "@keyframes ui-chase": {
    "0%": { opacity: "1", transform: "scale(1.15)" },
    "80%, 100%": { opacity: "0.2", transform: "scale(0.5)" },
  },
  "@keyframes ui-draw": { from: { "stroke-dashoffset": "1" }, to: { "stroke-dashoffset": "0" } },
  "@keyframes ui-shake": {
    "20%": { transform: "translateX(-7px)" },
    "45%": { transform: "translateX(6px)" },
    "70%": { transform: "translateX(-3px)" },
  },
  "@keyframes ui-heart": { from: { transform: "scale(0.3)" }, to: { transform: "none" } },
  "@keyframes ui-spark": {
    from: { transform: "translateY(-8px) scale(1.2)", opacity: "1" },
    "55%": { transform: "translateY(var(--far)) scale(1)", opacity: "1" },
    to: { transform: "translateY(calc(var(--far) * 1.1)) scale(0)", opacity: "1" },
  },
  "@keyframes ui-flap-down": { from: { transform: "none" }, to: { transform: "rotateX(-90deg)" } },
  "@keyframes ui-flap-up": { from: { transform: "rotateX(90deg)" }, to: { transform: "none" } },
  "@keyframes ui-feed": { from: { transform: "none" }, to: { transform: "translateY(100%)" } },
  "@keyframes ui-strip-out": { from: { transform: "translateY(-100%)" }, to: { transform: "none" } },
  "@keyframes ui-strip-drop": {
    from: { transform: "none", opacity: "1" },
    "60%": { opacity: "1" },
    to: { transform: "translateY(var(--drop)) rotate(var(--turn))", opacity: "0" },
  },
}
