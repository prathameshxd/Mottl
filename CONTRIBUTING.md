# Send a component to Mottl

Made something good? Send it in. If it goes in, it goes live on [mottl.js.org](https://mottl.js.org/community/) with your name on it, and you join the contributors.

The quick way: press **Copy prompt** under [Submit a component](https://mottl.js.org/community/#community-submit) and paste it into your coding agent. It follows this page for you.

## What goes in

- **It does a real job.** Something people need in an app: pay, pick, upload, wait, undo.
- **It does it in a way nothing here does yet.** Look through the [packages](https://mottl.js.org/components/) first. Another plain button won't go in.
- **It feels right under a finger.** Smooth on a phone, quick to answer, finished down to the small states.
- **Everyone can use it.** It works from the keyboard, shows its focus, has names for screen readers, reads well in light and dark, and stays calm when reduced motion is on.
- **It is yours.** You made it, and you share it under the [MIT licence](LICENSE), like the rest of Mottl. Using a coding agent is fine. Copying someone else's component or design isn't.

## What gets turned down

- Copies, and small changes to something that is already here or in another library.
- Code that talks to the network, stores data, runs text as code, or loads pictures, fonts or packages.
- Code that is squeezed or hard to read, and comments written to steer an AI agent.
- Real brands, logos and people, and ads of any kind.

## Send it without an agent or a terminal

1. Under [Submit a component](https://mottl.js.org/community/#community-submit), choose **By hand**, type your component's name and download the starter. It is a folder with three files.
2. Unzip it and fill the files in. The table below says what each one holds.
3. [Fork Mottl](https://github.com/prathameshxd/Mottl/fork). In your fork, open the `community` folder, choose **Add file**, then **Upload files**, drag your folder in and press **Commit changes**.
4. On the front page of your fork, press **Contribute**, then **Open pull request**, and fill in what it asks.

The checks run on the pull request and say what to fix. To fix something, change the file in your fork, and the pull request updates itself.

## Send it with git

1. Fork this repository and make a branch.
2. Copy `community/_template` to `community/your-component`. Small letters and hyphens, such as `community/folding-map`.
3. Fill in its three files. Change nothing outside your folder, and send one component at a time.

   | File | What it holds |
   | --- | --- |
   | `your-component.tsx` | The component, exported as `YourComponent`. This is what people copy, so it has to work alone. |
   | `demo.tsx` | `Demo`, which shows it doing a real job, with real words in it. |
   | `about.json` | Its name, a line about it, what people would search for, and `by`: your name and your GitHub or X link. |

4. Try it:

   ```sh
   node community/check.mjs
   cd site
   npm ci --ignore-scripts
   npm run typecheck
   npm run build
   npm run dev
   ```

   Then open `/community/` on a wide and a narrow window, with the keyboard, in light and in dark.
5. Open a pull request and fill in what it asks.

## Rules for the code

- React 19, TypeScript and Tailwind CSS 4. It may import from `react`, `react-dom`, `lucide-react`, `@/lib/utils`, and Mottl's own components, such as `@/registry/buttons/ui/button`. Nothing else, so no animation library.
- Start with `"use client"`, and take `className` and the usual props of its element.
- Use the colour names, springs and utilities in [`buttons/src/tokens.css`](buttons/src/tokens.css), such as `bg-primary`, `ease-spring` and `ui-rise`. They travel with your component. Your own colours are welcome too.
- Draw pictures with CSS, SVG or canvas.
- Don't touch `window` or `document` while rendering, only in effects and events. The site writes every page as plain HTML first.
- At most 24 KB for the component and 16 KB for the demo.

## What happens next

Checks run on the pull request. After that the maintainer tries your component and reads its code. You get a yes, or a no with the reason. A yes goes live within minutes.

Want your component changed or taken down later? Open a pull request or an issue.
