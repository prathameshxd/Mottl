# Mottl loaders

Twenty-two loading animations for React 19 and Tailwind 4. No animation library.

![Loaders at different moments](preview.webp)

## Ten for your interface

| | |
| --- | --- |
| `WordGhosts` | A placeholder with the exact shape of your content, word for word. Wrap your content, and pass something of the same shape until it is there |
| `FlatButton` | `onAction` does the work and may `report(0.4)`. The word lies flat and gets up letter by letter |
| `LetterSwap` | A line that says what is happening. Change `text` and the letters move over |
| `Uncurl` | A spinner without `progress`, a bar with it, and a tick at the end |
| `PatientSwitch` | `onChange` returns a promise. The switch lands when it is kept and springs back when it is broken |
| `Mosaic` | A picture that comes in tiles. `src` when you have it, `preview` for a tiny version before that |
| `RugCard` | A card with something running round under its edge |
| `CaretField` | A text field whose `check` returns nothing, or what is wrong |
| `Leapfrog` | Three dots for a line of text or a chat. They end as a tick |
| `StepWheel` | `steps`, and which `step` it is at |

## Twelve to look at

Slit film, Pin art, Kolam, Birds on wires, Viewpoint, Marbling, Singing sand, Fireflies, Mercury, Soap bubble, Snowflake and Sundial.

- **Size and ground:** set them with `className`, such as `size-40` or `h-dvh w-full rounded-none`. Each picture fits itself to the space. The coloured ground is a class too, so `bg-transparent` takes it away.
- **In a line of text:** Kolam and Soap bubble from about 24 pixels, and Sundial at any text size.
- **Over a whole screen:** Birds, Fireflies and Viewpoint fill any shape.
- **To touch:** Pin art, Marbling, Singing sand, Soap bubble, Fireflies and Birds answer a finger. Nothing depends on it.
- **Colour:** Mercury mirrors a `color`. Give it the colour it lies on
- **Words:** Viewpoint takes a `word`, Sundial takes `text` and `doneText`.

## How they work

These twelve, and Uncurl, Leapfrog and Rug card, all take the same props:

```tsx
<Uncurl progress={0.4} label="Downloading" />                     // 0 to 1: the progress moves the picture
<Uncurl label="Downloading" />                                    // no number: it goes on by itself
<Uncurl done onFinished={() => setReady(true)} label="…" />       // plays its ending, then tells you
```

Every loader tells screen readers what it is doing. It rests off screen. With reduced motion it is a still picture that changes with the progress.

- `registry/loaders/ui`: the loaders
- `registry/loaders/hooks/use-loader.ts`: the canvas, the clock, the ending and the loop of the drawn ones
- `registry/loaders/hooks/use-frames.ts`: a frame loop that rests, and a spring, for the ones made of real elements
- `registry/loaders/hooks/shader.ts`: the WebGL canvas that draws Mercury, the same file as in the inputs package
- `src/catalog.tsx`: every loader with its name, text, source and demo, for the website
- `src/demos.tsx`: a pretend wait around each one
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
