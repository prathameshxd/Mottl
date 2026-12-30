import about from "../../community/_template/about.json?raw"
import demo from "../../community/_template/demo.tsx?raw"
import component from "../../community/_template/my-component.tsx?raw"

/** "Folding map!" becomes folding-map. */
export const idOf = (name: string) =>
  name.normalize("NFKD").toLowerCase().replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^[-0-9]+|-+$/g, "").slice(0, 32).replace(/-+$/, "")

/**
 * The files of community/_template, with the component's own name in them. They lie loose in the zip, because
 * Windows and macOS both unpack them into a folder with the zip's name, which is the folder to upload.
 */
export function starter(name: string) {
  const id = idOf(name) || "my-component"
  const Name = id.split("-").map((w) => w[0].toUpperCase() + w.slice(1)).join("")
  const own = (code: string) => code.replaceAll("my-component", id).replaceAll("MyComponent", Name)
  return {
    id,
    files: [
      [`${id}.tsx`, own(component)],
      ["demo.tsx", own(demo)],
      ["about.json", idOf(name) ? about.replace('"My component"', () => JSON.stringify(name.trim())) : about],
    ] as [string, string][],
  }
}

function crc(bytes: Uint8Array) {
  let c = ~0
  for (const b of bytes) {
    c ^= b
    for (let i = 0; i < 8; i++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  }
  return ~c >>> 0
}

/** A plain zip, not squeezed. It saves a library for three small text files. */
export function zip(files: [string, string][]) {
  const text = new TextEncoder()
  const parts: Uint8Array<ArrayBuffer>[] = []
  const list: Uint8Array<ArrayBuffer>[] = []
  let at = 0
  /** Numbers of 2 or 4 bytes, smallest byte first. */
  const pack = (...fields: [number, 2 | 4][]) => new Uint8Array(fields.flatMap(([n, size]) => Array.from({ length: size }, (_, i) => (n >>> (i * 8)) & 255)))
  for (const [path, body] of files) {
    const [name, data] = [text.encode(path), text.encode(body)]
    // Version, names in UTF-8, no squeezing, 1 January 2027, then the sum and the sizes.
    const facts: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [(47 << 9) | (1 << 5) | 1, 2], [crc(data), 4], [data.length, 4], [data.length, 4], [name.length, 2], [0, 2]]
    list.push(pack([0x02014b50, 4], [20, 2], ...facts, [0, 2], [0, 2], [0, 2], [0, 4], [at, 4]), name)
    const head = pack([0x04034b50, 4], ...facts)
    parts.push(head, name, data)
    at += head.length + name.length + data.length
  }
  const size = list.reduce((n, p) => n + p.length, 0)
  return new Blob([...parts, ...list, pack([0x06054b50, 4], [0, 2], [0, 2], [files.length, 2], [files.length, 2], [size, 4], [at, 4], [0, 2])], { type: "application/zip" })
}
