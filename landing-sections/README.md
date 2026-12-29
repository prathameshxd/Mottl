# Mottl landing sections

Thirteen page sections for React 19 and Tailwind 4: Sentence hero, Opening hero, Site header, Logo story, Feature board, Steps path, Crossed out, Pricing scale, Voices, Ask list, Ticket waitlist, Gather call and Tall footer. No animation library.

- `registry/sections/ui`: the sections
- `registry/sections/hooks/use-on-scroll.ts`: tells a section where it is on the screen. Four of them use it
- `src/catalog.tsx`: every section with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos, each a small made-up business. It borrows photos from the `cards-carousels` folder beside this one. The sections don't need it
- `scripts/tokens.mjs`: colours, springs and keyframes. `npm run tokens` writes `src/tokens.css`
- `src/photos`: sample photos from Pexels, with credits in `CREDITS.md`

## Make one yours

The sections use shadcn's colour names. Put other values on any element around a section and it changes, as `World` does in the demos. Set `--font-heading` for another heading font. Each section fits the width it is given, not the width of the screen.

## Commands

`npm install`, then `npm run dev` opens a plain page for working on the package. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npm run dev -- --port 4173` is running.

The registry files are not hosted yet, so install with the prompt or the code on the site.
