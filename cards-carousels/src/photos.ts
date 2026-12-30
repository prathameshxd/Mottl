/**
 * Sample photos from Unsplash. Their licence allows free use, changes and sharing
 * without credit. Each photographer is credited anyway. Titles and text are ours.
 * https://unsplash.com/license
 */
import shadowPlay from "./photos/shadow-play.webp"
import noonStairs from "./photos/noon-stairs.webp"
import onePomegranate from "./photos/one-pomegranate.webp"
import redWall from "./photos/red-wall.webp"
import smallInTheFrame from "./photos/small-in-the-frame.webp"
import darkOranges from "./photos/dark-oranges.webp"
import wideStripes from "./photos/wide-stripes.webp"
import tomatoesUncut from "./photos/tomatoes-uncut.webp"
import whiteCircle from "./photos/white-circle.webp"
import yellowKnit from "./photos/yellow-knit.webp"
import longCoat from "./photos/long-coat.webp"
import warmSpiral from "./photos/warm-spiral.webp"
import greenSatin from "./photos/green-satin.webp"
import lateGrapes from "./photos/late-grapes.webp"
import brownWall from "./photos/brown-wall.webp"
import blurredStep from "./photos/blurred-step.webp"
import blueStairs from "./photos/blue-stairs.webp"
import duneLine from "./photos/dune-line.webp"
import flamingo from "./photos/flamingo.webp"
import stillLake from "./photos/still-lake.webp"
import redFortress from "./photos/red-fortress.webp"
import oneSwimmer from "./photos/one-swimmer.webp"
import blackTulip from "./photos/black-tulip.webp"

export interface Photo {
  src: string
  title: string
  text: string
  read: string
  long: string
  /** The photographer. */
  by: string
  /** Its page on Unsplash. */
  link: string
  /** The part to keep in view when it is cropped. */
  focus: string
}

const all = {
  "shadow-play": { src: shadowPlay, title: "Shadow play", text: "Hands up, eyes shut, four in the afternoon.", read: "4 min read", long: "", by: "Dominik kielbasa", link: "https://unsplash.com/photos/woman-in-black-blazer-and-pearls-ssnCzNayHC4", focus: "50% 60%" },
  "noon-stairs": { src: noonStairs, title: "Noon stairs", text: "One hard shadow does all the drawing.", read: "6 min read", long: "", by: "Eduardo Gorghetto", link: "https://unsplash.com/photos/white-architectural-structure-with-stairs-and-blue-sky-Y9uYq6aDHAU", focus: "center" },
  "one-pomegranate": { src: onePomegranate, title: "One pomegranate", text: "A still life with almost nothing in it.", read: "3 min read", long: "", by: "Mykola Kolya Korzh", link: "https://unsplash.com/photos/red-apple-fruit-on-clear-glass-vase-WWeOJfeH00U", focus: "50% 80%" },
  "red-wall": { src: redWall, title: "Red wall", text: "A black suit and one colour.", read: "5 min read", long: "Pick one colour and let it fill the frame. The suit goes quiet, the shadow turns into a second figure, and there is nowhere else to look.", by: "Nicolas Ladino Silva", link: "https://unsplash.com/photos/man-in-black-suit-and-sunglasses-holds-a-bag-etgBglCmpg8", focus: "50% 25%" },
  "small-in-the-frame": { src: smallInTheFrame, title: "Small in the frame", text: "A lot of wall, a little person.", read: "7 min read", long: "Step back until the building stops being a background. The person is only a few pixels tall here, and still the first thing you find.", by: "Leo Manjarrez", link: "https://unsplash.com/photos/woman-standing-in-front-of-white-building--vygi0Cvz_c", focus: "50% 100%" },
  "dark-oranges": { src: darkOranges, title: "Dark oranges", text: "Fruit, lit like a painting.", read: "4 min read", long: "One window, one bowl, and everything else left in the dark. The drops of water catch the light and do the rest.", by: "Jasper Gribble", link: "https://unsplash.com/photos/a-bowl-of-oranges-and-avocados-on-a-table-O16nxcK44ac", focus: "50% 60%" },
  "wide-stripes": { src: wideStripes, title: "Wide stripes", text: "", read: "", long: "", by: "Ahmed Carter", link: "https://unsplash.com/photos/posing-woman-in-white-sleeveless-top-tiWcNvpQF4E", focus: "center" },
  "tomatoes-uncut": { src: tomatoesUncut, title: "Tomatoes, uncut", text: "", read: "", long: "", by: "Kate Laine", link: "https://unsplash.com/photos/a-plate-of-tomatoes-and-a-knife-on-a-table-VeBWHbC27Kk", focus: "center" },
  "white-circle": { src: whiteCircle, title: "White circle", text: "", read: "", long: "", by: "Dynamic Wang", link: "https://unsplash.com/photos/a-woman-standing-in-a-white-circle-with-her-back-to-the-camera-QPBjyyNk_4w", focus: "center" },
  "yellow-knit": { src: yellowKnit, title: "Yellow knit", text: "", read: "", long: "", by: "GN Group", link: "https://unsplash.com/photos/back-of-mans-head-wearing-a-yellow-sweater-1FvgDPKNOUw", focus: "center" },
  "long-coat": { src: longCoat, title: "Long coat", text: "", read: "", long: "", by: "Onur Senay", link: "https://unsplash.com/photos/a-woman-in-a-long-coat-Qy8IEssqkYU", focus: "center" },
  "warm-spiral": { src: warmSpiral, title: "Warm spiral", text: "Wood that moves like water.", read: "", long: "", by: "Declan Sun", link: "https://unsplash.com/photos/modern-spiral-staircase-with-warm-wood-accents-ZavISko7NyY", focus: "center" },
  "green-satin": { src: greenSatin, title: "Green satin", text: "Two lights, two colours, one apple.", read: "", long: "", by: "Igor Rand", link: "https://unsplash.com/photos/a-woman-in-a-green-dress-holding-an-apple--vwhsEcOYD8", focus: "50% 30%" },
  "late-grapes": { src: lateGrapes, title: "Late grapes", text: "The last warm light of the day.", read: "", long: "", by: "Nastia Petruk", link: "https://unsplash.com/photos/grapes-in-a-vase-with-two-apples-YKDBj-ewtJk", focus: "40% 50%" },
  "brown-wall": { src: brownWall, title: "Brown wall", text: "White linen against rust.", read: "", long: "", by: "Ron McClenny", link: "https://unsplash.com/photos/woman-in-white-long-sleeve-shirt-and-white-pants-standing-beside-brown-wall-UpL2_sNSgHg", focus: "42% 40%" },
  "blurred-step": { src: blurredStep, title: "Blurred step", text: "Half a second is a long time.", read: "", long: "", by: "Karsten Winegeart", link: "https://unsplash.com/photos/man-in-motion-with-blurred-limbs-against-white-background-1_CTzm6i1a8", focus: "55% 20%" },
  "blue-stairs": { src: blueStairs, title: "Blue stairs", text: "", read: "", long: "", by: "Anthony DEVEL", link: "https://unsplash.com/photos/a-blue-room-with-stairs-and-a-door-aDP_RyloUW8", focus: "center" },
  "dune-line": { src: duneLine, title: "Dune line", text: "", read: "", long: "", by: "Alexander Psiuk", link: "https://unsplash.com/photos/curving-sand-dunes-are-cast-with-shadow-and-light-jFBGkC4aye8", focus: "center" },
  "flamingo": { src: flamingo, title: "Flamingo", text: "", read: "", long: "", by: "Robin Teng", link: "https://unsplash.com/photos/a-pink-flamingo-swimming-in-a-body-of-water-KjRq3Ue3n_A", focus: "50% 50%" },
  "still-lake": { src: stillLake, title: "Still lake", text: "", read: "", long: "", by: "Jonny Gios", link: "https://unsplash.com/photos/misty-lake-reflects-sunlit-mountains-at-dawn-cpAxb1E57zE", focus: "center" },
  "red-fortress": { src: redFortress, title: "Red fortress", text: "", read: "", long: "", by: "Lena Polishko", link: "https://unsplash.com/photos/a-pink-building-with-a-mountain-in-the-background-UYfVMKnrD9I", focus: "50% 60%" },
  "one-swimmer": { src: oneSwimmer, title: "One swimmer", text: "", read: "", long: "", by: "Jonny Clow", link: "https://unsplash.com/photos/aerial-photo-of-person-swimming-on-body-of-water-during-daytime-g0n0FLM3UTg", focus: "center" },
  "black-tulip": { src: blackTulip, title: "Black tulip", text: "", read: "", long: "", by: "insung yoon", link: "https://unsplash.com/photos/a-single-red-tulip-against-a-black-background-YfK_MjirDNs", focus: "center" },
} satisfies Record<string, Photo>

export type PhotoId = keyof typeof all
export const photo = (id: PhotoId): Photo => all[id]

/** Which photos each demo shows. */
export const photos = {
  card: ["shadow-play", "noon-stairs"],
  expand: ["red-wall", "small-in-the-frame", "dark-oranges"],
  coaster: ["wide-stripes", "flamingo", "red-wall", "yellow-knit", "tomatoes-uncut", "shadow-play", "black-tulip", "long-coat", "red-fortress"],
  slinky: ["green-satin", "flamingo", "blue-stairs", "dark-oranges", "white-circle", "wide-stripes"],
  juggle: ["shadow-play", "blue-stairs", "tomatoes-uncut", "yellow-knit", "noon-stairs", "flamingo", "long-coat"],
  spread: ["warm-spiral", "blurred-step", "green-satin", "late-grapes", "brown-wall"],
  projector: ["flamingo", "warm-spiral", "still-lake", "green-satin", "one-swimmer", "late-grapes"],
  billboard: ["one-swimmer", "red-fortress", "flamingo", "warm-spiral", "still-lake"],
  darkroom: ["shadow-play", "red-fortress", "white-circle", "wide-stripes", "one-pomegranate", "yellow-knit", "noon-stairs"],
  halftone: ["red-wall", "flamingo", "yellow-knit", "dark-oranges", "green-satin"],
  helix: ["red-fortress", "long-coat", "flamingo", "blue-stairs", "tomatoes-uncut", "red-wall", "dune-line", "wide-stripes", "small-in-the-frame"],
  cubes: ["shadow-play", "white-circle", "flamingo", "red-wall", "small-in-the-frame", "long-coat"],
  pillows: ["wide-stripes", "red-wall", "red-fortress", "yellow-knit", "blue-stairs", "shadow-play", "dark-oranges"],
  ribbon: ["flamingo", "warm-spiral", "blurred-step", "one-swimmer", "late-grapes", "still-lake"],
  shatter: ["green-satin", "tomatoes-uncut", "brown-wall", "warm-spiral", "black-tulip"],
} satisfies Record<string, PhotoId[]>
