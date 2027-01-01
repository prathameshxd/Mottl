# Mottl inputs

Twenty-one ways to type, pick, slide, drop and sign, for React 19 and Tailwind 4: Card details, Date range, Price range, File drop, Step form, Code field, Password field, Text field, Select, Tag picker, Star rating, Time slots, Choice cards, Slider, Switch, Text area, Ferro slider, Glass slider, Glass switch, Signature and Checkbox. No animation library. Every one works with a mouse, a finger and the keyboard.

- `registry/inputs/ui`: the components
- `registry/inputs/hooks/use-slide.ts`: follows a finger along a track, and leaves scrolling alone
- `registry/inputs/hooks/use-spring.ts`: the same file as in the mobile package
- `registry/inputs/hooks/use-glass.ts`: the glass. It lies on top of a real slider or checkbox, and a plain one shows where WebGL is missing
- `registry/inputs/hooks/shader.ts`: one WebGL canvas that draws every piece of glass on the page, without a 3D library. Both are the same files as in the menus package
- `src/catalog.tsx`: every component with its name, text, source and demo, for the website
- `src/demos.tsx`: a small scene around each component
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

Card details draws its card with Bank card from `../cards-carousels`. Nothing here sends or stores what people type. For real payments, let your payment provider's own fields take the card number.

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`. `node tests/check.mjs` runs the browser checks while `npx vite preview --port 4173` is running. `PART=1/4` runs a quarter of them, so four can run side by side.
