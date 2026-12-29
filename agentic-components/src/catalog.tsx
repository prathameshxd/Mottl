import sheetSrc from "@/registry/agentic/ui/agent-sheet.tsx?raw"
import approvalSrc from "@/registry/agentic/ui/approval.tsx?raw"
import planSrc from "@/registry/agentic/ui/plan.tsx?raw"
import promptSrc from "@/registry/agentic/ui/prompt-box.tsx?raw"
import dotSrc from "@/registry/agentic/ui/dot-field.tsx?raw"
import markSrc from "@/registry/agentic/ui/status-mark.tsx?raw"
import replySrc from "@/registry/agentic/ui/streaming-reply.tsx?raw"
import thinkingSrc from "@/registry/agentic/ui/thinking.tsx?raw"
import toolSrc from "@/registry/agentic/ui/tool-call.tsx?raw"
import voiceSrc from "@/registry/agentic/ui/voice-button.tsx?raw"
import contextmeterSrc from "@/registry/agentic/ui/context-meter.tsx?raw"
import crewSrc from "@/registry/agentic/ui/crew.tsx?raw"
import dottextSrc from "@/registry/agentic/ui/dot-text.tsx?raw"
import imagerevealSrc from "@/registry/agentic/ui/image-reveal.tsx?raw"
import questionSrc from "@/registry/agentic/ui/question.tsx?raw"
import rewindSrc from "@/registry/agentic/ui/rewind.tsx?raw"
import slidetoapproveSrc from "@/registry/agentic/ui/slide-to-approve.tsx?raw"
import voicepillSrc from "@/registry/agentic/ui/voice-pill.tsx?raw"
import agentislandSrc from "@/registry/agentic/ui/agent-island.tsx?raw"
import plusmenuSrc from "@/registry/agentic/ui/plus-menu.tsx?raw"
import effortswitchSrc from "@/registry/agentic/ui/effort-switch.tsx?raw"
import updatestackSrc from "@/registry/agentic/ui/update-stack.tsx?raw"
import morphSrc from "@/registry/agentic/ui/morph.tsx?raw"
import * as Demo from "./demos"

/** Every component with its demo and source, for the website. */
export const items = [
  { id: "voice-pill", name: "Voice pill", text: "Tap to open it. The shape springs wide, your words appear as you speak, and the sound travels out from the middle.", Demo: Demo.VoicePillDemo, src: voicepillSrc, span: "lg:col-span-7" },
  { id: "agent-island", name: "Agent island", text: "Keeps work in sight anywhere in your app. Tap to see every step, tap away to fold it back.", Demo: Demo.AgentIslandDemo, src: agentislandSrc, span: "lg:col-span-5" },
  { id: "plus-menu", name: "Plus menu", text: "A round button that grows into its own menu. Each action pops in just after the last.", Demo: Demo.PlusMenuDemo, src: plusmenuSrc, span: "lg:col-span-6" },
  { id: "effort-switch", name: "Effort switch", text: "Tap or drag to choose how hard the agent thinks. The thumb stretches as it travels.", Demo: Demo.EffortSwitchDemo, src: effortswitchSrc, span: "lg:col-span-6" },
  { id: "update-stack", name: "Update stack", text: "Updates pile up neatly. Tap to fan them out, swipe one to clear it.", Demo: Demo.UpdateStackDemo, src: updatestackSrc, span: "lg:col-span-7" },
  { id: "morph", name: "Morph", text: "The spring behind the pill, the island and the menu, ready for shapes of your own.", Demo: Demo.MorphDemo, src: morphSrc, span: "lg:col-span-5" },
  { id: "dot-field", name: "Dot field", text: "The agent’s presence, at any size. It swirls while thinking, follows a voice, ripples when it needs you, and leans towards your pointer.", Demo: Demo.DotFieldDemo, src: dotSrc, span: "lg:col-span-12" },
  { id: "approval", name: "Approval", text: "The whole card lights up until you decide, then folds into a one-line record. Anything permanent needs a hold or a second press.", Demo: Demo.ApprovalDemo, src: approvalSrc, span: "lg:col-span-12" },
  { id: "crew", name: "Crew", text: "Several agents at once, each with a dot face drawn from its name. The one that needs you is the only one in colour.", Demo: Demo.CrewDemo, src: crewSrc, span: "lg:col-span-12" },
  { id: "slide-to-approve", name: "Slide to approve", text: "For payments and other big steps. Tapping does nothing: the handle has to travel, and dots fill in behind it.", Demo: Demo.SlideToApproveDemo, src: slidetoapproveSrc, span: "lg:col-span-5" },
  { id: "question", name: "Question", text: "The agent asks, you tap, or press a number key. There’s room for an answer of your own.", Demo: Demo.QuestionDemo, src: questionSrc, span: "lg:col-span-7" },
  { id: "image-reveal", name: "Image reveal", text: "Pictures arrive as coarse dots, sharpen, then become themselves. Waiting becomes the best part.", Demo: Demo.ImageRevealDemo, src: imagerevealSrc, span: "lg:col-span-12" },
  { id: "voice-button", name: "Voice button", text: "The dots rise with the speaker’s voice, so people can see that they are being heard.", Demo: Demo.VoiceButtonDemo, src: voiceSrc, span: "lg:col-span-5" },
  { id: "prompt-box", name: "Prompt box", text: "Grows with the message, takes files by button, paste or drop, and turns send into stop while the agent works.", Demo: Demo.PromptBoxDemo, src: promptSrc, span: "lg:col-span-7" },
  { id: "tool-call", name: "Tool call", text: "A row for each action. Dots run from what it’s doing to where the result will land.", Demo: Demo.ToolCallDemo, src: toolSrc, span: "lg:col-span-7" },
  { id: "status-mark", name: "Status mark", text: "A display of 25 dots with five pictures. The dots never move, they light up.", Demo: Demo.StatusMarkDemo, src: markSrc, span: "lg:col-span-5" },
  { id: "rewind", name: "Rewind", text: "Drag back through a run, see what happened at each moment, and return to any of them.", Demo: Demo.RewindDemo, src: rewindSrc, span: "lg:col-span-7" },
  { id: "context-meter", name: "Context meter", text: "How full the agent’s memory is, and with what. It turns blue when it’s time to make room.", Demo: Demo.ContextMeterDemo, src: contextmeterSrc, span: "lg:col-span-5" },
  { id: "plan", name: "Plan", text: "The steps ahead and the one happening now. The dot track fills one stretch per step.", Demo: Demo.PlanDemo, src: planSrc, span: "lg:col-span-6" },
  { id: "streaming-reply", name: "Streaming reply", text: "Words settle in as they arrive. Copy and retry appear once the reply is complete.", Demo: Demo.StreamingReplyDemo, src: replySrc, span: "lg:col-span-6" },
  { id: "dot-text", name: "Dot text", text: "A display for words, times and numbers. Long messages scroll by.", Demo: Demo.DotTextDemo, src: dottextSrc, span: "lg:col-span-12" },
  { id: "thinking", name: "Thinking", text: "One quiet line while the agent reasons. Open it to read how it got there.", Demo: Demo.ThinkingDemo, src: thinkingSrc, span: "lg:col-span-7" },
  { id: "agent-sheet", name: "Agent sheet", text: "Room for detail without leaving the conversation. It suits a thumb on phones and a pointer on PC.", Demo: Demo.AgentSheetDemo, src: sheetSrc, span: "lg:col-span-5" },
]
