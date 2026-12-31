# Mottl empty states

Eleven moving pictures for when there is nothing to show, for React 19 and Tailwind 4. No animation library, no 3D library and no pictures to load.

![Nine of the pictures](preview.webp)

Plain interface that comes apart:

| | |
| --- | --- |
| `FallingWord` | No results. The `query` falls through the rows of the list and lands in the sentence |
| `LightCart` | An empty cart. It hangs by its handle and jumps as each thing leaves it. `currency` goes before the total |
| `AlmostTyping` | No messages. The three typing dots fall out of their bubble |
| `DominoBars` | No data yet. The bars of a chart fall over, and the `value` above them runs down to nothing |
| `OpenHours` | Nothing planned. The hours are strings to pluck. `first` is the one at the top |
| `PhotoCorners` | No photos. Every picture turns over and leaves its corners |
| `CompassEdge` | No files. The dashes of the drop area point to a finger |
| `LoosePage` | No such page. The page comes off its pins and leaves its `code` behind |

Drawn:

| | |
| --- | --- |
| `Cradle` | No connection. A Newton's cradle with its middle ball gone. Set `online` and the ball is back |
| `Pigeonholes` | No messages. The post goes into every hole but the one with your `name` |
| `CardDrawer` | No results, for records. An engraved drawer is leafed through to the gap behind your `query` |

```tsx
<FallingWord query={query} />                                     // carries its own sentence
<LightCart title="Your cart is empty" action={<Button onClick={shop}>Keep looking</Button>}>
  What you add will be waiting here.
</LightCart>
<AlmostTyping layout="row" title="No replies yet" />              // a small picture beside the words, for lists
<LoosePage className="h-dvh" pictureClassName="rounded-none" />   // a whole page
<DominoBars className="size-40" />                                // no words around it: the picture alone
```

- **Size:** set it with `className`. `pictureClassName` is for the picture by itself, such as its shape or its corners. Each picture fits any space.
- **Colour:** the words use your theme. The pictures bring their own light and dark, which follow the `dark` class.
- **To touch:** every picture answers to a finger or a press. Nothing depends on it, so keep the way out in `action`.

## How they work

Nothing runs off screen, and the plain ones stop as soon as they have come to rest, until somebody touches them. With reduced motion each one is a still picture. The title is what screen readers get; without one, the picture has a text of its own.

The plain ones are ordinary elements. The drawer and the pigeonholes are lines on a 2D canvas. Only the cradle is drawn by a shader, at half a million pixels at most, on one shared WebGL canvas, so it is the heaviest. Where WebGL is missing, its words stand in the picture instead.

- `registry/empty/ui`: the pictures, and `empty-state.tsx`, the frame they share and what the plain ones are made of
- `registry/empty/hooks/use-picture.ts`: the clock, the finger and the springs
- `registry/empty/hooks/engrave.ts`: the pen for the engravings
- `registry/empty/hooks/studio.ts`: the lights that the steel mirrors
- `registry/empty/hooks/shader.ts`: the same file as in the inputs, menus and loaders
- `src/catalog.tsx`: every picture with its name, text, source and demo, for the website
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
