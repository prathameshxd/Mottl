"use client"

import * as React from "react"
import { ArrowUp, FileText, Plus, X } from "lucide-react"

import { cn } from "@/lib/utils"

export interface PromptFile {
  id: string
  name: string
}

export interface PromptBoxProps extends Omit<React.ComponentProps<"form">, "onSubmit" | "defaultValue"> {
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  onSubmit?: (value: string) => void
  /** While true, the send button becomes Stop and Escape also stops. */
  running?: boolean
  onStop?: () => void
  placeholder?: string
  disabled?: boolean
  files?: PromptFile[]
  /** Turns on the attach button, paste and drop. */
  onAddFiles?: (files: File[]) => void
  onRemoveFile?: (id: string) => void
  /** Sits beside send. A good home for VoiceButton. */
  actions?: React.ReactNode
}

export function PromptBox({
  value: controlled,
  defaultValue = "",
  onValueChange,
  onSubmit,
  running = false,
  onStop,
  placeholder = "Ask for anything",
  disabled = false,
  files = [],
  onAddFiles,
  onRemoveFile,
  actions,
  className,
  ...props
}: PromptBoxProps) {
  const [inner, setInner] = React.useState(defaultValue)
  const [dropping, setDropping] = React.useState(false)
  const picker = React.useRef<HTMLInputElement>(null)
  const field = React.useRef<HTMLTextAreaElement>(null)
  const value = controlled ?? inner
  const canSend = !disabled && !running && (value.trim() !== "" || files.length > 0)

  function change(next: string) {
    if (controlled === undefined) setInner(next)
    onValueChange?.(next)
  }
  function submit() {
    if (!canSend) return
    onSubmit?.(value.trim())
    change("")
  }
  function add(list: FileList | null) {
    if (list?.length && !disabled) onAddFiles?.(Array.from(list))
  }

  const text = "min-w-0 whitespace-pre-wrap px-4 pb-1 pt-3.5 text-base leading-6 [grid-area:1/1] [overflow-wrap:anywhere] sm:text-[15px]"
  const round = "grid size-9 shrink-0 place-items-center rounded-full outline-none transition-[background-color,color,scale,opacity] duration-200 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-card pointer-coarse:size-11"

  return (
    <form
      data-slot="prompt-box"
      onSubmit={(e) => {
        e.preventDefault()
        submit()
      }}
      onDragOver={(e) => {
        if (!onAddFiles || !e.dataTransfer.types.includes("Files")) return
        e.preventDefault()
        setDropping(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setDropping(false)
      }}
      onDrop={(e) => {
        if (!onAddFiles) return
        e.preventDefault()
        setDropping(false)
        add(e.dataTransfer.files)
      }}
      className={cn(
        "relative rounded-[1.375rem] border border-input bg-card shadow-[0_1px_2px_rgb(0_0_0/0.04),0_20px_40px_-24px_rgb(0_0_0/0.22)] transition-[border-color] duration-200 focus-within:border-foreground/45",
        dropping && "border-signal bg-signal-soft",
        disabled && "opacity-60",
        className,
      )}
      {...props}
    >
      {files.length ? (
        <ul aria-label="Attached files" className="flex flex-wrap gap-1.5 px-3 pt-3">
          {files.map((f) => (
            <li key={f.id} className="agent-rise flex h-8 max-w-full items-center gap-1.5 rounded-lg bg-muted pl-2.5 text-[13px] pointer-coarse:h-11">
              <FileText aria-hidden="true" className="size-3.5 shrink-0 text-muted-foreground" />
              <span className="max-w-44 truncate">{f.name}</span>
              <button
                type="button"
                aria-label={`Remove ${f.name}`}
                onClick={() => {
                  onRemoveFile?.(f.id)
                  field.current?.focus()
                }}
                className="grid h-full w-8 place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:w-11"
              >
                <X aria-hidden="true" className="size-3.5" />
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {/* A hidden copy of the text sets the height, so the field grows without measuring. */}
      <div className="grid max-h-52 overflow-y-auto overscroll-contain">
        <div aria-hidden="true" className={cn(text, "invisible")}>{value + "\u200b"}</div>
        <textarea
          ref={field}
          rows={1}
          value={value}
          disabled={disabled}
          placeholder={placeholder}
          aria-label={props["aria-label"] ?? "Message"}
          onChange={(e) => change(e.target.value)}
          onPaste={(e) => {
            if (!onAddFiles || !e.clipboardData.files.length) return
            e.preventDefault()
            add(e.clipboardData.files)
          }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            if (e.key === "Escape" && running) {
              e.preventDefault()
              onStop?.()
            }
            // On touch keyboards Enter makes a new line, as people expect there.
            if (e.key === "Enter" && !e.shiftKey && !window.matchMedia("(pointer: coarse)").matches) {
              e.preventDefault()
              submit()
            }
          }}
          className={cn(text, "resize-none overflow-hidden bg-transparent outline-none placeholder:text-muted-foreground")}
        />
      </div>

      <div className="flex items-center gap-1 p-2">
        {onAddFiles ? (
          <>
            <button
              type="button"
              aria-label="Attach files"
              disabled={disabled}
              onClick={() => picker.current?.click()}
              className={cn(round, "text-muted-foreground hover:bg-muted hover:text-foreground")}
            >
              <Plus aria-hidden="true" className="size-[18px]" />
            </button>
            <input
              ref={picker}
              type="file"
              multiple
              hidden
              onChange={(e) => {
                add(e.target.files)
                e.target.value = ""
              }}
            />
          </>
        ) : null}
        <span
          aria-hidden="true"
          className={cn("mx-2 h-[15px] min-w-0 flex-1 text-foreground", running && "agent-dots agent-dots-moving")}
        />
        <div className="flex items-center gap-1">
          {actions}
          {/* One button for both jobs, so focus stays put when a run starts. */}
          <button
            type={running ? "button" : "submit"}
            aria-label={running ? "Stop" : "Send"}
            aria-disabled={!running && !canSend}
            onClick={(e) => {
              if (!running) return
              e.preventDefault()
              onStop?.()
            }}
            className={cn(
              round,
              "active:scale-95 motion-reduce:active:scale-100",
              running || canSend
                ? "bg-primary text-primary-foreground hover:bg-primary/90"
                : "cursor-default bg-muted text-muted-foreground",
            )}
          >
            <ArrowUp
              aria-hidden="true"
              className={cn("size-[18px] [grid-area:1/1] transition-[opacity,scale] duration-200 ease-agent", running && "scale-50 opacity-0")}
            />
            <span
              aria-hidden="true"
              className={cn("size-3 rounded-[3px] bg-current [grid-area:1/1] transition-[opacity,scale] duration-200 ease-agent", !running && "scale-50 opacity-0")}
            />
          </button>
        </div>
      </div>
    </form>
  )
}
