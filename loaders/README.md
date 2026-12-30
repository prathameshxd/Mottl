# Mottl loaders

Fifteen loading animations for React 19 and Tailwind 4: Golden repair, Dandelion, Loom, Tightrope, Slit film, Pin art, Kolam, Birds on wires, Viewpoint, Marbling, Singing sand, Fireflies, Soap bubble, Snowflake and Sundial. No animation library.

![All fifteen loaders at different moments](preview.webp)

They all work the same way:

```tsx
<Kintsugi progress={0.4} label="Restoring your files" />        // 0 to 1: the progress moves the picture
<Kintsugi label="Restoring your files" />                       // no number: it goes round by itself
<Kintsugi done onFinished={() => setReady(true)} label="…" />   // plays its ending, then tells you
```

- **Size and ground:** set them with `className`, such as `size-40` or `h-dvh w-full rounded-none`. Each picture fits itself to the space. The coloured ground is a class too, so `bg-transparent` takes it away.
- **In a line of text:** Kolam and Soap bubble from about 24 pixels, and Sundial at any text size.
- **Over a whole screen:** Birds, Fireflies, Tightrope and Viewpoint fill any shape.
- **To touch:** Pin art, Marbling, Singing sand, Soap bubble, Fireflies and Birds answer a finger. Nothing depends on it.
- **Words:** Viewpoint takes a `word`, Sundial takes `text` and `doneText`.

Every loader is a `progressbar` for screen readers, with your label. It rests off screen. With reduced motion it is a still picture that changes with the progress.

- `registry/loaders/ui`: the loaders
- `registry/loaders/hooks/use-loader.ts`: the canvas, the clock, the ending and the loop they share
- `src/catalog.tsx`: every loader with its name, text, source and demo, for the website
- `src/demos.tsx`: a pretend wait around each one, which hurries, slows down and gets stuck
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
