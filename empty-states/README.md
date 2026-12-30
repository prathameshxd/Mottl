# Mottl empty states

Five moving scenes for when there is nothing to show, for React 19 and Tailwind 4. No animation library, and no pictures to load.

![All five scenes](preview.webp)

| | |
| --- | --- |
| `WrongFetch` | No results. A long dog went to look. Every new `query` sends it off for something else that is wrong |
| `StrayCart` | An empty cart that has gone wild and eats grass |
| `Semaphore` | No connection. A sailor signals your `message` in the real flag alphabet. Set `online` when it is back |
| `IdlePost` | No messages. The pigeons of the post have the day off |
| `WrongFloor` | No such page. A lift that opens on a different wrong floor each time. `code` is what its lamps say |

```tsx
<WrongFetch query={query} title={`Nothing for “${query}”`} action={<Button onClick={clear}>Show everything</Button>}>
  Try another word.
</WrongFetch>
<StrayCart layout="plain" title="Your cart is empty" />     // the words lie on your own ground
<IdlePost layout="row" title="No replies yet" />            // a small picture beside the words, for lists
<WrongFloor className="h-dvh rounded-none" title="…" />     // a whole page
<Semaphore className="size-40" />                           // no words: the picture alone
```

- **Layout:** `card` runs the ground of the picture on under the words. `plain` and `row` use your theme's colours for them.
- **Size:** set it with `className`. `pictureClassName` is for the picture by itself. Each scene fits any shape, and its ground goes on to the edges.
- **To touch:** every scene answers to a finger. Nothing depends on it, so keep the way out in `action`.

## How they work

Each scene is one canvas that draws flat shapes. It rests off screen. With reduced motion it is a still picture, drawn again when the query or the message changes. The title is what screen readers get; without one, the picture has a text of its own.

- `registry/empty/ui`: the scenes, and `empty-state.tsx`, the frame they share
- `registry/empty/hooks/use-scene.ts`: the canvas, the clock and the finger
- `registry/empty/hooks/shapes.ts`: the shapes that all scenes are cut from
- `src/catalog.tsx`: every scene with its name, text, source and demo, for the website
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
