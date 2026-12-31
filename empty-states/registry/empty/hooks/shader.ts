/**
 * Draws shaders without a 3D library. Browsers allow only a few WebGL canvases on a page, so one of them draws
 * everything, and each component copies its own part. It is made when the first component comes near the screen,
 * and given back when the last one has left.
 */

/** A 2D canvas that a shader reads. Raise the version after painting on it. */
export interface Layer {
  canvas: HTMLCanvasElement
  version: number
}
export type Values = Record<string, number | readonly number[] | Layer>
/** The first five arguments of `drawImage`: which part of the shared canvas holds the picture. */
export type Shot = [HTMLCanvasElement, number, number, number, number]

interface Program {
  program: WebGLProgram
  uniforms: { name: string; type: number; at: WebGLUniformLocation }[]
}
interface Desk {
  gl: WebGLRenderingContext
  programs: Map<string, Program>
  textures: Map<Layer, { texture: WebGLTexture; version: number }>
}

let desk: Desk | undefined
let missing = false
const near = new Set<Element>()

function open() {
  if (desk && !desk.gl.isContextLost()) return desk
  desk = undefined
  if (missing) return
  const gl = document.createElement("canvas").getContext("webgl", { antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" })
  missing = !gl
  if (!gl) return
  // One triangle that covers everything.
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0)
  gl.enable(gl.SCISSOR_TEST)
  gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  return (desk = { gl, programs: new Map(), textures: new Map() })
}

function close() {
  desk?.gl.getExtension("WEBGL_lose_context")?.loseContext()
  desk = undefined
}

function compile(gl: WebGLRenderingContext, fragment: string): Program {
  const program = gl.createProgram()
  for (const [type, code] of [[gl.VERTEX_SHADER, "attribute vec2 at; varying vec2 vUv; void main() { vUv = at * 0.5 + 0.5; gl_Position = vec4(at, 0.0, 1.0); }"], [gl.FRAGMENT_SHADER, fragment]] as const) {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, code)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
  }
  gl.bindAttribLocation(program, 0, "at")
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || "The shader doesn't run here")
  const count = gl.getProgramParameter(program, gl.ACTIVE_UNIFORMS) as number
  const uniforms = Array.from({ length: count }, (_, i) => {
    const { name, type } = gl.getActiveUniform(program, i)!
    // A list is called "drops[0]".
    return { name: name.replace("[0]", ""), type, at: gl.getUniformLocation(program, name)! }
  })
  return { program, uniforms }
}

/** Draws a fragment shader, `width` by `height` pixels. Returns nothing where WebGL is missing. */
export function shade(fragment: string, width: number, height: number, values: Values): Shot | undefined {
  const d = open()
  if (!d) return
  const { gl, programs, textures } = d
  let p = programs.get(fragment)
  if (!p) {
    try {
      p = compile(gl, fragment)
    } catch (error) {
      if (gl.isContextLost()) return
      console.error(error)
      missing = true
      close()
      return
    }
    programs.set(fragment, p)
  }
  const canvas = gl.canvas as HTMLCanvasElement
  if (canvas.width < width) canvas.width = width
  if (canvas.height < height) canvas.height = height
  gl.viewport(0, 0, width, height)
  gl.scissor(0, 0, width, height)
  gl.useProgram(p.program)
  let unit = 0
  for (const { name, type, at } of p.uniforms) {
    const v = values[name]
    if (type === gl.SAMPLER_2D) {
      const layer = v as Layer
      let t = textures.get(layer)
      gl.activeTexture(gl.TEXTURE0 + unit)
      if (!t) {
        textures.set(layer, (t = { texture: gl.createTexture(), version: -1 }))
        gl.bindTexture(gl.TEXTURE_2D, t.texture)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      } else gl.bindTexture(gl.TEXTURE_2D, t.texture)
      if (t.version !== layer.version) {
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, layer.canvas)
        t.version = layer.version
      }
      gl.uniform1i(at, unit++)
    } else if (type === gl.FLOAT) gl.uniform1f(at, v as number)
    else if (type === gl.FLOAT_VEC2) gl.uniform2fv(at, v as number[])
    else if (type === gl.FLOAT_VEC3) gl.uniform3fv(at, v as number[])
    else gl.uniform4fv(at, v as number[])
  }
  gl.drawArrays(gl.TRIANGLES, 0, 3)
  return [canvas, 0, canvas.height - height, width, height]
}

/** Gives back the memory of a layer that is no longer drawn. */
export function forget(layer: Layer) {
  const t = desk?.textures.get(layer)
  if (!t) return
  desk!.gl.deleteTexture(t.texture)
  desk!.textures.delete(layer)
}

/** Says that an element draws with `shade`. While it is near the screen the shared canvas stays. Returns the way to stop. */
export function keep(el: Element) {
  const left = () => near.delete(el) && !near.size && close()
  const sight = new IntersectionObserver(([entry]) => void (entry.isIntersecting ? near.add(el) : left()), { rootMargin: "100% 0px" })
  sight.observe(el)
  return () => {
    sight.disconnect()
    left()
  }
}

/** Red, green and blue of any CSS colour, from 0 to 1. */
export function rgb(color: string) {
  let c = colours.get(color)
  if (!c) {
    const pen = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true })!
    pen.fillStyle = color
    pen.fillRect(0, 0, 1, 1)
    colours.set(color, (c = [...pen.getImageData(0, 0, 1, 1).data.slice(0, 3)].map((n) => n / 255)))
  }
  return c
}
const colours = new Map<string, number[]>()
