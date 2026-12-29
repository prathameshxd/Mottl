# Mottl cards and carousels

Twenty-four React components.

- Carousels: Coaster, Slinky, Juggle, Projector, Magazine, Darkroom, Helix, Halftone, Billboard and Spread
- Cards for real pages: Profile, Pricing, Event, Stat, Folder, Before and after
- Cards that copy an object: Pop-up, Letter, Fogged glass, Badge, Wallet, Tilt card, Card and Expand card

React 19, Tailwind 4, no animation library.

- `registry/cards/ui`: the components
- `registry/cards/ui/bank-card.tsx`: the card face that Wallet, Tilt card and Card details draw with. It is not listed on its own
- `registry/cards/hooks`: the drag and the spring that some of them share, the same files as in the mobile package
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos. Card and Expand card show a few buttons, so keep the `buttons` folder beside this one. The components themselves don't need it
- `scripts/tokens.mjs`: colours, springs and surfaces, the same file in both packages. `npm run tokens` writes `src/tokens.css`
- `src/photos`: sample photos from Unsplash, with credits in `CREDITS.md`

`npm install`, then `npm run dev` opens a plain page for working on the package. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.

The registry files are not hosted yet, so install with the prompt or the code on the site.
