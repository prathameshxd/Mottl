import type { ComponentType } from "react"

import honestTypingSrc from "@/registry/chat/ui/honest-typing.tsx?raw"
import lastDropSrc from "@/registry/chat/ui/last-drop.tsx?raw"
import tiedReplySrc from "@/registry/chat/ui/tied-reply.tsx?raw"
import carbonCopySrc from "@/registry/chat/ui/carbon-copy.tsx?raw"
import squeezeNoteSrc from "@/registry/chat/ui/squeeze-note.tsx?raw"
import heavyStampSrc from "@/registry/chat/ui/heavy-stamp.tsx?raw"
import waitingPileSrc from "@/registry/chat/ui/waiting-pile.tsx?raw"
import bouncedBackSrc from "@/registry/chat/ui/bounced-back.tsx?raw"
import sendLaterSrc from "@/registry/chat/ui/send-later.tsx?raw"
import queuePollSrc from "@/registry/chat/ui/queue-poll.tsx?raw"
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

const installed = (src: string) => src.replace(/@\/registry\/[\w-]+\/ui\//g, "@/components/ui/").replace(/@\/registry\/[\w-]+\/hooks\//g, "@/hooks/")

export const items: CatalogItem[] = [
  { id: "honest-typing", name: "Honest typing", text: "The typing bubble has a dot for every letter. It grows as they write, shrinks when they delete, and turns into the message. Only the length of each word is sent, never the words.", src: installed(honestTypingSrc), span: "lg:col-span-6", Demo: Demo.HonestTypingDemo },
  { id: "last-drop", name: "Last drop", text: "A sent message hangs on to the send button by a thread that gets thinner. Until it tears, one tap pulls the message back into the field.", src: installed(lastDropSrc), span: "lg:col-span-6", Demo: Demo.LastDropDemo },
  { id: "tied-reply", name: "Tied reply", text: "A string runs from a reply to the message it answers, behind everything said in between. Tug at the knot, and you are at the other end.", src: installed(tiedReplySrc), span: "lg:col-span-6", Demo: Demo.TiedReplyDemo },
  { id: "carbon-copy", name: "Carbon copy", text: "For edited messages. Slide one aside, and what it said before is underneath, with the changed words struck out.", src: installed(carbonCopySrc), span: "lg:col-span-6", Demo: Demo.CarbonCopyDemo },
  { id: "squeeze-note", name: "Squeeze note", text: "A voice note as long as it takes to hear it. Squeeze its end and it plays faster, pull it out and it takes its time.", src: installed(squeezeNoteSrc), span: "lg:col-span-6", Demo: Demo.SqueezeNoteDemo },
  { id: "heavy-stamp", name: "Heavy stamp", text: "A reaction with a weight. A tap leaves a faint mark. Hold the word, and it lands so hard that the messages around it jump.", src: installed(heavyStampSrc), span: "lg:col-span-6", Demo: Demo.HeavyStampDemo },
  { id: "waiting-pile", name: "Waiting pile", text: "New messages don’t pull you away from what you read. They land on a pile, each as long as it is, and one that names you is in colour. Press it to go to the first.", src: installed(waitingPileSrc), span: "lg:col-span-6", Demo: Demo.WaitingPileDemo },
  { id: "bounced-back", name: "Bounced back", text: "A message that can’t get through comes back down and lands on one corner, empty. Flick it up to try again. It fills up on its way.", src: installed(bouncedBackSrc), span: "lg:col-span-6", Demo: Demo.BouncedBackDemo },
  { id: "send-later", name: "Send later", text: "Tap the send button to send now, or pull it to the left to send later. The further you pull, the later it goes.", src: installed(sendLaterSrc), span: "lg:col-span-6", Demo: Demo.SendLaterDemo },
  { id: "queue-poll", name: "Queue poll", text: "A poll where people queue behind what they want, so you see who wants what. Change your mind, and you hop over.", src: installed(queuePollSrc), span: "lg:col-span-6", Demo: Demo.QueuePollDemo },
]
