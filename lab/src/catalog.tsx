import type { ComponentType } from "react"

import * as Demo from "./demos"

export interface CatalogItem {
  id: string
  name: string
  text: string
  /** The animation libraries it needs. */
  uses: string[]
  /** Takes half the row on a wide screen. */
  half?: boolean
  Demo: ComponentType
}

export const items: CatalogItem[] = [
  { id: "holo-card", name: "Holo card", text: "A trading card with a real room inside. What lives there reaches out over the edge. Tilt it, or flick it to see the back.", uses: ["Three.js"], Demo: Demo.HoloCardDemo },
  { id: "unbox-card", name: "Unbox card", text: "Tap the box and it falls open like a flower. The product floats up and the facts are printed inside.", uses: ["Three.js"], Demo: Demo.UnboxCardDemo },
  { id: "cloth-ticket", name: "Cloth ticket", text: "A ticket made of real cloth. Take the stub in your hand and rip it off, thread by thread.", uses: ["Three.js"], Demo: Demo.ClothTicketDemo },
  { id: "liquid-text", name: "Liquid text", text: "A headline of liquid metal. It drips, it follows your finger, and it closes up again when you poke a hole in it.", uses: ["Three.js"], Demo: Demo.LiquidTextDemo },
  { id: "crumble-text", name: "Crumble text", text: "Poke a letter and it breaks into rubble. Leave it alone and it puts itself back together.", uses: ["Three.js", "Rapier"], Demo: Demo.CrumbleTextDemo },
  { id: "ribbon-carousel", name: "Ribbon", text: "All the pictures are printed on one ribbon that winds through the room. Pull it and it runs.", uses: ["Three.js"], Demo: Demo.RibbonCarouselDemo },
  { id: "pillow-carousel", name: "Pillows", text: "Pictures on fat cushions. Push the row and they squash into each other. Poke the one in front.", uses: ["Three.js"], Demo: Demo.PillowCarouselDemo },
  { id: "shatter-carousel", name: "Shatter", text: "The picture bursts from where you touch it, and the next one puts itself together. Pull slowly to hold the pieces in the air.", uses: ["Three.js"], Demo: Demo.ShatterCarouselDemo },
  { id: "cube-carousel", name: "Cube wall", text: "150 cubes with a different picture on every side. They turn in a wave that starts at your finger.", uses: ["Three.js"], Demo: Demo.CubeCarouselDemo },
  { id: "domino-loader", name: "Domino loader", text: "A ring that never stops falling, because the first ones stand up again in time.", uses: ["Three.js"], half: true, Demo: Demo.DominoLoaderDemo },
  { id: "twist-loader", name: "Twist loader", text: "27 pieces that keep twisting, one layer after another.", uses: ["Three.js"], half: true, Demo: Demo.TwistLoaderDemo },
  { id: "stairs-loader", name: "Stairs loader", text: "A ball on its way down a staircase without an end.", uses: ["Three.js"], half: true, Demo: Demo.StairsLoaderDemo },
  { id: "mercury-loader", name: "Mercury loader", text: "Drops of liquid metal that run together and tear apart.", uses: ["Three.js"], half: true, Demo: Demo.MercuryLoaderDemo },
  { id: "jelly-loader", name: "Jelly loader", text: "A cube of jelly that hops in a square and wobbles when it lands.", uses: ["Three.js"], half: true, Demo: Demo.JellyLoaderDemo },
  { id: "fill-loader", name: "Fill loader", text: "Shows real progress. The liquid sloshes whenever the number jumps.", uses: ["Three.js"], half: true, Demo: Demo.FillLoaderDemo },
  { id: "glass-tabs", name: "Glass tabs", text: "One piece of glass slides over the words. Pull it slowly and watch them bend.", uses: ["Three.js"], Demo: Demo.GlassTabsDemo },
  { id: "glass-switch", name: "Glass switch", text: "A glass pebble in a groove. Turn it on and it lights up from inside.", uses: ["Three.js"], half: true, Demo: Demo.GlassSwitchDemo },
  { id: "glass-slider", name: "Glass slider", text: "A loupe on a printed scale. It shows the exact number, and stretches when you throw it.", uses: ["Three.js"], half: true, Demo: Demo.GlassSliderDemo },
  { id: "take-apart", name: "Take apart", text: "A product you can turn around and pull into its parts. Tap a part and it steps out and tells you what it does.", uses: ["Three.js"], Demo: Demo.TakeApartDemo },
  { id: "basket", name: "Basket", text: "Add something and it falls in and piles up. Take it out with your hand, or with the minus.", uses: ["Three.js", "Rapier"], Demo: Demo.BasketDemo },
  { id: "balloon-text", name: "Balloon text", text: "Any words, blown up in foil. Push them around, or tap one to let its air out.", uses: ["Three.js", "Rapier"], Demo: Demo.BalloonTextDemo },
]
