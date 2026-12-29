"use client"

import * as React from "react"
import { ArrowUp, Check, ChevronDown, Minus } from "lucide-react"

import { cn } from "@/lib/utils"

export interface Column<Row> {
  id: string
  label: string
  /** What sorting looks at. Leave out for a column that can’t be sorted. */
  value?: (row: Row) => string | number
  cell: (row: Row) => React.ReactNode
  align?: "left" | "right"
  /** Hidden while the table is narrower than about 48rem. */
  extra?: boolean
}
export interface DataTableProps<Row> extends Omit<React.ComponentProps<"div">, "children"> {
  label: string
  rows: Row[]
  rowId: (row: Row) => string
  /** The name of a row, for screen readers. */
  rowLabel: (row: Row) => string
  columns: Column<Row>[]
  /** What opens under a row. */
  details?: (row: Row) => React.ReactNode
  /** Shown along the bottom while rows are selected. */
  actions?: (rows: Row[], clear: () => void) => React.ReactNode
  defaultSort?: { id: string; down: boolean }
}

/** Sort it and every row travels to its new place. Drag down the boxes to select many. */
export function DataTable<Row>({ label, rows, rowId, rowLabel, columns, details, actions, defaultSort, className, ...props }: DataTableProps<Row>) {
  const [sort, setSort] = React.useState(defaultSort ?? null)
  const [picked, setPicked] = React.useState<Set<string>>(new Set())
  const [open, setOpen] = React.useState<string | null>(null)
  const body = React.useRef<HTMLTableElement>(null)
  const places = React.useRef(new Map<string, number>())
  const brush = React.useRef<boolean | null>(null)

  const by = columns.find((c) => c.id === sort?.id)?.value
  const sorted = by ? [...rows].sort((a, b) => {
    const [x, y] = [by(a), by(b)]
    const way = typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y))
    return sort!.down ? -way : way
  }) : rows
  const order = sorted.map(rowId).join()

  // Each row starts where it was and slides to where it belongs.
  React.useLayoutEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const list = [...(body.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])]
    const now = new Map(list.map((el) => [el.dataset.row!, el.offsetTop]))
    list.forEach((el, i) => {
      const from = places.current.get(el.dataset.row!)
      const by = from === undefined ? 0 : from - now.get(el.dataset.row!)!
      if (by && !calm) el.animate([{ transform: `translateY(${by}px)` }, { transform: "none" }], { duration: 560, delay: i * 18, easing: "cubic-bezier(0.22, 1, 0.36, 1)", fill: "backwards" })
    })
    places.current = now
  }, [order])
  // Opening a row moves the ones below it, so remember the places again just before a sort.
  const remember = () => {
    places.current = new Map([...(body.current?.querySelectorAll<HTMLElement>("[data-row]") ?? [])].map((el) => [el.dataset.row!, el.offsetTop]))
  }

  React.useEffect(() => {
    const stop = () => (brush.current = null)
    addEventListener("pointerup", stop)
    addEventListener("pointercancel", stop)
    return () => {
      removeEventListener("pointerup", stop)
      removeEventListener("pointercancel", stop)
    }
  }, [])
  const pick = (id: string, on: boolean) => setPicked((was) => {
    const next = new Set(was)
    if (on) next.add(id)
    else next.delete(id)
    return next
  })
  const chosen = sorted.filter((r) => picked.has(rowId(r)))
  const clear = () => setPicked(new Set())
  const wide = columns.length + 1 + (details ? 1 : 0)
  const hide = (c: Column<Row>) => c.extra && "hidden @3xl:table-cell"

  return (
    <div data-slot="data-table" className={cn("@container min-w-0 overflow-hidden rounded-[1.5rem] bg-card text-card-foreground", className)} {...props}>
      <div className="overflow-x-auto">
        <table ref={body} aria-label={label} className="w-full border-collapse text-left text-[15px]">
          <thead>
            <tr className="border-b border-border">
              <th className="w-12 pl-2">
                <Box label="Select every row" checked={chosen.length === rows.length && rows.length > 0} some={chosen.length > 0} onChange={(on) => setPicked(new Set(on ? rows.map(rowId) : []))} />
              </th>
              {columns.map((c) => {
                const on = sort?.id === c.id
                return (
                  <th key={c.id} scope="col" aria-sort={on ? (sort.down ? "descending" : "ascending") : undefined} className={cn("px-3 font-medium text-muted-foreground", c.align === "right" && "text-right", hide(c))}>
                    {c.value ? (
                      <button
                        type="button"
                        onClick={() => {
                          remember()
                          setSort({ id: c.id, down: on ? !sort.down : c.align === "right" })
                        }}
                        className={cn("group -mx-2 inline-flex min-h-12 items-center gap-1.5 rounded-lg px-2 outline-none transition-colors hover:text-foreground focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring", c.align === "right" && "flex-row-reverse", on && "text-foreground")}
                      >
                        {c.label}
                        <ArrowUp aria-hidden="true" className={cn("size-3.5 transition-[rotate,opacity] duration-500 ease-spring motion-reduce:transition-none", on ? "" : "opacity-0 group-hover:opacity-50", (on ? sort.down : c.align === "right") && "rotate-180")} />
                      </button>
                    ) : c.label}
                  </th>
                )
              })}
              {details ? <th className="w-12"><span className="sr-only">Details</span></th> : null}
            </tr>
          </thead>
          {sorted.map((row) => {
            const id = rowId(row)
            const on = picked.has(id)
            const shown = open === id
            return (
              <tbody key={id} data-row={id} className="relative border-b border-border bg-card last:border-0">
                <tr data-on={on || undefined} className={cn("transition-colors duration-200 hover:bg-muted/60 data-on:bg-[color-mix(in_oklab,var(--chart-1)_10%,transparent)]")}>
                  <td
                    className="touch-pan-y pl-2"
                    // Keeps a drag down the boxes from selecting the words beside them.
                    onMouseDown={(e) => e.preventDefault()}
                    onPointerDown={(e) => {
                      if (e.pointerType === "mouse" && e.button === 0) brush.current = !on
                    }}
                    onPointerLeave={() => brush.current !== null && pick(id, brush.current)}
                    onPointerEnter={() => brush.current !== null && pick(id, brush.current)}
                  >
                    <Box label={`Select ${rowLabel(row)}`} checked={on} onChange={(v) => pick(id, v)} />
                  </td>
                  {columns.map((c) => <td key={c.id} className={cn("h-16 px-3", c.align === "right" && "text-right tabular-nums", hide(c))}>{c.cell(row)}</td>)}
                  {details ? (
                    <td className="pr-2">
                      <button type="button" aria-expanded={shown} aria-label={`Details of ${rowLabel(row)}`} onClick={() => setOpen(shown ? null : id)} className="grid size-11 place-items-center rounded-full text-muted-foreground outline-none transition-colors hover:bg-muted hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring">
                        <ChevronDown aria-hidden="true" className={cn("size-[18px] transition-[rotate] duration-500 ease-spring motion-reduce:transition-none", shown && "rotate-180")} />
                      </button>
                    </td>
                  ) : null}
                </tr>
                {details ? (
                  <tr>
                    <td colSpan={wide} className="p-0">
                      <div inert={!shown} className="grid transition-[grid-template-rows,opacity] duration-500 ease-agent motion-reduce:transition-none" style={{ gridTemplateRows: shown ? "1fr" : "0fr", opacity: shown ? 1 : 0 }}>
                        <div className="min-h-0 overflow-hidden"><div className="px-5 pb-6 pt-2 sm:pl-15">{details(row)}</div></div>
                      </div>
                    </td>
                  </tr>
                ) : null}
              </tbody>
            )
          })}
        </table>
      </div>
      {actions ? (
        <div inert={!chosen.length} className="grid transition-[grid-template-rows] duration-500 ease-spring motion-reduce:transition-none" style={{ gridTemplateRows: chosen.length ? "1fr" : "0fr" }}>
          <div className="min-h-0 overflow-hidden"><div className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-2 bg-foreground px-5 py-2.5 text-background">{actions(chosen, clear)}</div></div>
        </div>
      ) : null}
      <span role="status" className="sr-only">{chosen.length ? `${chosen.length} selected` : ""}</span>
    </div>
  )
}

function Box({ label, checked, some, onChange }: { label: string; checked: boolean; some?: boolean; onChange: (on: boolean) => void }) {
  return (
    <label className="group grid size-11 cursor-pointer place-items-center">
      <input type="checkbox" className="peer sr-only" aria-label={label} checked={checked} ref={(el) => { if (el) el.indeterminate = !!some && !checked }} onChange={(e) => onChange(e.target.checked)} />
      <span aria-hidden="true" className={cn("grid size-5 place-items-center rounded-md border-[1.5px] border-input text-white transition-[background-color,border-color,scale] duration-300 ease-spring group-active:scale-85 peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-card motion-reduce:transition-none", (checked || some) && "border-[#2b59ff] bg-[#2b59ff]")}>
        {checked ? <Check strokeWidth={3.5} className="ui-pop size-3.5" /> : some ? <Minus strokeWidth={3.5} className="ui-pop size-3.5" /> : null}
      </span>
    </label>
  )
}
