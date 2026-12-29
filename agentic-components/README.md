# Agentic components

Twenty-three React components for AI agent interfaces, on phones and PCs. React 19, Tailwind 4, no animation library.

Prompt box, Voice button, Thinking, Tool call, Plan, Approval, Streaming reply, Agent sheet, Status mark, Dot field, Dot text, Image reveal, Slide to approve, Question, Crew, Context meter, Rewind, Voice pill, Agent island, Plus menu, Effort switch, Update stack, Morph.

## The signature

Every component shares one dot pattern. Status mark is 25 dots, Dot field is thousands, and tracks of dots show progress.

## The one colour rule

Greys carry almost everything. Blue (`signal`) only means "it's your turn". Green and red report results.

## Folders

- `registry/agentic/ui`: the components
- `registry/agentic/hooks`: `useMicLevel`, for Voice button
- `scripts/tokens.mjs`: every colour and motion value. Change them here, then run `npm run tokens`
- `src`: the showcase

## Commands

- `npm install`, then `npm run dev`: open the showcase
- `npm run build`: build it into one file, `dist/index.html`
- `npm run registry`: write the installable files to `public/r`
- `node tests/check.mjs`: browser checks, with `npx vite preview --port 4173` running

## Before publishing

`@agentic` is a placeholder. Once you pick a name and an address, change `NS`, `name` and `homepage` in `scripts/generate.mjs`, then run `npm run registry`. The one-line shadcn install still needs a full test from the public address.
