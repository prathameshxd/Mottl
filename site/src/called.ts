/**
 * What people call each component when they look for one. It is the title of the component's page,
 * so it has to be plain and true: "Money flow" is searched for as a Sankey chart.
 * Without a line here the page uses the component's own name.
 */
export const called: Record<string, string> = {
  "paid-dots": "payment success animation", "paid-receipt": "payment receipt screen",
  "tab-bar": "bottom navigation bar", "notch-bar": "curved bottom navigation bar", "split-bar": "segmented bottom navigation bar", "spotlight-bar": "bottom navigation bar with a light", "turn-bar": "3D bottom navigation bar", "create-bar": "bottom navigation bar with a plus button",
  "pull-refresh": "pull to refresh", "pull-drop": "liquid pull to refresh", "pull-eyes": "pull to refresh with a character", "pull-wave": "wave pull to refresh", "pull-blind": "window blind pull to refresh", "pull-clock": "clock pull to refresh",
  "press-menu": "long press context menu", "amount-pad": "payment number keypad",

  "flame-button": "refer a friend button", "snap-button": "split the bill button", "stud-button": "animated follow button", "bow-button": "gift reveal button", "ring-pull-button": "claim reward button", "freeze-button": "freeze card button", "bell-button": "notify me button", "tea-button": "take a break button", "wishbone-button": "lucky discount button", "sand-button": "remind me later button",
  "jelly-button": "squishy button", "shred-button": "delete button animation", "flap-button": "split flap button", "dust-button": "particle button", "ripple-button": "ripple effect button", "plane-button": "send button animation", "fingerprint-button": "fingerprint hold to confirm button", "receipt-button": "pay button with a receipt",
  "glass-button": "breaking glass button", "pour-button": "download progress button", "zip-button": "zipper toggle button", "heat-button": "hover trail button", "vinyl-button": "play button animation", "fuse-button": "undo delete button with a timer", "guard-button": "covered danger button", "peel-button": "peeling sticker button",
  "shutter-button": "camera shutter toggle button", "coin-button": "tip button", "scratch-button": "scratch card button", "magnetic-button": "magnetic button", "flip-button": "3D flip button", "roll-button": "text roll hover button", "split-button": "share button that splits open", "like-button": "animated like button", "action-button": "loading button", "quantity-button": "add to cart quantity button",
  "hold-button": "hold to confirm button", "rolling-number": "animated number counter", "button": "button",

  "card-details": "credit card form", "date-range": "date range picker", "ink-switch": "dark mode toggle animation", "price-range": "price range slider", "file-drop": "drag and drop file upload", "step-form": "multi step form", "code-field": "OTP input", "password-field": "password strength input", "text-field": "floating label input", "select": "animated select",
  "tag-picker": "tag input", "star-rating": "star rating", "time-slots": "time slot picker", "choice-cards": "radio cards", "glass-slider": "liquid glass slider", "glass-switch": "liquid glass toggle switch", "slider": "slider", "switch": "toggle switch", "text-area": "auto growing textarea", "signature": "signature pad", "checkbox": "animated checkbox",

  "coaster": "3D roller coaster carousel", "slinky": "3D spring carousel", "juggle": "card carousel you can throw", "profile-card": "expanding profile card", "pricing-card": "pricing card with a seat slider", "event-card": "event ticket card", "before-after": "before and after image slider", "folder-card": "folder card",
  "foil-pack": "invites left card pack", "storm-card": "animated weather card", "burning-offer": "limited time offer countdown card", "loose-thread": "reveal card that unravels", "folding-parcel": "slide to order with a 3D box", "geode": "tap to reveal reward", "scissor-strip": "subscription list", "disc-player": "CD music player",
  "pop-up": "3D pop-up greeting card", "letter": "envelope opening animation", "magazine": "page flip carousel", "darkroom": "hanging photo carousel", "badge": "swinging lanyard badge", "helix": "3D spiral carousel", "halftone": "halftone image carousel", "billboard": "rotating slat carousel", "spread": "accordion image carousel", "wallet": "stacked wallet cards",
  "cube-wall": "3D cube carousel", "pillows": "3D pillow carousel", "ribbon": "3D ribbon carousel",
  "card": "pressable card", "expand-card": "expanding card",

  "line-chart": "line chart", "live-line": "real-time line chart", "bar-chart": "stacked bar chart", "forecast": "forecast chart", "donut": "drill-down donut chart", "day-clock": "24 hour radial chart", "activity-calendar": "activity heatmap calendar", "ranking": "bar chart race", "bubbles": "bubble chart", "money-flow": "Sankey chart", "number-tile": "KPI card",
  "goal-rings": "activity rings chart", "gauge": "gauge chart", "funnel": "funnel chart", "treemap": "treemap chart", "data-table": "sortable data table", "board": "drag and drop Kanban board", "schedule": "Gantt chart",

  "command-search": "command palette", "dropdown": "nested dropdown menu", "site-menu": "mega menu", "ring-menu": "radial context menu", "folder-tabs": "folder tabs", "glass-tabs": "liquid glass tabs", "hang-tag": "swinging tooltip", "dock": "macOS style dock", "dialog": "morphing dialog", "toast": "toast notifications", "cookie-notice": "cookie consent banner",

  "word-ghosts": "text skeleton loader", "flat-button": "submit button with progress", "letter-swap": "animated status text", "uncurl": "spinner to progress bar", "patient-switch": "async toggle switch", "rug-card": "card with a loading border", "caret-field": "username availability field", "leapfrog": "three dots loader", "step-wheel": "step by step progress", "pin-art": "3D pin art percentage loader", "kolam": "line drawing loader", "singing-sand": "Chladni pattern particle loader", "mercury": "liquid metal loader", "soap-bubble": "iridescent bubble loader", "snowflake": "growing snowflake loader", "sundial": "loading text with a moving shadow",

  "doodle-avatar": "animated hand-drawn avatar", "slot-avatar": "animated geometric avatar", "engraved-avatar": "line art portrait avatar", "noodle-avatar": "animated creature avatar",

  "falling-word": "no results empty state", "loose-signal": "offline empty state", "light-cart": "empty cart animation", "almost-typing": "no messages empty state", "domino-bars": "no data empty state", "open-hours": "empty calendar", "photo-corners": "no photos empty state", "compass-edge": "no files empty state", "loose-page": "animated 404 page",

  "honest-typing": "typing indicator", "last-drop": "undo send message field", "tied-reply": "chat replies with a connecting line", "carbon-copy": "edited message history", "squeeze-note": "voice message player", "heavy-stamp": "message reactions", "waiting-pile": "new messages button", "bounced-back": "failed message with retry", "send-later": "schedule message button", "queue-poll": "chat poll",

  "voice-pill": "voice input for AI apps", "agent-island": "AI agent status island", "plus-menu": "floating action menu", "effort-switch": "AI reasoning effort switch", "update-stack": "stacked notifications", "morph": "shape morph animation", "dot-field": "AI agent orb made of dots", "approval": "AI agent approval card", "crew": "multi-agent status list", "slide-to-approve": "slide to confirm",
  "question": "AI agent question card", "image-reveal": "AI image loading animation", "voice-button": "voice button with a live level", "prompt-box": "AI chat input", "tool-call": "AI tool call display", "status-mark": "dot matrix status icon", "rewind": "AI agent timeline scrubber", "context-meter": "context window meter", "plan": "AI agent plan with steps", "streaming-reply": "streaming AI chat message",
  "dot-text": "dot matrix text", "thinking": "AI thinking indicator", "agent-sheet": "bottom sheet and side panel",
}

/** The same for the packages. */
export const packageCalled: Record<string, string> = {
  mobile: "React mobile UI components",
  buttons: "Animated React buttons",
  inputs: "React form and input components",
  cards: "React cards and 3D carousels",
  charts: "React charts and data components",
  loaders: "Animated React loaders",
  menus: "React menus, dialogs and toasts",
  avatars: "Animated React avatars and profile pictures",
  empty: "Animated React empty states",
  chat: "React chat and messaging components",
  agentic: "React components for AI agents and chat",
  community: "React components from the community",
}
