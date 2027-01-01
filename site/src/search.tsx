import * as React from "react"
import { ArrowRight, Search, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { go, to } from "./go"
import { countOf, packages, type Package } from "./packages"

/** Words people search with that a component's own text doesn't use. */
export const uses: Record<string, string> = {
  "flame-button": "refer referral invite friend match fire share reward gsap", "snap-button": "split bill share pay people chocolate break divide expense gsap", "stud-button": "follow subscribe toggle press stud snap fastener popper drag gsap", "bow-button": "gift present ribbon unwrap voucher surprise gsap", "ring-pull-button": "claim reward code coupon voucher tin can copy gsap",
  "freeze-button": "freeze unfreeze lock card bank ice frost melt pause block scratch gsap", "bell-button": "notify notification alert subscribe bell ring desk brass mute gsap", "tea-button": "break pause snooze away tea water fluid liquid dunk gsap", "wishbone-button": "lucky discount prize wish break bone chance coupon pull gsap", "sand-button": "remind later timer countdown hourglass snooze sand delay gsap",
  "jelly-button": "blob soft fun squishy", "shred-button": "remove trash danger", "flap-button": "airport split flap text", "dust-button": "particles save scatter", "ripple-button": "wave", "magnetic-button": "hover cursor",
  "flip-button": "toggle follow subscribe 3d", "roll-button": "text hover cta link", "split-button": "share menu expand", "like-button": "favourite favorite love save", "action-button": "submit send loading spinner async", "quantity-button": "cart shop stepper add number",
  "hold-button": "delete confirm danger publish", "plane-button": "send message email submit paper fly", "fingerprint-button": "hold confirm pay biometric touch id unlock secure", "receipt-button": "pay checkout order bill print", "glass-button": "emergency danger crack shatter smash", "pour-button": "download upload progress loading water liquid fill", "zip-button": "toggle open unlock drag slide bag",
  "heat-button": "thermal hover trail glow", "vinyl-button": "play pause music audio record song", "fuse-button": "undo delete timer countdown danger", "guard-button": "danger launch confirm delete safety cover", "peel-button": "copy sticker link coupon",
  "shutter-button": "toggle camera private public photo", "coin-button": "tip donate pay money", "scratch-button": "coupon code reveal offer discount card",
  "rolling-number": "counter price money total odometer", "button": "basic primary outline loading",
  "wallet": "payment credit stack", "card": "product photo shop", "expand-card": "modal detail photo gallery", "spread": "carousel gallery photo image slider accordion",
  "profile-card": "user team member person avatar follow social account", "pricing-card": "plan subscription saas tier cost monthly yearly seats", "event-card": "ticket invite rsvp concert date calendar meetup", "before-after": "compare comparison slider image photo edit", "folder-card": "files project collection album documents portfolio",
  "magazine": "carousel page flip book catalogue lookbook editorial turn", "darkroom": "carousel gallery slider polaroid clothesline hanging physics swing", "helix": "carousel 3d spiral gallery photo cylinder rotate", "halftone": "carousel image transition dots canvas slider effect", "billboard": "carousel slider blinds slats flip transition hero banner",
  "foil-pack": "invite invites left referral trading card booster pack tear open holographic rainbow code canvas", "storm-card": "weather forecast rain cloud lightning thunder hour temperature canvas", "burning-offer": "deal sale discount countdown timer limited time expire fire flame burn paper ash coupon price canvas", "loose-thread": "reveal offer coupon knit knitted wool yarn unravel pull surprise scratch gift canvas", "folding-parcel": "order checkout slide to confirm buy place order box package delivery shipping cardboard 3d label", "geode": "reward reveal achievement unlock streak recap rock crystal tap break crack surprise loot canvas", "scissor-strip": "subscription subscriptions cancel unsubscribe budget monthly bills cut scissors paper receipt total canvas", "disc-player": "cd music audio song player vinyl record spin scrub playlist canvas",
  "coaster": "carousel roller coaster loop ride track train gallery slider", "slinky": "carousel spring coil toy flip stack gallery slider", "juggle": "carousel throw toss flying cards gallery slider", "pop-up": "greeting birthday paper 3d open reveal", "letter": "envelope invitation invite mail message reveal wedding", "badge": "lanyard id pass event ticket conference profile physics",
  "line-chart": "graph stocks price area trend scrub measure", "live-line": "graph realtime streaming monitor sensor heart", "bar-chart": "graph column histogram stacked day week month", "forecast": "graph prediction projection goal target range", "donut": "pie chart graph share budget drill", "day-clock": "radial hours busy times heatmap chart",
  "activity-calendar": "heatmap github contributions streak habit year chart", "ranking": "bar chart race leaderboard top list", "bubbles": "bubble chart packed physics", "money-flow": "sankey chart diagram budget income", "number-tile": "stat kpi metric sparkline dashboard", "goal-rings": "progress activity ring circle radial fitness", "gauge": "meter speedometer dial score chart",
  "funnel": "conversion steps sales chart dropoff", "treemap": "storage blocks chart hierarchy", "data-table": "grid rows sort select filter list spreadsheet", "board": "kanban drag drop columns tasks trello", "schedule": "gantt timeline calendar project plan roadmap",
  "press-menu": "long press hold context menu reactions emoji chat message",
  "amount-pad": "money payment keypad number pin currency transfer",
  "notch-bar": "tab bar bottom navigation floating curved cutout", "split-bar": "tab bar bottom navigation segmented pills badge", "spotlight-bar": "tab bar bottom navigation dark light lamp glow", "turn-bar": "tab bar bottom navigation 3d cube flip colour", "create-bar": "tab bar bottom navigation plus add compose floating action button fab",
  "paid-dots": "payment success successful done confirmation checkout tick halftone", "paid-receipt": "payment success successful confirmation bill invoice order print checkout",
  "tab-bar": "bottom navigation nav menu tabs", "pull-refresh": "pull to refresh loading spinner list feed",
  "pull-drop": "pull to refresh reload loading liquid gooey blob water", "pull-eyes": "pull to refresh reload loading character face peek funny inbox", "pull-wave": "pull to refresh reload loading jelly elastic liquid colour layers", "pull-blind": "pull to refresh reload loading window sun sky weather slats", "pull-clock": "pull to refresh reload loading time last updated rewind",
  "ink-switch": "dark mode theme toggle light night ink drop water fluid liquid canvas",
  "card-details": "payment checkout credit debit form cvc", "date-range": "calendar booking hotel nights picker from to", "price-range": "filter min max two handles histogram slider", "file-drop": "upload attach drag dropzone image document",
  "step-form": "onboarding wizard survey multi step questionnaire signup", "code-field": "otp pin one time verification 2fa sms", "password-field": "sign up login strength show hide secure", "text-field": "input form email name label error validation", "select": "dropdown combobox listbox options choose", "tag-picker": "multi select chips tokens combobox autocomplete", "star-rating": "review feedback score half stars",
  "time-slots": "booking appointment schedule calendar hours", "choice-cards": "radio group plan pricing delivery options", "slider": "range volume track scale", "switch": "toggle on off dark mode theme settings", "text-area": "textarea comment message bio multiline character count limit", "signature": "sign draw contract pen ink canvas", "checkbox": "tick todo list task agree terms",
  "command-search": "palette cmd k spotlight launcher shortcuts keyboard", "dropdown": "select submenu nested options actions popover context", "site-menu": "navbar header mega menu navigation website top bar", "ring-menu": "radial pie circular right click context menu", "folder-tabs": "tabs tabbed panels paper files sections", "hang-tag": "tooltip hint label hover popover",
  "dock": "macos magnify launcher apps taskbar toolbar", "dialog": "modal popup alert confirm delete window", "toast": "notification snackbar alert message undo sonner", "cookie-notice": "cookie banner consent gdpr privacy",
  "word-ghosts": "loading skeleton placeholder shimmer content text suspense", "flat-button": "loading button submit save progress pending async", "letter-swap": "loading text status thinking morph words ai agent message", "uncurl": "loading loader spinner progress bar ring circle download", "patient-switch": "loading toggle switch async pending optimistic save server", "rug-card": "loading card border edge progress outline", "caret-field": "loading input username check validation availability async text field", "leapfrog": "loading dots spinner small inline typing chat tick", "step-wheel": "loading steps stepper deploy progress list tasks agent", "pin-art": "loading loader progress percent number 3d pins toy count", "kolam": "loading loader spinner progress rangoli india line small inline icon", "singing-sand": "loading loader spinner chladni cymatics particles sound physics", "soap-bubble": "loading loader spinner small inline iridescent pop", "snowflake": "loading loader progress winter ice crystal generative", "sundial": "loading loader text inline shadow sun moon day",
  "falling-word": "no results not found search empty state list", "loose-signal": "offline no internet connection lost network error wifi wireless", "light-cart": "empty cart basket bag shop checkout total", "almost-typing": "no messages chat conversation typing dots bubble", "domino-bars": "no data analytics chart graph empty fall", "open-hours": "empty calendar schedule nothing planned free day events agenda", "photo-corners": "no photos images gallery album empty grid", "compass-edge": "no files upload drop zone dashed empty folder documents", "loose-page": "404 page not found error 500 browser window",
  "honest-typing": "typing indicator dots chat message bubble is typing", "last-drop": "undo send unsend chat message input composer cancel timer", "tied-reply": "reply thread quote chat message line jump scroll", "carbon-copy": "edited message history versions diff chat changes", "squeeze-note": "voice note message audio player waveform speed playback chat", "heavy-stamp": "reaction emoji like chat message hold press", "waiting-pile": "unread new messages scroll to bottom chat jump latest badge", "bounced-back": "failed message not sent retry error offline chat delivery status", "send-later": "schedule send message chat input composer time delay", "queue-poll": "poll vote survey chat group decision avatars",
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
  const whole = (pack: Package): Hit => ({ to: pack.id, name: pack.name, text: countOf(pack), pack, whole: true })
  const words = find.trim().toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return packages.map(whole)
  const hits = packages.flatMap((pack) =>
    pack.items.map((item) => {
      const name = item.name.toLowerCase()
      const rest = `${name} ${item.text} ${pack.name} ${uses[item.id] ?? item.uses ?? ""} ${item.called ?? ""} ${item.by?.name ?? ""}`.toLowerCase()
      const score = !words.every((w) => rest.includes(w)) ? 0 : name.startsWith(words[0]) ? 4 : words.every((w) => name.includes(w)) ? 3 : words.every((w) => (uses[item.id] ?? item.uses ?? "").includes(w)) ? 2 : 1
      return { score, hit: { to: `${pack.id}-${item.id}`, name: item.name, text: item.by ? `By ${item.by.name}. ${item.text}` : item.text, pack } }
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

  function pick(hit?: Hit) {
    if (!hit) return
    onOpenChange(false)
    go(to(hit.to))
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
            else if (e.key === "Enter") pick(hits[at])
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
            onClick={() => pick(hit)}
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
