# Mottl avatars

Four sets of living profile pictures for React 19 and Tailwind 4. No animation library, and no pictures to load.

![Avatars from all four sets](preview.webp)

| | |
| --- | --- |
| `DoodleAvatar` | A person drawn with a pen, with something going on above their head. There are twelve ideas, and `mind="cat"` picks one |
| `SlotAvatar` | Hair, eyes and mouth on three drums. 12 × 11 × 11 of them, in six skin tones |
| `EngravedAvatar` | A portrait made of nothing but lines. It likes 56 pixels and up |
| `NoodleAvatar` | A creature that slithers through its own knot |

```tsx
<DoodleAvatar name="Ines" />                            // the same name always gets the same face
<SlotAvatar name={user.id} label={user.name} />         // an id works too. The label is what screen readers say
<NoodleAvatar name="Kofi" label="" className="size-8" /> // the name is written beside it, so it stays quiet
<EngravedAvatar name="Zoe" motion="hover" />            // moves only when someone comes near. "never" keeps it still
```

- **Size and shape:** set them with `className`, such as `size-24` or `rounded-2xl`.
- **Out of the frame:** Doodle and Noodle reach out over the top. `contained` keeps them in, for tight rows and stacks.
- **In a link or a button:** the whole of it wakes the avatar, also with the keyboard.

## How they work

Each one is a canvas behind a frame in the colour of its ground, so there is something to see before any script runs.

All avatars on a page share one clock and one pointer. Drawing them may take 5 milliseconds of each frame. When there are more than fit, they take turns. Small ones draw 30 times a second, and none draw off screen. With reduced motion they are still pictures.

- `registry/avatars/ui`: the four sets
- `registry/avatars/hooks/use-avatar.ts`: the clock, the pointer, the frame, and the way from a name to a face
- `registry/avatars/hooks/ink.ts`: the pen and the marker of the doodles
- `src/catalog.tsx`: every set with its name, text, source and demo, for the website
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
