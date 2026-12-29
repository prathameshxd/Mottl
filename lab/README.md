# Mottl Lab

React components that need real 3D or physics. This is a trial: the package is not on the site yet.

| Component | What it is for | Needs |
| --- | --- | --- |
| Holo card, Unbox card, Cloth ticket | Collectibles, products, events | `three` |
| Liquid text | Headlines | `three` |
| Crumble text | Headlines | `three`, `@dimforge/rapier3d-compat` |
| Ribbon, Pillow, Shatter and Cube carousel | Showing pictures | `three` |
| Domino, Twist, Stairs, Mercury and Jelly loader | Waiting | `three` |
| Fill loader | Waiting with a real percentage | `three` |
| Glass tabs | Switching between views | `three` |
| Glass switch | On and off | `three` |
| Glass slider | Picking an exact number | `three` |
| Take apart | Showing what a product is made of | `three` |
| Basket | A shopping basket you fill and empty | `three`, `@dimforge/rapier3d-compat` |
| Balloon text | A headline | `three`, `@dimforge/rapier3d-compat` |

Every other Mottl package has no animation library. Keep it that way: nothing outside this folder may import from here.

- `registry/lab/ui`: the components
- `registry/lab/hooks/use-glass.ts`: the glass. One renderer draws every piece on the page, so you can use as many as you like
- `registry/lab/hooks/use-stage.ts`: one shared renderer for all 3D pieces, lamps, size and pointer. It starts when the component comes near the screen and stops drawing when nothing moves
- `registry/lab/hooks/use-carousel.tsx` and `use-loader.tsx`: what all carousels and all loaders share
- `registry/lab/hooks/headline.ts`: breaks a headline into lines
- `registry/lab/hooks/physics.ts`: loads Rapier the first time something needs to fall
- `src/things.ts`, `src/lens.ts`: the sample objects, all made in code. Use your own GLB files in the same places

`npm install`, then `npm run dev`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.

## Before it goes on the site

- Load this package only on its own pages, with `import()`. Three.js and Rapier are much bigger than everything else together
- Rapier is WebAssembly, so the content policy in `site/vite.config.ts` needs `'wasm-unsafe-eval'` in `script-src`. That allows WebAssembly and still blocks `eval`
