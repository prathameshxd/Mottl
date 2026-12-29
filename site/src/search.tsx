import * as React from "react"
import { ArrowRight, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { packages, type Package } from "./packages"

/** Words people search with that a component's own text doesn't use. */
export const uses: Record<string, string> = {
  "jelly-button": "blob soft fun squishy", "shred-button": "remove trash danger", "flap-button": "airport split flap text", "dust-button": "particles save scatter", "ripple-button": "wave", "magnetic-button": "hover cursor",
  "flip-button": "toggle follow subscribe 3d", "roll-button": "text hover cta link", "split-button": "share menu expand", "like-button": "favourite favorite love save", "action-button": "submit send loading spinner async", "quantity-button": "cart shop stepper add number",
  "hold-button": "delete confirm danger publish", "plane-button": "send message email submit paper fly", "fingerprint-button": "hold confirm pay biometric touch id unlock secure", "receipt-button": "pay checkout order bill print", "glass-button": "emergency danger crack shatter smash", "pour-button": "download upload progress loading water liquid fill", "zip-button": "toggle open unlock drag slide bag",
  "heat-button": "thermal hover trail glow", "vinyl-button": "play pause music audio record song", "fuse-button": "undo delete timer countdown danger", "guard-button": "danger launch confirm delete safety cover", "needle-button": "compass hover field cursor", "peel-button": "copy sticker link coupon",
  "shutter-button": "toggle camera private public photo", "coin-button": "tip donate pay money", "scratch-button": "coupon code reveal offer discount card",
  "rolling-number": "counter price money total odometer", "button": "basic primary outline loading",
  "wallet": "payment credit stack", "tilt-card": "3d hover holographic payment credit", "bank-card": "payment credit debit", "card": "product photo shop", "expand-card": "modal detail photo gallery", "swipe-deck": "tinder photo choose", "spread": "carousel gallery photo image slider accordion",
  "product-card": "ecommerce shop store buy colour swatch cart add to bag", "profile-card": "user team member person avatar follow social account", "article-card": "blog post news story magazine read preview", "pricing-card": "plan subscription saas tier cost monthly yearly seats", "quote-card": "testimonial review customer social proof", "event-card": "ticket invite rsvp concert date calendar meetup", "place-card": "travel hotel property listing real estate booking stay rental", "order-card": "delivery tracking shipping map status package", "before-after": "compare comparison slider image photo edit", "stat-card": "metric kpi analytics dashboard number chart sales", "recipe-card": "food cooking ingredients checklist servings kitchen", "folder-card": "files project collection album documents portfolio",
  "projector": "carousel gallery slider slideshow photo rotate wheel", "magazine": "carousel page flip book catalogue lookbook editorial turn", "darkroom": "carousel gallery slider polaroid clothesline hanging physics swing", "helix": "carousel 3d spiral gallery photo cylinder rotate", "halftone": "carousel image transition dots canvas slider effect", "billboard": "carousel slider blinds slats flip transition hero banner",
  "pop-up": "greeting birthday paper 3d open reveal", "letter": "envelope invitation invite mail message reveal wedding", "record": "music album vinyl player audio cover", "instant-photo": "polaroid camera upload picture develop reveal", "fogged-glass": "scratch reveal blur frosted weather window wipe", "badge": "lanyard id pass event ticket conference profile physics", "daylight": "weather time sun sky slider theme clock",
  "line-chart": "graph stocks price area trend scrub measure", "live-line": "graph realtime streaming monitor sensor heart", "bar-chart": "graph column histogram stacked day week month", "forecast": "graph prediction projection goal target range", "donut": "pie chart graph share budget drill", "day-clock": "radial hours busy times heatmap chart",
  "activity-calendar": "heatmap github contributions streak habit year chart", "ranking": "bar chart race leaderboard top list", "bubbles": "bubble chart packed physics", "money-flow": "sankey chart diagram budget income", "number-tile": "stat kpi metric sparkline dashboard", "goal-rings": "progress activity ring circle radial fitness", "gauge": "meter speedometer dial score chart",
  "funnel": "conversion steps sales chart dropoff", "treemap": "storage blocks chart hierarchy", "data-table": "grid rows sort select filter list spreadsheet", "board": "kanban drag drop columns tasks trello", "schedule": "gantt timeline calendar project plan roadmap",
  "mini-player": "music audio podcast song now playing media expand seek", "wheel-picker": "time date alarm scroll drum select spinner roller", "press-menu": "long press hold context menu reactions emoji chat message", "level-slider": "brightness volume range control vertical smart home",
  "bottom-sheet": "modal drawer map snap points detents", "amount-pad": "money payment keypad number pin currency transfer", "photo-viewer": "gallery lightbox zoom pinch image fullscreen", "day-picker": "calendar date week month booking schedule",
  "tab-bar": "bottom navigation nav menu tabs", "notch-bar": "tab bar bottom navigation floating curved cutout", "split-bar": "tab bar bottom navigation segmented pills badge", "spotlight-bar": "tab bar bottom navigation dark light lamp glow", "turn-bar": "tab bar bottom navigation 3d cube flip colour", "create-bar": "tab bar bottom navigation plus add compose floating action button fab",
  "paid-dots": "payment success successful done confirmation checkout tick halftone", "paid-receipt": "payment success successful confirmation bill invoice order print checkout", "paid-coin": "payment success successful sent money transfer gold coin confirmation", "swipe-row": "list delete archive inbox swipe actions", "stretch-header": "parallax collapsing hero photo scroll large title", "pull-refresh": "pull to refresh loading spinner list feed",
  "sentence-hero": "header headline form booking natural language landing page section dropdown", "opening-hero": "header headline scroll zoom video image reveal landing page section", "site-header": "navbar nav navigation sticky menu top bar landing page section", "logo-story": "logo cloud customers clients brands trusted social proof landing page section",
  "feature-board": "bento grid features landing page section", "steps-path": "how it works process timeline scroll line landing page section", "crossed-out": "before after compare comparison problem solution versus strike landing page section", "pricing-scale": "plans price table subscription seats toggle monthly yearly landing page section", "voices": "testimonials reviews quotes customers landing page section",
  "ask-list": "faq questions accordion help support landing page section", "ticket-waitlist": "newsletter signup sign up email form event coming soon landing page section", "gather-call": "cta call to action closing banner landing page section", "tall-footer": "bottom links wordmark landing page section",
  "card-details": "payment checkout credit debit form cvc", "date-range": "calendar booking hotel nights picker from to", "color-picker": "colour color hex hue palette eyedropper", "mood-slider": "feedback emoji face rating survey nps", "price-range": "filter min max two handles histogram slider", "file-drop": "upload attach drag dropzone image document",
  "step-form": "onboarding wizard survey multi step questionnaire signup", "code-field": "otp pin one time verification 2fa sms", "password-field": "sign up login strength show hide secure", "text-field": "input form email name label error validation", "select": "dropdown combobox listbox options choose", "tag-picker": "multi select chips tokens combobox autocomplete", "star-rating": "review feedback score half stars",
  "time-slots": "booking appointment schedule calendar hours", "choice-cards": "radio group plan pricing delivery options", "slider": "range volume track scale", "switch": "toggle on off dark mode theme settings", "text-area": "textarea comment message bio multiline character count limit", "signature": "sign draw contract pen ink canvas", "checkbox": "tick todo list task agree terms",
  "command-search": "palette cmd k spotlight launcher shortcuts keyboard", "dropdown": "select submenu nested options actions popover context", "site-menu": "navbar header mega menu navigation website top bar", "ring-menu": "radial pie circular right click context menu", "folder-tabs": "tabs tabbed panels paper files sections", "peek-menu": "fullscreen overlay hamburger navigation portfolio page transition", "hang-tag": "tooltip hint label hover popover",
  "dock": "macos magnify launcher apps taskbar toolbar", "sidebar": "navigation drawer collapse rail admin dashboard app layout", "dialog": "modal popup alert confirm delete window", "toast": "notification snackbar alert message undo sonner", "tour": "onboarding walkthrough coach marks spotlight guide steps", "contents-rail": "table of contents toc scrollspy anchor docs article progress", "cookie-notice": "cookie banner consent gdpr privacy",
  "voice-pill": "speech microphone audio talk", "agent-island": "status progress notification", "plus-menu": "attach add actions", "effort-switch": "segmented model toggle slider", "update-stack": "notifications toast alerts", "morph": "expand animate", "dot-field": "background voice loading", "approval": "confirm delete allow deny permission",
  "crew": "avatars team agents multi", "slide-to-approve": "confirm payment swipe pay delete", "question": "choice form options ask", "image-reveal": "loading photo generate", "voice-button": "speech microphone audio talk", "prompt-box": "chat input message composer textarea", "tool-call": "log steps progress", "status-mark": "loading spinner icon success error",
  "rewind": "history timeline undo", "context-meter": "tokens usage memory limit", "plan": "steps todo progress checklist", "streaming-reply": "chat message markdown text", "dot-text": "display led sign", "thinking": "reasoning loading", "agent-sheet": "modal drawer dialog panel",
}

interface Hit {
  to: string
  name: string
  text: string
  pack: Package
  whole?: boolean
}

/** A package first when its name fits, then its components, best match on top. */
function look(find: string): Hit[] {
  const whole = (pack: Package): Hit => ({ to: pack.id, name: pack.name, text: `${pack.items.length} components`, pack, whole: true })
  const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return packages.map(whole)
  const hits = packages.flatMap((pack) =>
    pack.items.map((item) => {
      const name = item.name.toLowerCase()
      const rest = `${name} ${item.text} ${pack.name} ${uses[item.id] ?? ""}`.toLowerCase()
      const score = !words.every((w) => rest.includes(w)) ? 0 : name.startsWith(words[0]) ? 4 : words.every((w) => name.includes(w)) ? 3 : words.every((w) => (uses[item.id] ?? "").includes(w)) ? 2 : 1
      return { score, hit: { to: `${pack.id}-${item.id}`, name: item.name, text: item.text, pack } }
    }),
  )
  return [
    ...packages.filter((p) => words.every((w) => p.name.toLowerCase().includes(w))).map(whole),
    ...hits.filter((h) => h.score).sort((a, b) => b.score - a.score).map((h) => h.hit),
  ]
}

/** Opens over any page. Picking a result goes to that component inside its package. */
export function SearchBox({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const dialog = React.useRef<HTMLDialogElement>(null)
  const field = React.useRef<HTMLInputElement>(null)
  const [find, setFind] = React.useState("")
  const [at, setAt] = React.useState(0)
  const hits = look(find)
  const id = React.useId()

  React.useEffect(() => {
    const el = dialog.current!
    if (!open) return el.close()
    if (!el.open) el.showModal()
    field.current?.focus()
    field.current?.select()
    const { overflow } = document.documentElement.style
    document.documentElement.style.overflow = "hidden"
    return () => void (document.documentElement.style.overflow = overflow)
  }, [open])
  React.useEffect(() => {
    dialog.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest" })
  }, [at, find])

  function go(hit?: Hit) {
    if (!hit) return
    onOpenChange(false)
    // The same address twice still has to bring you there.
    if (location.hash === `#${hit.to}`) dispatchEvent(new HashChangeEvent("hashchange"))
    else location.hash = hit.to
  }

  return (
    <dialog
      ref={dialog}
      aria-label="Search Mottl"
      onClose={() => open && onOpenChange(false)}
      onPointerDown={(e) => e.target === e.currentTarget && onOpenChange(false)}
      className="fixed inset-x-0 top-0 m-0 mx-auto h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-popover text-popover-foreground outline-none backdrop:bg-black/60 open:flex sm:top-[12vh] sm:bottom-auto sm:h-fit sm:max-h-[min(38rem,76vh)] sm:max-w-[40rem] sm:rounded-[1.75rem] sm:border sm:border-border sm:shadow-[0_40px_90px_-30px_rgb(0_0_0/0.7)] sm:open:[animation:ui-rise_240ms_var(--ease-agent)] motion-reduce:open:[animation:none]"
    >
      <div className="flex shrink-0 items-center gap-3 border-b border-border px-5">
        <Search aria-hidden="true" className="size-5 shrink-0 text-muted-foreground" />
        <input
          ref={field}
          role="combobox"
          aria-expanded="true"
          aria-controls={`${id}-list`}
          aria-activedescendant={hits.length ? `${id}-${at}` : undefined}
          aria-label="Search the components"
          value={find}
          autoComplete="off"
          spellCheck={false}
          placeholder="Try “delete”, “refresh” or “photo”"
          onChange={(e) => { setFind(e.target.value); setAt(0) }}
          onKeyDown={(e) => {
            if (e.nativeEvent.isComposing) return
            const by = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0
            if (by && hits.length) setAt((at + by + hits.length) % hits.length)
            else if (e.key === "Enter") go(hits[at])
            else return
            e.preventDefault()
          }}
          className="h-16 min-w-0 flex-1 bg-transparent text-lg outline-none placeholder:text-muted-foreground"
        />
        <button type="button" aria-label="Close search" onClick={() => onOpenChange(false)} className="-mr-2 grid size-11 shrink-0 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"><X aria-hidden="true" className="size-5" /></button>
      </div>
      <ul id={`${id}-list`} role="listbox" aria-label="Results" className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-2">
        {hits.map((hit, i) => (
          <li
            key={hit.to}
            id={`${id}-${i}`}
            role="option"
            aria-selected={i === at}
            onPointerMove={() => at !== i && setAt(i)}
            onClick={() => go(hit)}
            className="flex min-h-16 cursor-pointer items-center gap-4 rounded-[1.1rem] px-4 py-2.5 aria-selected:bg-muted"
          >
            <span className="min-w-0 flex-1">
              <span className={cn("block font-semibold", hit.whole && "text-xl tracking-[-0.03em]")}>{hit.name}</span>
              <span className="block truncate text-[15px] text-muted-foreground">{hit.text}</span>
            </span>
            {hit.whole ? null : <span className="shrink-0 text-[15px] text-muted-foreground">{hit.pack.short}</span>}
            <ArrowRight aria-hidden="true" className={cn("size-4 shrink-0", i !== at && "opacity-0")} />
          </li>
        ))}
      </ul>
      {hits.length ? null : <p className="px-6 pb-10 pt-6 text-center text-lg text-muted-foreground">Nothing matches “{find.trim()}”. Try what it does, like “hold” or “number”.</p>}
      <span role="status" className="sr-only">{hits.length} results</span>
    </dialog>
  )
}
