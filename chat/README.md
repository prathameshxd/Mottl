# Mottl chat

Ten parts for chats between people, for React 19 and Tailwind 4. No animation library and nothing to load.

![Six of the parts](preview.webp)

| | |
| --- | --- |
| `HonestTyping` | A typing bubble with one dot for every letter. Give it the `shape` of what is in their field, and the `text` once it is sent |
| `LastDrop` | A message field with undo send. The message hangs on to the button for `hold` milliseconds, and `onSend` runs when it lets go |
| `TiedReply` | A chat where a string joins a reply to the message it answers. Set `to` on a message |
| `CarbonCopy` | An edited message with what it said `before` underneath |
| `SqueezeNote` | A voice note that is as long as it takes to hear it. Squeeze it to play it faster |
| `HeavyStamp` | A message with reactions that weigh something. `onStamp` gives you the word and its `force`, from 0 to 1 |
| `WaitingPile` | A chat that keeps your place and piles up what comes in. `forYou` puts a slip in colour |
| `BouncedBack` | Your message while it is `sending`, `sent` or `failed`. A flick or a press calls `onRetry` |
| `SendLater` | A message field whose send button pulls out into a time. `times` sets the stops |
| `QueuePoll` | A poll where people queue behind what they want |

```tsx
// Send this while they type. It holds the length of each word, so the words stay with them.
socket.send({ typing: shapeOf(text) })
<HonestTyping name="Meera" shape={typing} text={message} />

<LastDrop onSend={send} hold={5000} />
<BouncedBack status={status} onRetry={retry}>B4, right at the back</BouncedBack>
<SqueezeNote src="/note.mp3" duration={84} peaks={peaks} />
<SendLater onSend={send} onSchedule={(text, time) => schedule(text, time.at)} />
```

- **Colour:** your own messages are in `primary`, everybody else's in `muted`. On a muted background, set `--bubble` for the messages, `--field` for the fields and `--behind` for the background itself.
- **Between your own messages:** `ChatBubble` is the plain message that they all share. Each part is as wide as its place, and a bubble takes up to 82% of it.
- **Edges:** a message that is slid aside goes past the edge of the chat, so the chat should clip its sides, as a scrolling list does.
- **Without a finger:** every pull, squeeze and hold has a key or a press that does the same. `HeavyStamp` measures Space and Enter too.

## How they work

A clock runs only while something moves, and stops when all is at rest. With reduced motion everything is where it belongs straight away.

- `registry/chat/ui`: the parts, and `chat-bubble.tsx`, the message they share
- `registry/chat/hooks/chat-spring.ts`: the clock and the springs
- `src/catalog.tsx`: every part with its name, text, source and demo, for the website
- `scripts/tokens.mjs`: the same file as in the other packages. `npm run tokens` writes `src/tokens.css`

`npm install`, then `npm run dev`. `npm run registry` writes the installable files to `public/r`.
