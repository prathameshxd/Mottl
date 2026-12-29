import type { ComponentType } from "react"

import commandsearchSrc from "@/registry/menus/ui/command-search.tsx?raw"
import dropdownSrc from "@/registry/menus/ui/dropdown.tsx?raw"
import sitemenuSrc from "@/registry/menus/ui/site-menu.tsx?raw"
import ringmenuSrc from "@/registry/menus/ui/ring-menu.tsx?raw"
import foldertabsSrc from "@/registry/menus/ui/folder-tabs.tsx?raw"
import peekmenuSrc from "@/registry/menus/ui/peek-menu.tsx?raw"
import hangtagSrc from "@/registry/menus/ui/hang-tag.tsx?raw"
import dockSrc from "@/registry/menus/ui/dock.tsx?raw"
import sidebarSrc from "@/registry/menus/ui/sidebar.tsx?raw"
import dialogSrc from "@/registry/menus/ui/dialog.tsx?raw"
import toastSrc from "@/registry/menus/ui/toast.tsx?raw"
import tourSrc from "@/registry/menus/ui/tour.tsx?raw"
import contentsrailSrc from "@/registry/menus/ui/contents-rail.tsx?raw"
import cookienoticeSrc from "@/registry/menus/ui/cookie-notice.tsx?raw"
import * as Demo from "./demos"

export interface CatalogItem {
  id: string
  name: string
  text: string
  /** The source, with the paths people will have after installing. */
  src: string
  /** Suggested width in a 12 column grid. */
  span: string
  Demo: ComponentType
}

const installed = (src: string) => src.replaceAll("@/registry/menus/ui/", "@/components/ui/").replaceAll("@/registry/menus/hooks/", "@/hooks/")

export const items: CatalogItem[] = [
  { id: "command-search", name: "Command search", text: "Finds anything your app can do. It finishes your word, and rows slide into place as you type.", src: installed(commandsearchSrc), span: "lg:col-span-7", Demo: Demo.CommandSearchDemo },
  { id: "dropdown", name: "Dropdown", text: "Deeper levels open inside the same menu. The one surface resizes to fit each of them.", src: installed(dropdownSrc), span: "lg:col-span-5", Demo: Demo.DropdownDemo },
  { id: "site-menu", name: "Site menu", text: "One panel travels between the links and changes its shape to fit each one.", src: installed(sitemenuSrc), span: "lg:col-span-12", Demo: Demo.SiteMenuDemo },
  { id: "ring-menu", name: "Ring menu", text: "A right click menu in a circle. Press, flick towards a choice, let go.", src: installed(ringmenuSrc), span: "lg:col-span-5", Demo: Demo.RingMenuDemo },
  { id: "folder-tabs", name: "Folder tabs", text: "Real folders. The one you pick is pulled out of the pile and dropped on top.", src: installed(foldertabsSrc), span: "lg:col-span-7", Demo: Demo.FolderTabsDemo },
  { id: "peek-menu", name: "Peek menu", text: "The page steps back, then turns into whichever page you point at.", src: installed(peekmenuSrc), span: "lg:col-span-12", Demo: Demo.PeekMenuDemo },
  { id: "hang-tag", name: "Hang tag", text: "A tooltip on a string. It drops, swings, and gets knocked about by your pointer.", src: installed(hangtagSrc), span: "lg:col-span-5", Demo: Demo.HangTagDemo },
  { id: "dock", name: "Dock", text: "The shelf is soft. It swells under your pointer and carries the icons up with it.", src: installed(dockSrc), span: "lg:col-span-7", Demo: Demo.DockDemo },
  { id: "sidebar", name: "Sidebar", text: "The current page is cut out of the side, so it runs straight into the content.", src: installed(sidebarSrc), span: "lg:col-span-7", Demo: Demo.SidebarDemo },
  { id: "dialog", name: "Dialog", text: "The button becomes the dialog, then folds back into the button when you’re done.", src: installed(dialogSrc), span: "lg:col-span-5", Demo: Demo.DialogDemo },
  { id: "toast", name: "Toast", text: "Messages drip from the top edge, stick together, and pull apart when you reach for them.", src: installed(toastSrc), span: "lg:col-span-5", Demo: Demo.ToastDemo },
  { id: "tour", name: "Tour", text: "Shows people around. The spotlight stretches from one thing to the next.", src: installed(tourSrc), span: "lg:col-span-7", Demo: Demo.TourDemo },
  { id: "contents-rail", name: "Contents rail", text: "A table of contents like a ruler. Drag along it to read ahead.", src: installed(contentsrailSrc), span: "lg:col-span-7", Demo: Demo.ContentsRailDemo },
  { id: "cookie-notice", name: "Cookie notice", text: "Accept, and the cookie gets eaten. Turn a kind off, and its chips fall out.", src: installed(cookienoticeSrc), span: "lg:col-span-5", Demo: Demo.CookieNoticeDemo },
]
