# Mottl buttons

Twenty-nine React components, from an everyday button to a paper plane, a pane of glass and a receipt printer. React 19, Tailwind 4, no animation library.

- `registry/buttons/ui`: the components
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos
- `scripts/tokens.mjs`: colours, springs and surfaces, the same file in both packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev` opens a plain page for working on the package. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.

The site makes the files that `npx shadcn add` installs by itself, from this folder (see `site/src/registry.ts`).
