# Mottl website

One site for every package. It imports the real components from the package folders beside it.

- `src/home.tsx`: the landing page. `shown` lists the components on the first screen
- `src/example-run.tsx`: the example of an agent adding a component
- `src/about.tsx`: what Mottl is, in a sentence with working components in it
- `src/whole-app.tsx`: a small app built only from Mottl, which comes apart into its pieces
- `src/doors.tsx`: the packages, each shown by its own components
- `src/browse.tsx`: the page for picking a package
- `src/search.tsx`: search, over any page. `uses` holds extra search words, one entry per component
- `src/package-page.tsx`: the page for one package
- `src/prompt.ts`: builds the message people paste to their coding agent, with every file the component needs
- `src/packages.ts`: the list of packages

## Add a package

It needs `src/catalog.tsx` (exports `items`), `src/tokens.css` and `registry/<name>/ui`. Then add one entry in `src/packages.ts`, one alias in `vite.config.ts` and in `tsconfig.json`, three lines in `src/index.css`, a door in `src/doors.tsx` and search words in `src/search.tsx`.

## Commands

`npm install`, `npm run dev`, `npm run typecheck` and `npm run build`, which puts the whole site in `dist/index.html`.
