# Mottl buttons

Forty-three React components, from an everyday button to a paper plane, a pane of glass and a receipt printer. React 19 and Tailwind 4. Fourteen of them use [GSAP](https://gsap.com/): Flame, Snap, Stud, Plug, Bow, Ring pull, Freeze, Bell, Tea, Wishbone, Sand, Crush, Blister pack and Bubble wrap. The other twenty-nine use no animation library.

- `registry/buttons/ui`: the components
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos
- `src/story-demos.tsx`: the demos of the fourteen that use GSAP, apart from the rest, so the site only loads GSAP where one of them is shown
- `scripts/tokens.mjs`: colours, springs and surfaces, the same file in both packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev` opens a plain page for working on the package. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.

The site makes the files that `npx shadcn add` installs by itself, from this folder (see `site/src/registry.ts`).
