# Mottl website

One site for every package. It imports the real components from the package folders beside it.

- `src/home.tsx`: the landing page. `shown` lists the components on the first screen
- `src/example-run.tsx`: the example of an agent adding a component
- `src/flight.tsx`: the flight through the library. `tiles` lists the components in it, `words` what you fly through
- `src/whole-app.tsx`: a small app built only from Mottl, which comes apart into its pieces
- `src/smash.tsx`: a component to wreck, and the four small agents that rebuild it
- `src/request.tsx`: the box at the end of a package where people ask for a component. It opens a GitHub issue
- `src/footer.tsx`: the footer, with the name drawn in dots
- `src/ask.tsx`: the small card that asks for a star or a component after 15 seconds, and when it holds back
- `src/community.ts`: reads every folder in `community/`, and works out who the contributors are
- `src/community-page.tsx`: the components people sent in, and how to send one
- `src/contributors.tsx`: the wall of contributors, the "by" line and the submit button
- `src/face.tsx`: the face of a contributor, drawn in dots from their handle
- `src/doors.tsx`: the packages, each shown by its own components
- `src/package-menu.tsx`: Components in the top bar, and the wall of packages under it. It reads `src/packages.ts`, so a new package shows up by itself. Past twelve, the tiles get smaller
- `src/pictures.ts`: the small picture of each package in that wall, drawn in dots. A package without one gets the first two letters of its name
- `src/browse.tsx`: the page for picking a package
- `src/search.tsx`: search, over any page. `uses` holds extra search words, one entry per component
- `src/package-page.tsx`: the page for one package
- `src/prompt.ts`: builds the message people paste to their coding agent, with every file the component needs
- `src/packages.ts`: the list of packages
- `src/registry.ts`: what `npx shadcn add` installs, made from the same list. The build writes it to `dist/r`, and `node registry-check.mjs` checks it
- `lost.html`: the page for an address that isn't there. It is a face made of one dot for each package. `pages.mjs` fills in the packages and writes it as `404.html`
- `public/r`: install files of components that left the site, so a command somebody saved still works. Nothing else belongs there

## Add a package

It needs `src/catalog.tsx` (exports `items`), `src/tokens.css` and `registry/<name>/ui`. Then add one entry in `src/packages.ts`, one alias in `vite.config.ts` and in `tsconfig.json`, three lines in `src/index.css`, one line in `src/registry.ts`, a door in `src/doors.tsx` and search words in `src/search.tsx`. A picture in `src/pictures.ts` is optional.

## Commands

`npm install`, `npm run dev`, `npm run typecheck` and `npm run build`, which puts the site in `dist/`. `npm run build:one` makes a single `dist-one/index.html` for a preview.

The page may only load its own files. To use an outside service, add it to `policy` in `vite.config.ts` first.
