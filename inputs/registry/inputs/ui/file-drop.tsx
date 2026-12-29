"use client"

import * as React from "react"
import { Check, RotateCcw, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface DroppedFile {
  id: string
  name: string
  /** In bytes. */
  size: number
  /** From 0 to 1. Leave it out once the file is in. */
  progress?: number
  /** A picture to show on the sheet. */
  preview?: string
  error?: string
}

export interface FileDropProps {
  files: DroppedFile[]
  onAdd: (files: File[]) => void
  onRemove: (id: string) => void
  onRetry?: (id: string) => void
  /** The same as on a file input, such as "image/*,.pdf". */
  accept?: string
  multiple?: boolean
  label?: string
  hint?: string
  className?: string
}

// How each sheet comes to rest. The same file always lands the same way.
const REST = [[-9, -58, 0], [6, 34, -10], [-3, -8, -20], [11, 74, 4], [-14, -92, 2], [3, 14, -28], [-6, 52, -18]]
const sizeOf = (n: number) => (n < 1e6 ? `${Math.max(1, Math.round(n / 1e3))} KB` : `${(n / 1e6).toFixed(1)} MB`)

/** Files land in the tray as a loose stack of paper, and their colour rises as they upload. */
export function FileDrop({ files, onAdd, onRemove, onRetry, accept, multiple = true, label = "Drop files here, or choose them", hint, className }: FileDropProps) {
  const id = React.useId()
  const [over, setOver] = React.useState(false)
  const deep = React.useRef(0)
  const take = (list: FileList | null) => {
    const wanted = accept?.split(",").map((a) => a.trim().toLowerCase())
    const all = [...(list ?? [])].filter((f) => !wanted || wanted.some((a) => (a.startsWith(".") ? f.name.toLowerCase().endsWith(a) : a.endsWith("/*") ? f.type.startsWith(a.slice(0, -1)) : f.type === a)))
    if (all.length) onAdd(multiple ? all : all.slice(0, 1))
  }
  return (
    <div data-slot="file-drop" className={cn("w-full text-left", className)}>
      <div
        onDragEnter={(e) => { e.preventDefault(); deep.current++; setOver(true) }}
        onDragLeave={() => { if (--deep.current <= 0) { deep.current = 0; setOver(false) } }}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => { e.preventDefault(); deep.current = 0; setOver(false); take(e.dataTransfer.files) }}
        className="group relative h-72 [perspective:900px]"
      >
        {/* The back of the tray, the paper, then the front that hides its lower edge. */}
        <span aria-hidden="true" className="absolute inset-x-4 bottom-4 top-24 rounded-[1.5rem] bg-[oklch(0.72_0.01_100)] shadow-[inset_0_14px_24px_-10px_rgb(0_0_0/0.55)] dark:bg-[oklch(0.3_0.005_100)]" />
        <ul aria-hidden="true" className="absolute inset-x-0 bottom-10 top-0">
          {files.slice(-7).map((f) => {
            const i = files.indexOf(f)
            const [turn, x, y] = REST[i % REST.length]
            const done = f.progress === undefined
            return (
              <li key={f.id} style={{ "--turn": `${turn}deg`, transform: `translate(calc(-50% + ${x}px), ${y + (over ? -14 : 0)}px) rotate(${turn * (over ? 1.35 : 1)}deg)` } as React.CSSProperties} className="absolute left-1/2 top-9 transition-transform duration-700 ease-spring motion-reduce:transition-none">
                <span className={cn("relative block h-44 w-36 overflow-hidden rounded-lg bg-white shadow-[0_1px_2px_rgb(0_0_0/0.3),0_14px_22px_-10px_rgb(0_0_0/0.5)] animate-[file-land_720ms_var(--ease-spring)_both] motion-reduce:animate-none", f.error && "ring-2 ring-destructive")}>
                  <Sheet file={f} className="opacity-30 grayscale" />
                  <span style={{ clipPath: `inset(${f.error ? 100 : done ? 0 : 100 - f.progress! * 100}% 0 0 0)` }} className="absolute inset-0 transition-[clip-path] duration-500 ease-agent"><Sheet file={f} /></span>
                </span>
              </li>
            )
          })}
        </ul>
        <label
          htmlFor={id}
          style={{ transform: `rotateX(${over ? -24 : 0}deg)` }}
          className="absolute inset-x-0 bottom-0 grid h-32 origin-bottom cursor-pointer place-content-center gap-0.5 rounded-[1.75rem] border border-white/50 bg-[linear-gradient(oklch(0.97_0.004_100),oklch(0.9_0.006_100))] px-6 text-center text-neutral-900 shadow-[0_-10px_24px_-14px_rgb(0_0_0/0.5),0_18px_30px_-20px_rgb(0_0_0/0.6)] transition-transform duration-500 ease-spring has-focus-visible:ring-2 has-focus-visible:ring-ring motion-reduce:transition-none dark:border-white/10 dark:bg-[linear-gradient(oklch(0.38_0.005_100),oklch(0.31_0.005_100))] dark:text-white"
        >
          <span className="text-balance text-lg font-semibold tracking-[-0.02em]">{over ? "Let go" : label}</span>
          {hint ? <span className="text-[15px] opacity-75">{hint}</span> : null}
          <input id={id} type="file" accept={accept} multiple={multiple} onChange={(e) => { take(e.target.files); e.target.value = "" }} className="sr-only" />
        </label>
      </div>
      <ul aria-label="Files" className="mt-3">
        {files.map((f) => (
          <li key={f.id} className="flex min-h-12 items-center gap-3 border-b border-border last:border-0 ui-rise">
            <span className="min-w-0 flex-1 truncate font-medium">{f.name}</span>
            <span className={cn("shrink-0 text-[15px] tabular-nums", f.error ? "text-destructive" : "text-muted-foreground")}>{f.error ?? (f.progress === undefined ? sizeOf(f.size) : `${Math.round(f.progress * 100)}%`)}</span>
            {f.error && onRetry ? <button type="button" aria-label={`Try ${f.name} again`} onClick={() => onRetry(f.id)} className={small}><RotateCcw aria-hidden="true" /></button> : f.progress === undefined && !f.error ? <Check aria-label="Uploaded" className="size-5 shrink-0 ui-pop" /> : null}
            <button type="button" aria-label={`Remove ${f.name}`} onClick={() => onRemove(f.id)} className={small}><X aria-hidden="true" /></button>
          </li>
        ))}
      </ul>
      <style href="mottl-file-drop" precedence="default">{"@keyframes file-land{from{opacity:0;transform:translateY(-190px) rotate(calc(var(--turn)*-2.5)) scale(1.15)}30%{opacity:1}}"}</style>
    </div>
  )
}

const small = "-mx-1 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring [&_svg]:size-[18px]"

function Sheet({ file, className }: { file: DroppedFile; className?: string }) {
  const kind = file.name.split(".").pop()?.slice(0, 4) ?? ""
  return file.preview ? (
    <img src={file.preview} alt="" draggable={false} className={cn("absolute inset-0 size-full border-[6px] border-white object-cover", className)} />
  ) : (
    <span className={cn("absolute inset-0 flex flex-col bg-white p-3.5 text-[#d8431f]", className)}>
      <span className="text-3xl font-semibold uppercase leading-none tracking-[-0.05em]">{kind}</span>
      <span className="mt-3 flex-1 text-neutral-900/25 [background:repeating-linear-gradient(currentColor_0_2px,transparent_2px_9px)]" />
    </span>
  )
}
