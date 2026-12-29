# Mottl mobile

Seventeen components that phone apps are built from, for React 19 and Tailwind 4. Six tab bars: Tab bar, Notch bar, Split bar, Spotlight bar, Turn bar and Create bar. Six kinds of pull to refresh: Pull refresh, Pull drop, Pull eyes, Pull wave, Pull blind and Pull clock. Three payment success screens: Paid dots, Paid receipt and Paid coin. And Press menu and Amount pad. No animation library. Each one also works with a mouse and from the keyboard.

- `registry/mobile/ui`: the components
- `registry/mobile/hooks/use-drag.ts`: a drag that shares the finger with scrolling. It takes over only once the direction is clear
- `registry/mobile/hooks/use-spring.ts`: a spring that paints straight to the page, so React doesn't render on every frame
- `registry/mobile/hooks/use-pull.ts`: everything in a pull to refresh except the looks, so you can draw your own
- `registry/mobile/hooks/haptics.ts`: small taps in the hand, on phones whose browser allows it (Android, not iPhone)
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: a small app around each component. They borrow the sample photos in `../cards-carousels/src/photos`
- `src/tab-bars.tsx` and `src/payments.tsx`: the demos for the tab bars, shown without a phone, and the payment screens
- `src/pulls.tsx`: the pull to refresh demos. The tile is the top of the screen, and all of it can be pulled
- `src/phone.tsx`: the phone they are shown in. It isn't part of the package
- `scripts/tokens.mjs`: the same file as in the cards package. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.
