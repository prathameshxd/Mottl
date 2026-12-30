# Mottl menus and pop-ups

Eleven ways to move around an app or a website, and to ask, tell and show, for React 19 and Tailwind 4: Command search, Dropdown, Site menu, Ring menu, Folder tabs, Glass tabs, Hang tag, Dock, Dialog, Toast and Cookie notice. No animation library. All of them work from the keyboard, with touch, and with reduced motion.

- `registry/menus/ui`: the components
- `registry/menus/hooks/use-glide.ts`: one highlight that stretches from thing to thing. Three components share it
- `registry/menus/hooks/use-spring.ts`: the same spring as in the mobile package
- `registry/menus/hooks/use-glass.ts` and `shader.ts`: the glass of Glass tabs, the same files as in the inputs package
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: a small app around each component, with colours of its own. They borrow the sample photos in `../cards-carousels/src/photos`
- `scripts/tokens.mjs`: the colours and motion. `npm run tokens` writes `src/tokens.css`

Command search, Toast and Cookie notice fill the nearest positioned parent. Pass `className="fixed"` to cover the whole page. Toast is called with `toast({ title: "Saved" })` from anywhere, with one `<Toasts />` on the page.

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.
