import type { ComponentType } from "react"

import cardDetailsSrc from "@/registry/inputs/ui/card-details.tsx?raw"
import dateRangeSrc from "@/registry/inputs/ui/date-range.tsx?raw"
import priceRangeSrc from "@/registry/inputs/ui/price-range.tsx?raw"
import fileDropSrc from "@/registry/inputs/ui/file-drop.tsx?raw"
import stepFormSrc from "@/registry/inputs/ui/step-form.tsx?raw"
import codeFieldSrc from "@/registry/inputs/ui/code-field.tsx?raw"
import passwordFieldSrc from "@/registry/inputs/ui/password-field.tsx?raw"
import textFieldSrc from "@/registry/inputs/ui/text-field.tsx?raw"
import selectSrc from "@/registry/inputs/ui/select.tsx?raw"
import tagPickerSrc from "@/registry/inputs/ui/tag-picker.tsx?raw"
import starRatingSrc from "@/registry/inputs/ui/star-rating.tsx?raw"
import timeSlotsSrc from "@/registry/inputs/ui/time-slots.tsx?raw"
import choiceCardsSrc from "@/registry/inputs/ui/choice-cards.tsx?raw"
import sliderSrc from "@/registry/inputs/ui/slider.tsx?raw"
import switchSrc from "@/registry/inputs/ui/switch.tsx?raw"
import textAreaSrc from "@/registry/inputs/ui/text-area.tsx?raw"
import signatureSrc from "@/registry/inputs/ui/signature.tsx?raw"
import checkboxSrc from "@/registry/inputs/ui/checkbox.tsx?raw"
import glassSliderSrc from "@/registry/inputs/ui/glass-slider.tsx?raw"
import glassSwitchSrc from "@/registry/inputs/ui/glass-switch.tsx?raw"
import inkSwitchSrc from "@/registry/inputs/ui/ink-switch.tsx?raw"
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
  { id: "card-details", name: "Card details", text: "A bank card that fills in as you type, and turns over when you reach the security code.", src: installed(cardDetailsSrc), span: "lg:col-span-5", Demo: Demo.CardDetailsDemo },
  { id: "date-range", name: "Date range", text: "The band between two dates stretches as you drag it. Two taps work too.", src: installed(dateRangeSrc), span: "lg:col-span-7", Demo: Demo.DateRangeDemo },
  { id: "ink-switch", name: "Ink switch", text: "Light and dark, by a drop of ink. It falls into the page and billows until all of it is dark. Press again and it is drawn back up.", src: installed(inkSwitchSrc), span: "lg:col-span-12", Demo: Demo.InkSwitchDemo },
  { id: "price-range", name: "Price range", text: "Two handles under a hill of dots. Whatever falls outside the range shrinks away.", src: installed(priceRangeSrc), span: "lg:col-span-12", Demo: Demo.PriceRangeDemo },
  { id: "file-drop", name: "File drop", text: "Files land in a tray as a loose stack of paper, and their colour rises as they upload.", src: installed(fileDropSrc), span: "lg:col-span-6", Demo: Demo.FileDropDemo },
  { id: "step-form", name: "Step form", text: "One question at a time. Each answer folds into a line you can open again.", src: installed(stepFormSrc), span: "lg:col-span-6", Demo: Demo.StepFormDemo },
  { id: "code-field", name: "Code field", text: "Paste a code and it’s dealt out like cards. When it’s right, the boxes join into a tick.", src: installed(codeFieldSrc), span: "lg:col-span-6", Demo: Demo.CodeFieldDemo },
  { id: "password-field", name: "Password field", text: "A lock, cut open. Every rule you meet lifts one pin into line, until it turns.", src: installed(passwordFieldSrc), span: "lg:col-span-6", Demo: Demo.PasswordFieldDemo },
  { id: "text-field", name: "Text field", text: "The label moves up into the border, and an error writes itself over the hint.", src: installed(textFieldSrc), span: "lg:col-span-6", Demo: Demo.TextFieldDemo },
  { id: "select", name: "Select", text: "The field itself opens into the list, and your choice travels up into its place.", src: installed(selectSrc), span: "lg:col-span-6", Demo: Demo.SelectDemo },
  { id: "tag-picker", name: "Tag picker", text: "Tags lie loose under the field. Pick one and it flies in while the rest close the gap.", src: installed(tagPickerSrc), span: "lg:col-span-7", Demo: Demo.TagPickerDemo },
  { id: "star-rating", name: "Star rating", text: "Stars rise under your finger in a wave, halves included. The last one takes a bow.", src: installed(starRatingSrc), span: "lg:col-span-5", Demo: Demo.StarRatingDemo },
  { id: "time-slots", name: "Time slots", text: "A row for every hour. Times that are taken fold flat, so only what’s free takes up room.", src: installed(timeSlotsSrc), span: "lg:col-span-5", Demo: Demo.TimeSlotsDemo },
  { id: "choice-cards", name: "Choice cards", text: "One solid block slides between options, and words change colour exactly where it passes.", src: installed(choiceCardsSrc), span: "lg:col-span-7", Demo: Demo.ChoiceCardsDemo },
  { id: "slider", name: "Slider", text: "A scale of thin lines that rise in a wave around your finger and swing to a stop.", src: installed(sliderSrc), span: "lg:col-span-12", Demo: Demo.SliderDemo },
  { id: "switch", name: "Switch", text: "Three with real weight: stretchy rubber, day into night, and a rocker with a lamp.", src: installed(switchSrc), span: "lg:col-span-5", Demo: Demo.SwitchDemo },
  { id: "text-area", name: "Text area", text: "Grows as you write. A ring of dots fills up, and anything past the limit is marked.", src: installed(textAreaSrc), span: "lg:col-span-7", Demo: Demo.TextAreaDemo },
  { id: "glass-slider", name: "Glass slider", text: "A loupe on a printed scale. It shows the exact number, and stretches when you throw it.", src: installed(glassSliderSrc), span: "lg:col-span-7", Demo: Demo.GlassSliderDemo },
  { id: "glass-switch", name: "Glass switch", text: "A glass pebble in a groove. Turn it on and it lights up from inside.", src: installed(glassSwitchSrc), span: "lg:col-span-5", Demo: Demo.GlassSwitchDemo },
  { id: "signature", name: "Signature", text: "Sign with a finger or a mouse. The ink thins as you speed up. You can also type it.", src: installed(signatureSrc), span: "lg:col-span-7", Demo: Demo.SignatureDemo },
  { id: "checkbox", name: "Checkbox", text: "The tick is drawn in ink, a little past the edge, and the pen carries on through the text.", src: installed(checkboxSrc), span: "lg:col-span-5", Demo: Demo.CheckboxDemo },
]
