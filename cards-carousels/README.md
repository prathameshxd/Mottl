# Mottl cards and carousels

Seven React components: Wallet, Bank card, Tilt card, Card, Expand card, Swipe deck and Spread. React 19, Tailwind 4, no animation library.

- `registry/cards/ui`: the components
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos. Card and Expand card show a few buttons, so keep the `buttons` folder beside this one. The components themselves don't need it
- `scripts/tokens.mjs`: colours, springs and surfaces, the same file in both packages. `npm run tokens` writes `src/tokens.css`
- `src/photos`: sample photos from Unsplash, with credits in `CREDITS.md`

`npm install`, then `npm run dev` opens a plain page for working on the package. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.

The registry files are not hosted yet, so install with the prompt or the code on the site.
