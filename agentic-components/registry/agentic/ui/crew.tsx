import * as React from "react"

import { cn } from "@/lib/utils"
import type { AgentStatus } from "@/registry/agentic/ui/status-mark"

/** The same name always gives the same face. */
function face(name: string) {
  let hash = 2166136261
  for (const letter of name) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619)
  // Mix once more, so that similar names don't look alike.
  hash = Math.imul(hash ^ (hash >>> 15), 2246822507)
  hash ^= hash >>> 13
  return Array.from({ length: 49 }, (_, i) => {
    const x = i % 7
    const y = Math.floor(i / 7)
    const corner = Math.hypot(x - 3, y - 3) > 3.7
    const half = Math.min(x, 6 - x)
    const bit = (hash >>> ((y * 4 + half) % 32)) & 1
    const eye = y === 3 && half === 1
    return { x, y, corner, eye, on: !eye && (bit === 1 || (half === 3 && y > 1 && y < 6)) }
  }).filter((d) => !d.corner)
}

export interface AgentAvatarProps extends Omit<React.ComponentProps<"span">, "children"> {
  name: string
  /** The dots flicker while the agent works. */
  working?: boolean
}

/** A face made of dots, drawn from the agent's name. */
export function AgentAvatar({ name, working = false, className, ...props }: AgentAvatarProps) {
  const dots = React.useMemo(() => face(name), [name])
  return (
    <span data-slot="agent-avatar" className={cn("inline-block size-10 shrink-0", className)} {...props}>
      <svg viewBox="0 0 28 28" fill="currentColor" aria-hidden="true" className="size-full">
        {dots.map(({ x, y, on, eye }) => (
          <circle
            key={`${x}${y}`}
            cx={x * 4 + 2}
            cy={y * 4 + 2}
            r={on ? 1.75 : eye ? 0.9 : 0.8}
            opacity={on ? 1 : eye ? 0 : 0.2}
            style={{ animationDelay: `${((x * 3 + y * 5) % 11) * -160}ms` }}
            className={cn(
              "origin-center [transform-box:fill-box]",
              on && working && "animate-[agent-beat_1.4s_ease-in-out_infinite] motion-reduce:animate-none",
            )}
          />
        ))}
      </svg>
    </span>
  )
}

export interface CrewMember {
  id: string
  name: string
  /** What it's doing now, or what it needs. */
  task: string
  status: AgentStatus
}

export interface CrewProps extends React.ComponentProps<"ul"> {
  members: CrewMember[]
  /** Makes each member a button, for example to open its work in AgentSheet. */
  onOpen?: (id: string) => void
}

const words: Record<AgentStatus, string> = {
  queued: "Up next",
  running: "Working",
  waiting: "Needs you",
  done: "Done",
  failed: "Failed",
}

/** Several agents at once. The one that needs you is the only one in colour. */
export function Crew({ members, onOpen, className, ...props }: CrewProps) {
  return (
    <div className="@container w-full">
      <ul
        data-slot="crew"
        className={cn("grid grid-cols-2 gap-2 @2xl:grid-cols-4 @2xl:gap-3", className)}
        {...props}
      >
        {members.map((m) => {
          const Tag = onOpen ? "button" : "div"
          return (
            <li key={m.id} className="grid min-w-0">
              <Tag
                {...(onOpen ? { type: "button" as const, onClick: () => onOpen(m.id) } : null)}
                className={cn(
                  "flex min-h-44 min-w-0 flex-col rounded-2xl p-4 text-left text-sm outline-none transition-[background-color,color,box-shadow,scale] duration-500 ease-agent",
                  onOpen && "focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background active:scale-[0.98] motion-reduce:active:scale-100",
                  m.status === "waiting"
                    ? "bg-signal-solid text-signal-foreground shadow-[0_24px_48px_-24px_var(--signal-solid)]"
                    : m.status === "failed"
                      ? "bg-destructive-solid text-destructive-foreground"
                      : "bg-card text-card-foreground shadow-[0_1px_2px_rgb(0_0_0/0.05)] dark:bg-muted",
                )}
              >
                <span className="flex items-start justify-between gap-2">
                  <AgentAvatar name={m.name} working={m.status === "running"} className={cn("size-12", m.status === "queued" && "opacity-35")} />
                  <span className="text-[13px]">{words[m.status]}</span>
                </span>
                <span className="mt-auto pt-5 font-semibold">{m.name}</span>
                <span className={cn("line-clamp-2 text-pretty", m.status !== "waiting" && m.status !== "failed" && "text-muted-foreground")}>{m.task}</span>
              </Tag>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
