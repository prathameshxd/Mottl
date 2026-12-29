# Mottl mobile

Eight touch components for React 19 and Tailwind 4: Liquid sheet, Drip tabs, Slingshot refresh, Tear ticket, Rotary dial, Marbles, Peel and Tape measure. No animation library. Each one also works with a mouse and from the keyboard.

- `registry/mobile/ui`: the components
- `registry/mobile/hooks/use-spring.ts`: the spring five of them share. It paints straight to the page, so React doesn't render on every frame
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos. They borrow the sample photos in `../cards-carousels/src/photos`
- `scripts/tokens.mjs`: the same file as in the cards package. `npm run tokens` writes `src/tokens.css`

Marbles rolls with the phone's tilt. Browsers only share tilt on https, and iPhones ask first, after a tap.

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.
