# Mottl illustrations

Two pictures for React 19 and Tailwind 4 that answer to a hand. Each is drawn on a plain canvas while you look at it. No image to load, no WebGL and no animation library.

![The stepwell in the morning and at night, and two of the moths](preview.webp)

| | |
| --- | --- |
| `Stepwell` | An old stepwell in one grainy ink. Drag the sun and the real shadows go with it. At night the lamps are lit, and a tap sends up the birds |
| `DustMoth` | A moth made of 96,000 specks. Brush them off and they settle again. Tap, and it comes back as the next of three moths |

```tsx
<Stepwell />                                            // the day goes by on its own until someone takes the sun
<Stepwell defaultTime={0.85} still />                    // late afternoon, and it stays
<Stepwell time={time} onTimeChange={setTime} />         // 0 is sunrise, 1 sunset, and -0.2 or 1.2 is night
<DustMoth defaultKind="green" />                        // "rust", "green" or "slate"
<DustMoth kind={kind} onKindChange={setKind} />
```

- **Size:** they fill the width they get. Set it with `className`, such as `max-w-xl`.
- **Ground:** the moth has none, so it sits on any light or dark page. The stepwell brings its own paper.
- **Keyboard:** the stepwell is a slider, so the arrow keys move the sun and Enter calls the birds. The moth is a button.
- **Touch:** a finger moves them sideways, and up and down still scrolls the page.

## How they work

The stepwell is a height map that a camera looks at once. For each pixel it keeps which way the stone faces, and how high the sun must stand to reach it. A new time of day is one pass over the pixels.

Getting ready takes about a second of work. It is done in turns of a few milliseconds, only when the picture comes near the screen, so the page stays free. Off screen nothing runs. With reduced motion the day stands still and the moth keeps its wings open.

- `registry/illustrations/ui`: the two pictures
- `registry/illustrations/hooks/use-drawing.ts`: the canvas, the hand, the turns and the noise they share
- `src/catalog.tsx`: both with name, text, source and demo, for the website
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
