# Mottl

React components your coding agent can add from one pasted prompt. Built for React 19 and Tailwind CSS 4, with almost no animation libraries: only ten buttons use one, [GSAP](https://gsap.com/). Three carousels are real 3D scenes and use [Three.js](https://threejs.org/), which loads only when one of them comes near the screen.

**[See them live](https://mottl.js.org/)**

<a href="https://mottl.js.org/">
  <picture>
    <source media="(prefers-reduced-motion: reduce)" srcset="site/public/preview.png">
    <img src=".github/mottl.webp" width="100%" alt="A tour of the Mottl home page: photos that unfold, a star that bursts into dots, a flight past the components, an app that puts itself together, and a card you can smash">
  </picture>
</a>

## Give one to your coding agent

1. Open the [site](https://mottl.js.org/) and find a component you like.
2. Press **Copy prompt**.
3. Paste it into your agent and say where it should go.

The prompt carries every file, the colours and the steps, so your agent has nothing to look up. To do it by hand, press **Get code** instead.

### With the shadcn command

In a project that uses [shadcn/ui](https://ui.shadcn.com/docs/installation), one command does it:

```sh
npx shadcn@latest add https://mottl.js.org/r/hold-button.json
```

Every component's page has its own command. It adds the component, the files it needs and only the colour names you don't have yet, so your theme stays as it is. A few share a name with shadcn's own, such as `button` and `dialog`. If you have that file already, it asks before it replaces it.

### For agents

[mottl.js.org/llms.txt](https://mottl.js.org/llms.txt) lists every component. Each has a text file with its steps and full code, such as [hold-button.md](https://mottl.js.org/buttons/hold-button.md). You can also just say: "Add the Hold button from https://mottl.js.org/llms.txt to this project."

## Packages

| Package | Components |
| --- | --- |
| [Mobile](mobile-components) | 16 components: six tab bars, six kinds of pull to refresh, two payment success screens, Press menu and Amount pad |
| [Buttons](buttons) | 39 components, among them Snap, Flame, Freeze, Tea, Jelly, Plane, Glass, Receipt, Zip and Shred |
| [Inputs](inputs) | 21 components, among them Ink switch, Card details, Date range, Signature, File drop, Code field, Select, Switch and Glass slider |
| [Cards and carousels](cards-carousels) | 26 cards and carousels, among them Foil pack, Storm card, Coaster, Slinky, Juggle, Cube wall, Magazine, Pricing and Profile |
| [Charts and data](charts-data) | Line chart, Live line, Bar chart, Forecast, Donut, Day clock, Activity calendar, Ranking, Bubbles, Money flow, Number tile, Goal rings, Gauge, Funnel, Treemap, Table, Board, Schedule |
| [Loaders](loaders) | 16 loading animations: nine for buttons, switches, fields, cards and text, among them Word ghosts, Flat button and Uncurl, and seven to look at |
| [Menus and pop-ups](menus-popups) | 11 components, among them Command search, Dropdown, Site menu, Glass tabs, Dock, Dialog, Toast and Cookie notice |
| [Avatars](avatars) | Four sets of living profile pictures: Doodle, Slot, Engraved and Noodle. The same name always gets the same face |
| [Empty states](empty-states) | Nine moving pictures for when there is nothing to show, among them Falling word, Loose signal and Domino bars |
| [Illustrations](illustrations) | Two pictures you can touch: Stepwell, where you move the sun, and Dust moth |
| [Chat](chat) | Ten parts for chats between people: Honest typing, Last drop, Tied reply, Carbon copy, Squeeze note, Heavy stamp, Waiting pile, Bounced back, Send later and Queue poll |
| [Agentic](agentic-components) | 23 components for AI agents, among them Voice pill, Agent island, Approval, Plan and Tool call |

They use the same colour names as shadcn, so they take on a theme you already have. Each works from the keyboard and respects the reduced motion setting.

## Send in your own

Made a component people should have? [Send it in](CONTRIBUTING.md). If it goes in, it goes live with your name on it, and you join the contributors.

## Run it

```sh
cd site
npm install
npm run dev
```

Only `site` needs an install. It imports the packages straight from their folders. The build writes every package and component as its own page, with its text in the HTML, plus `sitemap.xml` and `llms.txt` (see `site/pages.mjs`). A new component needs a line in `site/src/called.ts` with the plain name people search for.

Each push to `main` builds the site and puts it on GitHub Pages.

## Security

Please report holes in private. [SECURITY.md](SECURITY.md) says how, and how the site is kept safe.

## Licence

The code is under the [MIT licence](LICENSE). The sample photos are from Unsplash and keep the [Unsplash licence](https://unsplash.com/license), with every photographer named in the [photo credits](cards-carousels/src/photos/CREDITS.md). GSAP is not part of this repository. Ten buttons install it from npm, under [its own licence](https://gsap.com/community/standard-license/): free, also in paid work, but not for building a visual animation tool that competes with Webflow. The fonts are Funnel Display, Hanken Grotesk and Geist Mono. They come with the site and keep the SIL Open Font License.
