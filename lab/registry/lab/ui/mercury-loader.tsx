"use client"

import * as THREE from "three"

import { Loader, type LoaderProps } from "@/registry/lab/hooks/use-loader"

const fragment = /* glsl */ `
uniform float time;
uniform vec3 tint;
varying vec2 at;
float ball(vec3 p, vec3 c, float r) { return length(p - c) - r; }
float melt(float a, float b, float k) { float h = max(k - abs(a - b), 0.0) / k; return min(a, b) - h * h * h * k / 6.0; }
float drops(vec3 p) {
  float t = time;
  float d = ball(p, vec3(0.0, 0.0, 0.0), 0.44 + 0.05 * sin(t * 2.2));
  for (int i = 0; i < 5; i++) {
    float f = float(i) * 1.2566;
    float far = 0.62 + 0.36 * sin(t * 1.5 + f * 2.0);
    vec3 c = vec3(cos(t * 1.15 + f), sin(t * 1.15 + f) * 0.86, sin(t * 0.9 + f * 1.7) * 0.5) * far * 1.12;
    d = melt(d, ball(p, c, 0.2 + 0.05 * sin(f * 3.0)), 0.62);
  }
  return d;
}
vec3 slope(vec3 p) {
  vec2 e = vec2(0.002, 0.0);
  return normalize(vec3(drops(p + e.xyy) - drops(p - e.xyy), drops(p + e.yxy) - drops(p - e.yxy), drops(p + e.yyx) - drops(p - e.yyx)));
}
// A bright studio with a dark horizon, which is what makes metal look like metal.
vec3 room(vec3 d) {
  float y = d.y + 0.08 * sin(d.x * 3.0 + time * 0.4) + 0.04 * sin(d.x * 8.0);
  vec3 sky = mix(vec3(0.97, 0.98, 1.0), vec3(0.5, 0.55, 0.65), smoothstep(0.05, 0.9, y));
  vec3 ground = mix(vec3(0.02, 0.02, 0.03), tint, smoothstep(-0.05, -0.75, y));
  vec3 c = mix(ground, sky, smoothstep(-0.05, 0.06, y));
  c += smoothstep(0.1, 0.02, abs(d.x + 0.45)) * smoothstep(0.1, 0.5, y) * 0.8;
  return c;
}
void main() {
  vec3 p = vec3(at, 2.2);
  float near_ = 9.0;
  bool hit = false;
  for (int i = 0; i < 56; i++) {
    float d = drops(p);
    near_ = min(near_, d);
    if (d < 0.002) { hit = true; break; }
    p.z -= d * 0.92;
    if (p.z < -2.2) break;
  }
  if (!hit) discard;
  vec3 n = slope(p);
  float face = max(0.0, n.z);
  vec3 c = room(reflect(vec3(0.0, 0.0, -1.0), n));
  c = mix(c, vec3(0.95, 0.97, 1.0), pow(1.0 - face, 5.0) * 0.6);
  float a = clamp(face * face * 26.0, 0.0, 1.0);
  gl_FragColor = vec4(c * a, a);
}`

/** Drops of liquid metal that run into each other and tear apart again. */
export function MercuryLoader({ color = "#8f7bff", ...props }: LoaderProps & { /** The floor that it mirrors. */ color?: string }) {
  return (
    <Loader
      slot="mercury-loader"
      {...props}
      build={(stage) => {
        const uniforms = { time: { value: 1.4 }, tint: { value: new THREE.Color(color).convertLinearToSRGB() } }
        const sheet = new THREE.Mesh(
          new THREE.PlaneGeometry(4, 4),
          new THREE.ShaderMaterial({ uniforms, fragmentShader: fragment, transparent: true, premultipliedAlpha: true, toneMapped: false, vertexShader: "varying vec2 at; void main() { at = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }" }),
        )
        stage.scene.add(sheet)
        return {
          resize: () => stage.camera.position.set(0, 0, stage.fit(3.3, 3.3)),
          frame: (dt) => {
            if (!stage.reduced) uniforms.time.value += dt * 1.25
            return !stage.reduced
          },
        }
      }}
    />
  )
}
