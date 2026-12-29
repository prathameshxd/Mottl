"use client"

import * as React from "react"
import * as THREE from "three"

/** One solid piece. All sizes are in pixels, from the middle of the canvas, with y up. */
export interface GlassShape {
  x: number
  y: number
  /** How high its middle floats over the page. */
  z?: number
  width: number
  height: number
  /** Thickness. */
  depth: number
  /** Corner radius. */
  round: number
  /** How much the face bulges, from 0 to 1. */
  dome?: number
  /** Colour of the glass. White is clear. */
  tint?: THREE.ColorRepresentation
  /** How strong the colour is. 1 is a light tint. */
  dye?: number
  /** A cut stone with this many sides, instead of a rounded shape. */
  sides?: number
}

export interface GlassView {
  shapes: GlassShape[]
  /** Distance in pixels at which pieces flow into each other. */
  blend?: number
  /** Leaning, in radians: around x, y and z. */
  lean?: [number, number, number]
  /** Turns a cut stone round its middle, in radians, without turning the words. */
  spin?: number
  /** 0 is glass, 1 is liquid metal. */
  metal?: number
  /** Makes what is under the first shape look closer. 0.3 is a third closer. */
  zoom?: number
  /** Rings on liquid metal: where they start, how high, and how old in seconds. */
  ripple?: { x: number; y: number; high: number; age: number }
  /** A lamp inside the first shape, which also lights the page around it. Power goes from 0 to 1. */
  glow?: { color: THREE.ColorRepresentation; power: number }
  /** Lets the ink travel along with the first shape. */
  carry?: boolean
  /** How strong the shadow is. */
  shadow?: number
  /** Return true while something still moves. */
  moving?: boolean
}

type Paint = (c: CanvasRenderingContext2D, width: number, height: number) => void

export interface GlassOptions {
  /** Called for every frame. */
  frame: (dt: number, reduced: boolean) => GlassView
  /** Drawn flat on the page, under the glass. (0, 0) is the middle, y down. */
  under?: Paint
  /** What the glass shows in place of `under`, if that should differ. */
  through?: Paint
  /** Drawn inside the glass, or on top of the metal. */
  ink?: Paint
  /** A picture on the page that the glass lies on, so it can bend it. */
  behind?: React.RefObject<HTMLImageElement | HTMLCanvasElement | null>
}

const MAX = 4

const fragment = /* glsl */ `
precision highp float;
uniform sampler2D own, seen, ink;
uniform vec2 size;
uniform vec4 at[${MAX}];
uniform vec4 dim[${MAX}];
uniform vec4 dye[${MAX}];
uniform vec4 ripple;
uniform vec3 glow, tone;
uniform bool carry;
uniform mat3 turn;
uniform int count;
uniform float blend, metal, zoom, shade, spin;
varying vec2 vUv;

const float FLOOR = 0.0;

float piece(vec3 p, int i) {
  vec3 q = p - at[i].xyz;
  vec4 s = dim[i];
  if (dye[i].w > 2.5) {
    // A cut stone: flat sides, a wide slope, and a flat table on top.
    float a = 6.2831853 / dye[i].w;
    float w = mod((atan(q.y, q.x) - spin) + a * 0.5, a) - a * 0.5;
    float d = length(q.xy) * cos(w) - s.x;
    float w2 = mod((atan(q.y, q.x) - spin), a) - a * 0.5;
    float d2 = length(q.xy) * cos(w2) - s.x;
    float z = abs(q.z) - s.z;
    // The back is flat, so the light has a plain floor to bounce off.
    if (q.z < 0.0) return max(d, z);
    return max(max(d, z), max((d + z + s.w) * 0.7071, (d2 * 0.52 + z * 0.854 + s.w * 0.62)));
  }
  vec2 b = abs(q.xy) - s.xy + s.w;
  float d = length(max(b, 0.0)) + min(max(b.x, b.y), 0.0) - s.w;
  vec2 k = q.xy / s.xy;
  float high = s.z * (1.0 + at[i].w * (0.35 - 0.6 * min(1.0, dot(k, k))));
  float e = min(high * 0.96, min(s.x, s.y) * 0.9);
  vec2 w = vec2(d + e, abs(q.z) - high + e);
  return min(max(w.x, w.y), 0.0) + length(max(w, 0.0)) - e;
}

float solid(vec3 p) {
  p = turn * p;
  float d = piece(p, 0);
  for (int i = 1; i < ${MAX}; i++) {
    if (i >= count) break;
    float o = piece(p, i);
    if (blend > 0.0) {
      float h = max(blend - abs(d - o), 0.0) / blend;
      d = min(d, o) - h * h * blend * 0.25;
    } else d = min(d, o);
  }
  if (ripple.z > 0.0) {
    float r = length(p.xy - ripple.xy);
    float front = ripple.w * 2.2;
    d -= ripple.z * sin((r - front) * 26.0) * exp(-abs(r - front) * 5.0) * exp(-ripple.w * 3.0);
  }
  return d;
}

vec3 slope(vec3 p) {
  vec2 e = vec2(0.004, -0.004);
  return normalize(e.xyy * solid(p + e.xyy) + e.yyx * solid(p + e.yyx) + e.yxy * solid(p + e.yxy) + e.xxx * solid(p + e.xxx));
}

float lamp(vec2 p, vec2 half_, float soft) {
  vec2 d = smoothstep(half_ + soft, half_ - soft, abs(p));
  return d.x * d.y;
}

// The room it lies in: a big lamp overhead with a window cross, a strip at the side, a dark wall between.
vec3 room(vec3 d) {
  float up = d.y * 0.5 + 0.5;
  vec3 c = mix(vec3(0.16, 0.16, 0.18), vec3(0.62, 0.65, 0.7), smoothstep(0.1, 0.95, up));
  vec2 p = d.xy / max(0.18, d.z + 0.45);
  float win = lamp(p - vec2(-0.42, 0.72), vec2(0.42, 0.3), 0.035);
  win *= 1.0 - lamp(p - vec2(-0.42, 0.72), vec2(0.022, 1.0), 0.012);
  c += win * vec3(2.6, 2.65, 2.75);
  c += lamp(p - vec2(1.05, 0.1), vec2(0.12, 0.8), 0.06) * vec3(1.7, 1.6, 1.5);
  c += lamp(p - vec2(0.1, -1.05), vec2(0.9, 0.16), 0.1) * vec3(0.75, 0.8, 0.95);
  c *= 1.0 - 0.72 * lamp(p - vec2(0.45, 0.35), vec2(0.2, 1.4), 0.2);
  return c;
}

// What liquid metal shows: a pale sky, a dark line where the room ends, and the page itself below.
vec3 chrome(vec3 d) {
  float y = d.y + 0.05 * sin(d.x * 4.0 + 0.6) + 0.03 * sin(d.x * 9.0);
  vec3 sky = mix(vec3(0.97, 0.98, 1.0), vec3(0.56, 0.6, 0.68), smoothstep(0.02, 0.85, y));
  sky += lamp(vec2(d.x + 0.2, y - 0.8), vec2(0.75, 0.09), 0.09) * 0.7;
  vec3 ground = mix(vec3(0.03), tone * 0.95 + 0.06, smoothstep(-0.02, -0.55, y));
  return mix(ground, sky, smoothstep(-0.05, 0.05, y));
}

vec4 look(sampler2D t, vec2 p) {
  return texture2D(t, p * 100.0 / size + 0.5);
}

// How much light the solid takes away from the page, and how much it gathers.
vec2 cast_(vec2 p) {
  vec3 q = vec3(p + vec2(-0.05, 0.1), at[0].z);
  float d = solid(q);
  float high = max(0.0, at[0].z - dim[0].z);
  float soft = 0.1 + high * 0.7;
  float dark = smoothstep(soft, -soft, d) * shade;
  float ring = exp(-pow((solid(vec3(p + vec2(0.02, 0.05), at[0].z)) + 0.09) / 0.06, 2.0));
  float side = smoothstep(0.0, 0.5, dot(normalize(p - at[0].xy + 1e-4), normalize(vec2(0.35, -1.0))));
  return vec2(dark, ring * side * (1.0 - metal));
}

vec4 page(sampler2D t, vec2 p) {
  vec4 c = look(t, p);
  vec2 l = cast_(p);
  c.rgb *= 1.0 - l.x * 0.7;
  c.a = c.a + (1.0 - c.a) * l.x * 0.7;
  c.rgb += l.y * 0.55 * (0.25 + c.rgb);
  c.a = min(1.0, c.a + l.y * 0.18);
  float off = max(0.0, solid(vec3(p, at[0].z)));
  vec3 lit = glow * (0.62 * exp(-off * 5.0) + 0.24 * exp(-off * 1.7));
  // Fades to nothing before the canvas ends.
  vec2 rim = (size * 0.005 - abs(p)) / (size * 0.0022);
  lit *= smoothstep(0.0, 1.0, min(rim.x, 1.0)) * smoothstep(0.0, 1.0, min(rim.y, 1.0));
  c.rgb += lit * (1.0 - c.rgb);
  c.a = max(c.a, min(1.0, c.a + max(lit.r, max(lit.g, lit.b)) * 0.8));
  return c;
}

vec4 under_(vec2 p) {
  vec2 mid = at[0].xy;
  p = mid + (p - mid) * (1.0 - zoom);
  // Light comes down through the glass, so under it the page is lit, not in shadow.
  vec4 c = look(seen, p);
  c.rgb *= 1.0 + 0.5 * cast_(p).y;
  return c;
}

void main() {
  vec2 xy = (vUv - 0.5) * size / 100.0;
  vec3 p = vec3(xy, 1.6);
  vec3 v = vec3(0.0, 0.0, -1.0);
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = solid(p);
    if (d < 0.0012) { hit = true; break; }
    p.z -= d * 0.82;
    if (p.z < -0.6) break;
  }
  if (!hit) {
    gl_FragColor = page(own, xy);
    return;
  }
  vec3 n = slope(p);
  vec3 lp = turn * p;
  float face = clamp(-dot(v, n), 0.0, 1.0);
  vec3 shine = room(normalize(reflect(v, n)));
  // The outermost pixel fades into the page, or the outline looks like stairs.
  float whole = clamp(dim[0].z * 90.0 * face * face, 0.0, 1.0);

  if (metal > 0.5) {
    vec3 c = chrome(normalize(reflect(v, n) + vec3(0.0, 0.3, 0.0)));
    vec4 mark = look(ink, lp.xy);
    c = c * (1.0 - mark.a) + mark.rgb;
    gl_FragColor = mix(page(own, xy), vec4(min(c, vec3(1.0)), 1.0), whole);
    return;
  }

  // Which piece this is, for its colour.
  vec3 stain = vec3(0.0);
  float sum = 0.0;
  for (int i = 0; i < ${MAX}; i++) {
    if (i >= count) break;
    float w = exp(-max(0.0, piece(lp, i)) * 24.0);
    stain += dye[i].rgb * w;
    sum += w;
  }
  stain /= max(sum, 1e-4);

  // In through the front, along the inside, and out through the back.
  vec3 r = refract(v, n, 1.0 / 1.48);
  vec3 q = p - n * 0.02;
  float far = 0.0;
  for (int i = 0; i < 40; i++) {
    float d = -solid(q);
    if (d < 0.0015 && i > 0) break;
    d = max(d, 0.003) * 0.9;
    q += r * d;
    far += d;
  }
  vec3 back = -slope(q);

  vec3 through;
  float cover = 0.0;
  vec3 bend = vec3(1.44, 1.48, 1.53);
  for (int k = 0; k < 3; k++) {
    vec3 o = refract(r, back, bend[k]);
    vec4 c;
    if (dot(o, o) < 0.01) {
      // Light that can't get out bounces round inside: this makes the bright and dark rim.
      vec3 b = reflect(r, back);
      vec2 land = q.xy + b.xy * 0.5;
      c = mix(vec4(room(b), 1.0), under_(land), 0.55);
      c.a = max(c.a, 0.5);
    } else {
      float t = (FLOOR - q.z) / min(o.z, -0.12);
      c = under_(q.xy + o.xy * clamp(t, 0.0, 1.6));
    }
    through[k] = c[k];
    if (k == 1) cover = c.a;
  }
  vec3 pass = exp(-stain * far * 2.2);
  float grey = dot(pass, vec3(0.3333));
  through *= pass;
  // Coloured glass also glows a little by itself, or it goes black on a dark picture.
  vec3 self = pow(pass, vec3(0.6)) * (1.0 - grey) * 0.8;
  through = through + self * (1.0 - through);
  // Where the page shows straight through, the glass still colours it.
  through += pass * (1.0 - grey) * (1.0 - cover);
  cover += (1.0 - cover) * (1.0 - grey);

  // The lamp sits in the middle and is brightest where the glass is thick.
  float core = exp(-dot(lp.xy - at[0].xy, lp.xy - at[0].xy) / max(0.02, dim[0].y * dim[0].y * 0.55));
  vec3 light = glow * (0.45 + 1.1 * core) + vec3(dot(glow, vec3(0.3333))) * core * 0.75;
  through += light * (1.0 - through * 0.6);
  cover = max(cover, min(1.0, dot(light, vec3(0.6))));

  vec3 lr = turn * r;
  float ti = (at[0].z - lp.z) / min(lr.z, -0.05);
  vec4 mark = look(ink, lp.xy + lr.xy * clamp(ti, 0.0, 3.0) - (carry ? at[0].xy : vec2(0.0)));
  through = through * (1.0 - mark.a) + mark.rgb;
  cover = cover + (1.0 - cover) * mark.a;

  float f = 0.045 + 0.955 * pow(1.0 - face, 4.0);
  vec3 c = through * (1.0 - f) + shine * f;
  // The clear glint of the lamp itself.
  float glint = max(0.0, max(shine.r, max(shine.g, shine.b)) - 1.4);
  c += glint * 0.32;
  float a = clamp(cover * (1.0 - f) + f + glint * 0.32, 0.0, 1.0);
  // The rim catches the light on two sides and splits it into colours.
  float edge = smoothstep(0.8, 0.35, face) * smoothstep(0.02, 0.22, face);
  float side = pow(abs(dot(normalize(n.xy + 1e-4), vec2(-0.55, 0.835))), 2.5);
  vec3 rim = (0.72 + 0.28 * cos(6.283 * (face * 1.5 + vec3(0.0, 0.33, 0.67)))) * edge * (0.12 + 0.75 * side);
  if (dye[0].w > 0.5) rim *= 0.0;
  c += rim * (1.0 - c);
  a = max(a, min(1.0, a + max(rim.r, max(rim.g, rim.b)) * 0.9));
  c = min(c, vec3(1.0));
  gl_FragColor = vec4(min(c, vec3(a)), a);
  if (whole < 1.0) gl_FragColor = mix(page(own, xy), gl_FragColor, whole);
}
`

interface Rig {
  renderer: THREE.WebGLRenderer
  scene: THREE.Scene
  camera: THREE.OrthographicCamera
  uniforms: Record<string, THREE.IUniform>
}
let rig: Rig | null | undefined

/** Browsers allow about 16 3D canvases, so every piece of glass on the page is drawn by this one. */
function getRig() {
  if (rig !== undefined) return rig
  try {
    const renderer = new THREE.WebGLRenderer({ alpha: true, premultipliedAlpha: true, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" })
    renderer.setPixelRatio(1)
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace
    const list = () => Array.from({ length: MAX }, () => new THREE.Vector4(0, 0, 0, 1))
    const uniforms: Rig["uniforms"] = {
      own: { value: null }, seen: { value: null }, ink: { value: null }, size: { value: new THREE.Vector2() },
      at: { value: list() }, dim: { value: list() }, dye: { value: list() }, ripple: { value: new THREE.Vector4() },
      turn: { value: new THREE.Matrix3() }, count: { value: 1 }, blend: { value: 0 }, metal: { value: 0 }, zoom: { value: 0 }, shade: { value: 0.4 }, spin: { value: 0 }, glow: { value: new THREE.Vector3() }, tone: { value: new THREE.Vector3() }, carry: { value: false },
    }
    const scene = new THREE.Scene()
    const sheet = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({ uniforms, fragmentShader: fragment, vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }", blending: THREE.NoBlending, depthTest: false }),
    )
    sheet.frustumCulled = false
    scene.add(sheet)
    renderer.domElement.addEventListener("webglcontextlost", () => {
      rig = undefined
    })
    rig = { renderer, scene, camera: new THREE.OrthographicCamera(), uniforms }
  } catch {
    rig = null
  }
  return rig
}

const colour = new THREE.Color()

/**
 * Draws glass in a canvas. Put the canvas on top of the real control, a
 * little bigger than it, so the shadow has room.
 */
export function useGlass(options: GlassOptions) {
  const canvas = React.useRef<HTMLCanvasElement>(null)
  const latest = React.useRef(options)
  const wake = React.useRef(() => {})
  const paint = React.useRef(() => {})
  const [state, setState] = React.useState<"loading" | "ready" | "failed">("loading")

  React.useEffect(() => {
    latest.current = options
    paint.current()
  })

  React.useEffect(() => {
    const el = canvas.current!
    const flat = el.getContext("2d")!
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
    let raf = 0
    let last = 0
    let seen = false
    let stale = true
    let shown = false
    const layers = [0, 1, 2].map(() => {
      const c = document.createElement("canvas")
      const map = new THREE.CanvasTexture(c)
      map.generateMipmaps = false
      map.minFilter = THREE.LinearFilter
      map.premultiplyAlpha = true
      return { c, map, x: c.getContext("2d")! }
    })
    // Sharp on a phone without drawing nine times the pixels.
    const ratio = Math.min(2.5, Math.max(2, devicePixelRatio))

    const tone = new THREE.Vector3(0.5, 0.5, 0.5)
    let page = ""
    const repaint = () => {
      // Metal reflects the page, so find out what colour that is.
      for (let up: HTMLElement | null = el; up; up = up.parentElement) {
        const bg = getComputedStyle(up).backgroundColor
        if (bg === "transparent" || /, 0\)$/.test(bg)) continue
        if (bg !== page) {
          page = bg
          const x = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d")!
          x.fillStyle = bg
          x.fillRect(0, 0, 1, 1)
          const [r, g, b] = x.getImageData(0, 0, 1, 1).data
          tone.set(r / 255, g / 255, b / 255)
        }
        break
      }
      const { under, through, ink, behind } = latest.current
      const w = el.clientWidth
      const h = el.clientHeight
      const put = (l: (typeof layers)[number], draws: (Paint | undefined)[], picture = false) => {
        const [W, H] = [Math.round(w * ratio), Math.round(h * ratio)]
        if (l.c.width !== W || l.c.height !== H) {
          l.c.width = W
          l.c.height = H
          l.map.dispose()
        }
        l.x.setTransform(1, 0, 0, 1, 0, 0)
        l.x.clearRect(0, 0, W, H)
        l.x.setTransform(ratio, 0, 0, ratio, 0, 0)
        const pic = picture ? behind?.current : null
        if (pic) {
          // The same part of the picture that lies under this canvas, cropped the way object-fit: cover does.
          const a = el.getBoundingClientRect()
          const b = pic.getBoundingClientRect()
          const pw = pic instanceof HTMLImageElement ? pic.naturalWidth : pic.width
          const ph = pic instanceof HTMLImageElement ? pic.naturalHeight : pic.height
          if (pw && ph && b.width) {
            const s = Math.max(b.width / pw, b.height / ph)
            const k = w / a.width
            l.x.drawImage(pic, (b.left - a.left + (b.width - pw * s) / 2) * k, (b.top - a.top + (b.height - ph * s) / 2) * k, pw * s * k, ph * s * k)
          }
        }
        l.x.translate(w / 2, h / 2)
        for (const d of draws) {
          l.x.save()
          d?.(l.x, w, h)
          l.x.restore()
        }
        l.map.needsUpdate = true
      }
      put(layers[0], [under])
      put(layers[1], [through ?? under], true)
      put(layers[2], [ink])
      stale = false
    }

    const tick = (now: number) => {
      raf = 0
      const g = getRig()
      if (!g) return setState("failed")
      const dt = last ? Math.min(0.034, (now - last) / 1000) : 1 / 60
      last = now
      const view = latest.current.frame(dt, reduced)
      if (stale) repaint()
      const w = el.clientWidth
      const h = el.clientHeight
      if (!w || !h) return
      const W = Math.round(w * ratio)
      const H = Math.round(h * ratio)
      const u = g.uniforms
      u.own.value = layers[0].map
      u.seen.value = layers[1].map
      u.ink.value = layers[2].map
      u.size.value.set(w, h)
      u.count.value = Math.min(MAX, view.shapes.length)
      u.blend.value = (view.blend ?? 0) / 100
      u.metal.value = view.metal ?? 0
      u.zoom.value = view.zoom ?? 0
      u.shade.value = view.shadow ?? 0.4
      u.spin.value = view.spin ?? 0
      colour.set(view.glow?.color ?? "#000").convertLinearToSRGB()
      u.glow.value.set(colour.r, colour.g, colour.b).multiplyScalar(view.glow?.power ?? 0)
      u.tone.value.copy(tone)
      u.carry.value = view.carry ?? false
      const r = view.ripple
      u.ripple.value.set((r?.x ?? 0) / 100, (r?.y ?? 0) / 100, (r?.high ?? 0) / 100, r?.age ?? 0)
      const [lx, ly, lz] = view.lean ?? [0, 0, 0]
      u.turn.value.setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(lx, ly, lz)).transpose())
      view.shapes.slice(0, MAX).forEach((s, i) => {
        u.at.value[i].set(s.x / 100, s.y / 100, (s.z ?? s.depth / 2 + 4) / 100, s.dome ?? 0)
        u.dim.value[i].set(s.width / 200, s.height / 200, s.depth / 200, Math.min(s.round, s.width / 2, s.height / 2) / 100)
        colour.set(s.tint ?? "#fff")
        const k = s.dye ?? 1
        // Glass takes out the light that is not its colour.
        u.dye.value[i].set(-Math.log(Math.max(0.02, colour.r)) * k, -Math.log(Math.max(0.02, colour.g)) * k, -Math.log(Math.max(0.02, colour.b)) * k, s.sides ?? 0)
      })
      const all = g.renderer.domElement
      if (all.width < W || all.height < H) g.renderer.setSize(Math.max(all.width, W), Math.max(all.height, H), false)
      g.renderer.setViewport(0, 0, W, H)
      g.renderer.setScissor(0, 0, W, H)
      g.renderer.setScissorTest(true)
      g.renderer.render(g.scene, g.camera)
      if (el.width !== W || el.height !== H) {
        el.width = W
        el.height = H
      }
      flat.globalCompositeOperation = "copy"
      flat.drawImage(all, 0, all.height - H, W, H, 0, 0, W, H)
      if (!shown) {
        shown = true
        setState("ready")
      }
      if (view.moving) wake.current()
      else last = 0
    }
    wake.current = () => {
      if (!raf && seen) raf = requestAnimationFrame(tick)
    }
    paint.current = () => {
      stale = true
      wake.current()
    }
    const view = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting
      last = 0
      wake.current()
    }, { rootMargin: "80px" })
    view.observe(el)
    const sizes = new ResizeObserver(() => paint.current())
    sizes.observe(el)
    const pic = latest.current.behind?.current
    const loaded = () => paint.current()
    pic?.addEventListener("load", loaded)
    if (pic) sizes.observe(pic)
    void document.fonts.ready.then(loaded)
    return () => {
      cancelAnimationFrame(raf)
      wake.current = paint.current = () => {}
      view.disconnect()
      sizes.disconnect()
      pic?.removeEventListener("load", loaded)
      for (const l of layers) l.map.dispose()
    }
  }, [])

  return { canvas, state, wake: React.useCallback(() => wake.current(), []), repaint: React.useCallback(() => paint.current(), []) }
}

/** A number on a spring. */
export class Spring {
  value: number
  speed = 0
  constructor(public to: number, public stiff = 260, public damp = 17) {
    this.value = to
  }
  /** Moves on, and says whether it still moves. */
  step(dt: number, reduced = false) {
    if (reduced) {
      this.value = this.to
      this.speed = 0
      return false
    }
    // Two half steps keep a stiff spring calm on a slow screen.
    for (let i = 0; i < 2; i++) {
      this.speed += ((this.to - this.value) * this.stiff - this.speed * this.damp) * (dt / 2)
      this.value += this.speed * (dt / 2)
    }
    const near = Math.max(1e-3, Math.abs(this.to) * 1e-3)
    if (Math.abs(this.to - this.value) < near && Math.abs(this.speed) < near * 8) {
      this.value = this.to
      this.speed = 0
      return false
    }
    return true
  }
}

/** Writes words in the font of an element. */
export function write(c: CanvasRenderingContext2D, el: Element | null, text: string, x: number, y: number, colour?: string) {
  if (!el) return
  const s = getComputedStyle(el)
  c.font = `${s.fontWeight} ${s.fontSize} ${s.fontFamily}`
  c.letterSpacing = s.letterSpacing === "normal" ? "0px" : s.letterSpacing
  c.textAlign = "center"
  c.textBaseline = "alphabetic"
  c.fillStyle = colour ?? s.color
  const m = c.measureText("x")
  c.fillText(text, x, y + m.actualBoundingBoxAscent * 0.66)
}
