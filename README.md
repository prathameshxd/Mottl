# Mottl

React components your coding agent can add from one pasted prompt. Built for React 19 and Tailwind CSS 4, with no animation library.

**[See them live](https://prathameshxd.github.io/Mottl/)**

![The Mottl home page](site/public/preview.png)

## Give one to your coding agent

1. Open the [site](https://prathameshxd.github.io/Mottl/) and find a component you like.
2. Press **Copy prompt**.
3. Paste it into your agent and say where it should go.

The prompt carries every file, the colours and the steps, so your agent has nothing to look up. To do it by hand, press **Get code** instead.

## Packages

| Package | Components |
| --- | --- |
| [Mobile](mobile-components) | Mini player, Wheel picker, Press menu, Level slider, Bottom sheet, Amount pad, Photo viewer, Day picker, Swipe row, Stretch header, Pull refresh, Tab bar, Notch bar, Split bar, Spotlight bar, Turn bar, Create bar, Paid dots, Paid receipt, Paid coin |
| [Buttons](buttons) | 30 components, among them Jelly, Plane, Glass, Receipt, Zip, Fingerprint and Shred |
| [Inputs](inputs) | 20 components, among them Card details, Date range, Colour picker, File drop, Code field, Select and Signature |
| [Cards and carousels](cards-carousels) | 32 cards and carousels, among them Product, Pricing, Profile, Event, Projector, Magazine and Spread |
| [Charts and data](charts-data) | Line chart, Live line, Bar chart, Forecast, Donut, Day clock, Activity calendar, Ranking, Bubbles, Money flow, Number tile, Goal rings, Gauge, Funnel, Treemap, Table, Board, Schedule |
| [Landing sections](landing-sections) | Sentence hero, Opening hero, Site header, Logo story, Feature board, Steps path, Crossed out, Pricing scale, Voices, Ask list, Ticket waitlist, Gather call, Tall footer |
| [Menus and pop-ups](menus-popups) | 14 components, among them Command search, Dropdown, Site menu, Dock, Sidebar, Dialog, Toast, Tour and Cookie notice |
| [Agentic](agentic-components) | 23 components for AI agents, among them Voice pill, Agent island, Approval, Plan and Tool call |

They use the same colour names as shadcn, so they take on a theme you already have. Each works from the keyboard and respects the reduced motion setting.

## Run it

```sh
cd site
npm install
npm run dev
```

Only `site` needs an install. It imports the packages straight from their folders. Each push to `main` builds the site and puts it on GitHub Pages.

## Licence

The code is under the [MIT licence](LICENSE). The sample photos are from Unsplash and keep the [Unsplash licence](https://unsplash.com/license), with every photographer named in the [photo credits](cards-carousels/src/photos/CREDITS.md). The landing sections add photos from Pexels under the [Pexels licence](https://www.pexels.com/license/), with their own [credits](landing-sections/src/photos/CREDITS.md). The fonts are Funnel Display, Hanken Grotesk and Geist Mono, plus Anton, Newsreader and Young Serif in the landing sections. They load from Google Fonts and keep their own licences.
