"use client"

import * as React from "react"

import { cn } from "@/lib/utils"

export interface SwitchProps extends Omit<React.ComponentProps<"input">, "type" | "onChange" | "size"> {
  /** "plain" stretches like rubber, "sky" turns day into night, "rocker" is a real switch with a lamp. */
  look?: "plain" | "sky" | "rocker"
  onCheckedChange?: (checked: boolean) => void
}

const stars = [[14, 9, 1], [24, 18, 1.5], [33, 8, 1.2], [19, 27, 0.9], [38, 24, 1], [9, 19, 0.8]]
const input = "peer absolute inset-0 z-[1] m-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-default"
const ring = "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background"
const move = "motion-reduce:transition-none"

/** A small set of switches with real weight. Works like a checkbox, so it fits in any form. */
export function Switch({ look = "plain", onCheckedChange, className, ...props }: SwitchProps) {
  const control = <input type="checkbox" role="switch" onChange={(e) => onCheckedChange?.(e.target.checked)} className={input} {...props} />
  const shell = "group/switch relative inline-block shrink-0 align-middle has-disabled:opacity-50"
  if (look === "sky")
    return (
      <span data-slot="switch" className={cn(shell, "h-11 w-[5.25rem]", className)}>
        {control}
        <span aria-hidden="true" className={cn("absolute inset-0 overflow-hidden rounded-full bg-[linear-gradient(#3f9be8,#a9dcf7)] shadow-[inset_0_2px_5px_rgb(0_0_0/0.35)]", ring)}>
          <span className={cn("absolute inset-0 bg-[linear-gradient(#070b1f,#27336f)] opacity-0 transition-opacity duration-700 group-has-checked/switch:opacity-100", move)} />
          <svg viewBox="0 0 84 44" className="absolute inset-0 size-full fill-white">
            {stars.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} style={{ transitionDelay: `${i * 50}ms` }} className={cn("[transform-box:fill-box] [transform-origin:center] scale-0 transition-[scale] duration-500 ease-bounce group-has-checked/switch:scale-100", move)} />)}
            <g className={cn("transition-[translate] duration-700 ease-spring group-has-checked/switch:translate-y-8", move)}>
              <path opacity=".55" d="M30 50a11 11 0 0 1 11-15 13 13 0 0 1 22-7 14 14 0 0 1 24 4v20Z" />
              <path d="M36 52a9 9 0 0 1 11-12 11 11 0 0 1 19-4 12 12 0 0 1 20 3v13Z" />
            </g>
          </svg>
          {/* The moon slides over the sun as it crosses. */}
          <span className={cn("absolute left-1 top-1 size-9 overflow-hidden rounded-full bg-[radial-gradient(circle_at_35%_30%,#fff2b0,#ffc93c_60%,#f3a413)] shadow-[0_2px_6px_rgb(0_0_0/0.4),0_0_0_7px_rgb(255_255_255/0.16),0_0_0_15px_rgb(255_255_255/0.1)] transition-[translate,rotate] duration-700 ease-spring group-active/switch:scale-95 group-has-checked/switch:translate-x-10 group-has-checked/switch:rotate-[20deg]", move)}>
            <span className={cn("absolute inset-0 translate-x-full rounded-full bg-[radial-gradient(circle_at_35%_30%,#fafbff,#cfd6e6_65%,#a9b3ca)] transition-[translate] duration-700 ease-agent group-has-checked/switch:translate-x-0", move)}>
              <span className="absolute left-[20%] top-[46%] size-2.5 rounded-full bg-[#aab4cb] shadow-[inset_1px_1px_2px_rgb(0_0_0/0.3)]" /><span className="absolute left-[56%] top-[20%] size-1.5 rounded-full bg-[#aab4cb] shadow-[inset_1px_1px_1px_rgb(0_0_0/0.3)]" /><span className="absolute left-[60%] top-[60%] size-2 rounded-full bg-[#aab4cb] shadow-[inset_1px_1px_2px_rgb(0_0_0/0.3)]" />
            </span>
          </span>
        </span>
      </span>
    )
  if (look === "rocker")
    return (
      <span data-slot="switch" className={cn(shell, "h-24 w-16 [perspective:260px]", className)}>
        {control}
        <span aria-hidden="true" className={cn("absolute inset-0 rounded-[1.1rem] bg-[linear-gradient(#26262a,#3a3a3f)] p-1.5 shadow-[inset_0_2px_5px_rgb(0_0_0/0.8),0_1px_0_rgb(255_255_255/0.4)]", ring)}>
          <span className={cn("relative block size-full rounded-[0.8rem] bg-[linear-gradient(#3b0f0a,#7c1d10_48%,#a32a17_52%,#c23a22)] shadow-[inset_0_-3px_3px_rgb(255_255_255/0.25),0_4px_8px_rgb(0_0_0/0.5)] transition-[transform,filter] duration-300 ease-bounce [transform:rotateX(24deg)] group-has-checked/switch:[transform:rotateX(-24deg)] group-has-checked/switch:[filter:brightness(1.55)_saturate(1.25)_drop-shadow(0_0_14px_rgb(255_80_40/0.75))]", move)}>
            <span className="absolute left-1/2 top-[18%] h-3.5 w-[3px] -translate-x-1/2 rounded-full bg-white/90" />
            <span className="absolute bottom-[16%] left-1/2 size-3.5 -translate-x-1/2 rounded-full border-[3px] border-white/80" />
          </span>
        </span>
      </span>
    )
  return (
    <span data-slot="switch" className={cn(shell, "h-9 w-[3.75rem] before:absolute before:-inset-1", className)}>
      {control}
      <span aria-hidden="true" className={cn("absolute inset-0 overflow-hidden rounded-full bg-current/25 transition-colors duration-300", ring)}>
        {/* The colour pours out of the handle. */}
        <span className={cn("absolute -left-9 top-1/2 size-32 -translate-y-1/2 scale-0 rounded-full bg-[oklch(0.62_0.17_150)] transition-[scale] duration-500 ease-agent group-has-checked/switch:scale-125", move)} />
        <span className={cn("absolute inset-y-1 left-1 right-7 rounded-full bg-white shadow-[0_2px_5px_rgb(0_0_0/0.35)] transition-[left,right] duration-500 ease-spring group-active/switch:right-4 group-has-checked/switch:left-7 group-has-checked/switch:right-1 group-has-checked/switch:group-active/switch:left-4", move)} />
      </span>
    </span>
  )
}
