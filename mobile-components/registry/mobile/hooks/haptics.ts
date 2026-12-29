/** A small tap in the hand. Android phones play it, everything else ignores it. */
export function tick(length = 8) {
  if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate(length)
}
