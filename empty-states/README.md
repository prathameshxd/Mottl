# Mottl empty states

Six moving pictures for when there is nothing to show, for React 19 and Tailwind 4. No animation library, no 3D library and no pictures to load.

![All six pictures](preview.webp)

| | |
| --- | --- |
| `FallingWord` | No results. The `query` falls through the rows of the list and lands in the sentence |
| `CardDrawer` | No results, for records. An engraved drawer is leafed through to the gap behind your `query` |
| `Cradle` | No connection. A Newton's cradle with its middle ball gone. Set `online` and the ball is back |
| `SteelDish` | An empty cart. A steel ball comes to rest in a dish with your `words` cut into its rim |
| `Pigeonholes` | No messages. The post goes into every hole but the one with your `name` |
| `LoosePage` | No such page. The page comes off its pins and leaves its `code` behind |

```tsx
<FallingWord query={query} />                                     // carries its own sentence
<Cradle online={online} title="You’re offline" action={<Button onClick={retry}>Reconnect</Button>}>
  Nothing gets through right now.
</Cradle>
<Pigeonholes layout="row" title="No replies yet" />               // a small picture beside the words, for lists
<LoosePage className="h-dvh" pictureClassName="rounded-none" />   // a whole page
<SteelDish className="size-40" words="Nothing here" />            // no words around it: the picture alone
```

- **Size:** set it with `className`. `pictureClassName` is for the picture by itself, such as its shape or its corners. Each picture fits any space.
- **Colour:** the words use your theme. The pictures bring their own light and dark, which follow the `dark` class.
- **To touch:** every picture answers to a finger. Nothing depends on it, so keep the way out in `action`.

## How they work

Nothing is drawn off screen. With reduced motion each one is a still picture. The title is what screen readers get; without one, the picture has a text of its own.

The cradle and the dish are drawn by a shader, at half a million pixels at most, on one shared WebGL canvas. Where WebGL is missing, their words stand in the picture instead. The drawer and the pigeonholes are lines on a 2D canvas. The falling word and the loose page are plain elements.

- `registry/empty/ui`: the pictures, and `empty-state.tsx`, the frame they share
- `registry/empty/hooks/use-picture.ts`: the clock, the finger and the springs
- `registry/empty/hooks/engrave.ts`: the pen for the engravings
- `registry/empty/hooks/studio.ts`: the lights that the steel mirrors
- `registry/empty/hooks/shader.ts`: the same file as in the inputs, menus and loaders
- `src/catalog.tsx`: every picture with its name, text, source and demo, for the website
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
