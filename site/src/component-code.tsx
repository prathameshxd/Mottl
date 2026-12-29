import { AgentSheet } from "./code-sheet"
import type { Item, Package } from "./packages"
import { needs } from "./prompt"
import { CopyButton } from "./site"

/** The code of one component, in a sheet over the page. */
export function ComponentCode({ pack, item, open, onOpenChange }: { pack: Package; item: Item | null; open: boolean; onOpenChange: (open: boolean) => void }) {
  const also = item ? needs(pack, item.src) : []
  return (
    <AgentSheet
      open={open}
      onOpenChange={onOpenChange}
      title={item?.name ?? "Code"}
      description={item ? `components/ui/${item.id}.tsx` : undefined}
      className="sm:w-[44rem]"
      footer={item ? <CopyButton key={item.id} solid text={item.src} counts={{ what: "Copy code", component: item.name }} className="flex-1">Copy code</CopyButton> : null}
    >
      {also.length ? (
        <div className="mb-4">
          <p className="text-muted-foreground">It also needs {also.length === 1 ? "this file" : "these files"}:</p>
          <ul className="mt-1 divide-y divide-border">
            {also.map((a) => (
              <li key={a.path} className="flex items-center justify-between gap-4 py-2">
                <span className="min-w-0"><span className="block font-medium">{a.name}</span><span className="block text-muted-foreground [overflow-wrap:anywhere]">{a.path}</span></span>
                <CopyButton text={a.code} className="shrink-0">Copy</CopyButton>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <pre tabIndex={0} className="overflow-x-auto rounded-xl bg-muted p-4 font-mono text-xs leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"><code>{item?.src}</code></pre>
    </AgentSheet>
  )
}
