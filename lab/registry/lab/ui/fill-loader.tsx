"use client"

import * as React from "react"
import * as THREE from "three"

import { Loader, type LoaderProps } from "@/registry/lab/hooks/use-loader"

const fragment = /* glsl */ `
uniform float level, time, wave;
uniform vec2 slope_;
uniform vec3 juice;
varying vec2 at;
float top(vec2 p) { return level + dot(p, slope_) + wave * (sin(p.x * 5.0 + time * 5.0) * 0.5 + sin(p.y * 4.0 - time * 4.1 + p.x * 2.0) * 0.5); }
float lamp(vec3 d, vec3 c, float r, float s) { return smoothstep(r, r * s, distance(d, normalize(c))); }
void main() {
  // The camera looks down a little, so you see the surface.
  float tip = 0.3;
  mat3 cam = mat3(1.0, 0.0, 0.0, 0.0, cos(tip), -sin(tip), 0.0, sin(tip), cos(tip));
  vec3 o = cam * vec3(at, 3.0);
  vec3 d = cam * vec3(0.0, 0.0, -1.0);
  float r = length(at);
  float edge = fwidth(r);
  float a = 1.0 - smoothstep(1.0 - edge, 1.0 + edge, r);
  if (a <= 0.0) discard;
  float z = sqrt(max(0.0, 1.0 - r * r));
  vec3 n = cam * vec3(at, z);
  // Inside the glass wall.
  float in_ = 0.93;
  vec3 c = vec3(0.0);
  float cover = 0.0;
  if (r < in_) {
    float zi = sqrt(in_ * in_ - r * r);
    vec3 p0 = o + d * (3.0 - zi);
    vec3 p1 = o + d * (3.0 + zi);
    float h0 = p0.y - top(p0.xz);
    float h1 = p1.y - top(p1.xz);
    vec3 deep = juice * juice * 0.55;
    if (h0 < 0.0) {
      // Seen through the side of the glass.
      float thick = zi * 2.0;
      if (h1 > 0.0) thick *= h0 / (h0 - h1);
      c = mix(juice * 1.12, deep, 1.0 - exp(-thick * 0.62));
      float glow_ = pow(max(0.0, 1.0 - length(p0.xy - vec2(0.25, -0.5))), 2.0);
      c += juice * glow_ * 0.6;
      // A thin bright line where the liquid touches the glass.
      c += vec3(0.9) * smoothstep(0.035, 0.0, abs(h0)) * 0.7;
      cover = 1.0;
      for (int i = 0; i < 7; i++) {
        float f = float(i);
        vec2 b = vec2(sin(f * 2.4 + time * 0.7) * 0.55, mod(f * 0.37 + time * (0.22 + 0.05 * f), 1.8) - 0.95);
        float s = 0.022 + 0.012 * sin(f * 5.0);
        float w = distance(at, b);
        if (b.y < level * 0.95 - 0.05) c += (smoothstep(s, s * 0.7, w) - smoothstep(s * 0.75, s * 0.3, w) * 0.75) * 0.6;
      }
    } else if (h1 < 0.0) {
      // Looking onto the surface.
      float t = h0 / (h0 - h1);
      vec3 q = mix(p0, p1, t);
      vec2 e = vec2(0.02, 0.0);
      vec3 sn = normalize(vec3(top(q.xz - e.xy) - top(q.xz + e.xy), 0.04, top(q.xz - e.yx) - top(q.xz + e.yx)));
      vec3 rf = reflect(d, sn);
      c = mix(juice * 1.25 + 0.06, vec3(1.0), 0.16 + 0.6 * lamp(rf, vec3(-0.3, 0.9, -0.55), 0.6, 0.3));
      cover = 0.97;
    }
  }
  // The glass itself: a bright rim and the reflections of two lamps.
  float f = pow(1.0 - z, 2.6);
  vec3 rf = reflect(vec3(0.0, 0.0, -1.0), vec3(at, z));
  float shine = lamp(rf, vec3(-0.62, 0.72, 0.32), 0.42, 0.72) * 0.9 + lamp(rf, vec3(0.75, -0.4, 0.4), 0.3, 0.4) * 0.25;
  shine += smoothstep(0.03, 0.0, abs(r - 0.955)) * 0.35 * (0.4 + 0.6 * smoothstep(-0.7, 0.9, -at.x + at.y));
  float glass = clamp(f * 0.62 + 0.05, 0.0, 0.8);
  vec3 wall = mix(vec3(1.0), juice, 0.18);
  c = mix(c, wall, cover > 0.0 ? glass * 0.55 : 1.0);
  cover = cover + (1.0 - cover) * glass;
  c = c * cover + shine;
  cover = clamp(cover + shine, 0.0, 1.0);
  gl_FragColor = vec4(min(c, vec3(1.0)) * a, cover * a);
}`

/** A glass ball that fills up. The liquid sloshes whenever the number jumps. */
export function FillLoader({ value, color = "#ff4d2e", children, ...props }: LoaderProps & { /** From 0 to 100. */ value: number; color?: string; children?: React.ReactNode }) {
  const now = React.useRef(value)
  React.useEffect(() => {
    now.current = value
  }, [value])
  return (
    <Loader
      slot="fill-loader"
      {...props}
      value={value}
      build={(stage) => {
        const uniforms = { level: { value: -1 }, time: { value: 0 }, wave: { value: 0 }, slope_: { value: new THREE.Vector2() }, juice: { value: new THREE.Color(color).convertLinearToSRGB() } }
        const sheet = new THREE.Mesh(
          new THREE.PlaneGeometry(2.2, 2.2),
          new THREE.ShaderMaterial({ uniforms, fragmentShader: fragment, transparent: true, premultipliedAlpha: true, toneMapped: false, vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }" }),
        )
        stage.scene.add(sheet)
        const height = (v: number) => -0.95 + (Math.min(100, Math.max(0, v)) / 100) * 1.94
        let at = height(now.current)
        let speed = 0
        let was = now.current
        const lean = [0.12, 0]
        const swing = [0, 0]
        let calm = 0.03
        return {
          resize: () => stage.camera.position.set(0, 0, stage.fit(2.12, 2.12)),
          frame: (dt) => {
            const to = height(now.current)
            if (stage.reduced) {
              at = to
              lean[0] = lean[1] = calm = 0
            } else {
              const jump = now.current - was
              if (jump) {
                // A new number is like a push against the ball.
                const push = Math.min(3, Math.abs(jump) * 0.14)
                swing[0] += push * (Math.sin(uniforms.time.value * 3) > 0 ? 1 : -1)
                swing[1] += push * 0.6
                calm = Math.min(0.07, calm + Math.abs(jump) * 0.0024)
              }
              speed += ((to - at) * 60 - speed * 11) * dt
              at += speed * dt
              for (const i of [0, 1]) {
                swing[i] += (-lean[i] * 62 - swing[i] * 1.5) * dt
                lean[i] = THREE.MathUtils.clamp(lean[i] + swing[i] * dt, -0.6, 0.6)
              }
              calm += (0.012 - calm) * (1 - Math.exp(-dt * 0.9))
              uniforms.time.value += dt
            }
            was = now.current
            uniforms.level.value = at
            uniforms.wave.value = calm
            uniforms.slope_.value.set(lean[0], lean[1])
            return !stage.reduced
          },
        }
      }}
    />
  )
}
