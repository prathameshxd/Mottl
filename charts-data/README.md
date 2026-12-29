# Mottl charts and data

Eighteen components for showing numbers and working with them, for React 19 and Tailwind 4. No chart library and no animation library.

Line chart, Live line, Bar chart, Forecast, Donut, Day clock, Activity calendar, Ranking, Bubbles, Money flow, Number tile, Goal rings, Gauge, Funnel, Treemap, Table, Board and Schedule.

- `registry/charts/ui`: the components
- `registry/charts/hooks`: the parts they share. `chart-math.ts` has curves, round axis numbers and ring slices, `use-tween.ts` moves numbers, `use-scrub.ts` reads a chart by pointer, finger or arrow keys, and `use-size.ts` knows how big a chart is and when it is on screen
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: the demos. All numbers in them are made up
- `scripts/tokens.mjs`: colours and springs. `npm run tokens` writes `src/tokens.css`

## Colours

The charts use `--chart-1` to `--chart-5`, the same names as shadcn, so they follow your theme. Neighbours in that order stay apart for colour blind people.

Text and lines take the colour of whatever a chart sits on. To put one on a coloured panel, set the text colour, `--card` to the panel's colour, and `--chart-line` if the line should differ from the text.

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running.
