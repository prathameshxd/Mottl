"use client"

import * as React from "react"
import { Check, Copy, RotateCcw } from "lucide-react"

import { cn } from "@/lib/utils"
import { StatusMark } from "@/registry/agentic/ui/status-mark"

export interface StreamingReplyProps extends Omit<React.ComponentProps<"div">, "children"> {
  /** The reply so far. Handles paragraphs, "- " lists, **bold** and `code`. */
  text: string
  streaming?: boolean
  onRetry?: () => void
}

export function StreamingReply({ text, streaming = false, onRetry, className, ...props }: StreamingReplyProps) {
  const blocks = React.useMemo(() => text.split(/\n{2,}/).filter((b) => b.trim()), [text])
  return (
    <div data-slot="streaming-reply" className={cn("text-[15px] leading-relaxed text-foreground", className)} {...props}>
      {/* aria-busy holds the announcement until the reply is complete. */}
      <div aria-live="polite" aria-busy={streaming} className="max-w-[68ch] space-y-3">
        {blocks.map((block, i) => (
          <Block key={i} text={block} caret={streaming && i === blocks.length - 1} />
        ))}
        {streaming && blocks.length === 0 ? <p><Caret /></p> : null}
      </div>
      {!streaming && text ? (
        <div className="agent-rise -ml-2 mt-1.5 flex">
          <CopyAction text={text} />
          {onRetry ? (
            <Action label="Try again" onClick={onRetry}>
              <RotateCcw />
            </Action>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

/** Finished blocks don't render again while later ones stream. */
const Block = React.memo(function Block({ text, caret }: { text: string; caret: boolean }) {
  const lines = text.split("\n")
  if (lines.every((l) => /^[-*]( |$)/.test(l))) {
    return (
      <ul className="list-disc space-y-1 pl-5 marker:text-muted-foreground">
        {lines.map((l, i) => (
          <li key={i}>
            <Inline text={l.slice(2)} />
            {caret && i === lines.length - 1 ? <Caret /> : null}
          </li>
        ))}
      </ul>
    )
  }
  return (
    <p className="text-pretty">
      <Inline text={text} />
      {caret ? <Caret /> : null}
    </p>
  )
})

function Inline({ text }: { text: string }) {
  // An unclosed ** or ` is treated as open, so markers never flash mid-stream.
  const parts = text.match(/\*\*[^*]*(?:\*\*|\*?$)|`[^`]*(?:`|$)|[^*`]+|[*`]/g) ?? []
  return parts.map((part, i) => {
    if (part.startsWith("**")) {
      return <strong key={i} className="font-semibold"><Words text={part.replace(/^\*\*|\*+$/g, "")} /></strong>
    }
    if (part.startsWith("`") && part.length > 1) {
      return (
        <code key={i} className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.875em]">
          <Words text={part.replace(/`/g, "")} />
        </code>
      )
    }
    return <Words key={i} text={part} />
  })
}

function Words({ text }: { text: string }) {
  return (text.match(/\s+|\S+/g) ?? []).map((word, i) =>
    /\s/.test(word[0]) ? word : <span key={i} className="agent-word">{word}</span>,
  )
}

function Caret() {
  return <StatusMark status="running" label="" className="ml-1.5 size-4 align-[-0.15em]" />
}

function CopyAction({ text }: { text: string }) {
  const [copied, setCopied] = React.useState(false)
  React.useEffect(() => {
    if (!copied) return
    const t = setTimeout(() => setCopied(false), 1600)
    return () => clearTimeout(t)
  }, [copied])
  return (
    <Action
      label={copied ? "Copied" : "Copy reply"}
      onClick={() => navigator.clipboard?.writeText(text).then(() => setCopied(true), () => {})}
    >
      {copied ? <Check /> : <Copy />}
    </Action>
  )
}

function Action({ label, ...props }: React.ComponentProps<"button"> & { label: string }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-8 place-items-center rounded-md text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:size-11 [&_svg]:size-4"
      {...props}
    />
  )
}
