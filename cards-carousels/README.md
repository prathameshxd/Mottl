# Mottl cards and carousels

Thirty-one React components.

- Carousels: Coaster, Slinky, Juggle, Magazine, Darkroom, Helix, Halftone, Billboard and Spread
- Carousels that are real 3D scenes: Cube wall, Pillows and Ribbon
- Cards for real pages: Profile, Pricing, Event, Folder, Before and after
- Cards drawn live on a canvas: Foil pack, Storm card, Burning offer, Loose thread, Geode, Scissor strip and Disc player
- Cards that copy an object: Folding parcel, Pop-up, Letter, Badge, Wallet, Card and Expand card

React 19, Tailwind 4, no animation library. The three 3D carousels need `three`, and nothing else here may import it.

- `registry/cards/ui`: the components
- `registry/cards/ui/bank-card.tsx`: the card face that Wallet and Card details draw with. It is not listed on its own
- `registry/cards/hooks`: the drag and the spring that some of them share, the same files as in the mobile package
- `registry/cards/ui/reel-frame.tsx`: the words, keys and buttons around a 3D carousel, and the picture it shows until the scene is ready or where WebGL is missing. Not listed on its own
- `registry/cards/hooks/use-stage.ts`: one renderer that all 3D scenes share. It loads `three` when a scene comes near the screen, stops drawing when nothing moves, and gives the canvas back when all scenes are far away
- `registry/cards/hooks/use-reel.ts`: which picture a 3D carousel is at, the pull of a finger, and the pictures in one texture
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos. Card and Expand card show a few buttons, so keep the `buttons` folder beside this one. The components themselves don't need it
- `scripts/tokens.mjs`: colours, springs and surfaces, the same file in both packages. `npm run tokens` writes `src/tokens.css`
- `src/photos`: sample photos from Unsplash, with credits in `CREDITS.md`

`npm install`, then `npm run dev` opens a plain page for working on the package. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.

The registry files are not hosted yet, so install with the prompt or the code on the site.
