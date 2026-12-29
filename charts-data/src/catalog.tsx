import type { ComponentType } from "react"

import lineChartSrc from "@/registry/charts/ui/line-chart.tsx?raw"
import liveLineSrc from "@/registry/charts/ui/live-line.tsx?raw"
import barChartSrc from "@/registry/charts/ui/bar-chart.tsx?raw"
import forecastSrc from "@/registry/charts/ui/forecast.tsx?raw"
import donutSrc from "@/registry/charts/ui/donut.tsx?raw"
import dayClockSrc from "@/registry/charts/ui/day-clock.tsx?raw"
import activityCalendarSrc from "@/registry/charts/ui/activity-calendar.tsx?raw"
import rankingSrc from "@/registry/charts/ui/ranking.tsx?raw"
import bubblesSrc from "@/registry/charts/ui/bubbles.tsx?raw"
import moneyFlowSrc from "@/registry/charts/ui/money-flow.tsx?raw"
import numberTileSrc from "@/registry/charts/ui/number-tile.tsx?raw"
import goalRingsSrc from "@/registry/charts/ui/goal-rings.tsx?raw"
import gaugeSrc from "@/registry/charts/ui/gauge.tsx?raw"
import funnelSrc from "@/registry/charts/ui/funnel.tsx?raw"
import treemapSrc from "@/registry/charts/ui/treemap.tsx?raw"
import dataTableSrc from "@/registry/charts/ui/data-table.tsx?raw"
import boardSrc from "@/registry/charts/ui/board.tsx?raw"
import scheduleSrc from "@/registry/charts/ui/schedule.tsx?raw"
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

const installed = (src: string) => src.replaceAll("@/registry/charts/ui/", "@/components/ui/").replaceAll("@/registry/charts/hooks/", "@/hooks/")

export const items: CatalogItem[] = [
  { id: "line-chart", name: "Line chart", text: "Slide along the line and the big number follows. Press and drag to measure between two days.", src: installed(lineChartSrc), span: "lg:col-span-8", Demo: Demo.LineChartDemo },
  { id: "live-line", name: "Live line", text: "Readings flow in and never jump. The number rides on the end of the line.", src: installed(liveLineSrc), span: "lg:col-span-4", Demo: Demo.LiveLineDemo },
  { id: "bar-chart", name: "Bar chart", text: "Days pile up into weeks, and weeks into months. Every day keeps its own block.", src: installed(barChartSrc), span: "lg:col-span-6", Demo: Demo.BarChartDemo },
  { id: "forecast", name: "Forecast", text: "The line opens into a cloud of what could happen. Drag the goal to see your chances.", src: installed(forecastSrc), span: "lg:col-span-6", Demo: Demo.ForecastDemo },
  { id: "donut", name: "Donut", text: "Tap a slice and it opens into a whole ring of what is inside it.", src: installed(donutSrc), span: "lg:col-span-7", Demo: Demo.DonutDemo },
  { id: "day-clock", name: "Day clock", text: "The busy hours, laid out like the day itself. Turn the hand to read one.", src: installed(dayClockSrc), span: "lg:col-span-5", Demo: Demo.DayClockDemo },
  { id: "activity-calendar", name: "Activity calendar", text: "A year in dots. Busier days are bigger, and the field swells around your pointer.", src: installed(activityCalendarSrc), span: "lg:col-span-12", Demo: Demo.ActivityCalendarDemo },
  { id: "ranking", name: "Ranking", text: "Drag through time and the rows overtake each other. The one moving up lifts over the rest.", src: installed(rankingSrc), span: "lg:col-span-6", Demo: Demo.RankingDemo },
  { id: "bubbles", name: "Bubbles", text: "Amounts you can throw around. Sort them and they walk to their own corner.", src: installed(bubblesSrc), span: "lg:col-span-6", Demo: Demo.BubblesDemo },
  { id: "money-flow", name: "Money flow", text: "Follow an amount from where it came from to where it went. The dots are the money.", src: installed(moneyFlowSrc), span: "lg:col-span-12", Demo: Demo.MoneyFlowDemo },
  { id: "number-tile", name: "Number tile", text: "One number, how it changed, and a small dot graph you can run a finger over.", src: installed(numberTileSrc), span: "lg:col-span-12", Demo: Demo.NumberTileDemo },
  { id: "goal-rings", name: "Goal rings", text: "Tap a goal and its ring takes the room. Past the goal, the ring laps itself.", src: installed(goalRingsSrc), span: "lg:col-span-7", Demo: Demo.GoalRingsDemo },
  { id: "gauge", name: "Gauge", text: "A dial made of ticks. They stand up as the needle goes past, like grass in the wind.", src: installed(gaugeSrc), span: "lg:col-span-5", Demo: Demo.GaugeDemo },
  { id: "funnel", name: "Funnel", text: "People pour in on the left. The ones who leave drip out between two steps.", src: installed(funnelSrc), span: "lg:col-span-6", Demo: Demo.FunnelDemo },
  { id: "treemap", name: "Treemap", text: "Everything at once, by size. Tap a colour and it grows until it is the whole map.", src: installed(treemapSrc), span: "lg:col-span-6", Demo: Demo.TreemapDemo },
  { id: "data-table", name: "Table", text: "Sort it and every row travels to its new place. Drag down the boxes to select many.", src: installed(dataTableSrc), span: "lg:col-span-12", Demo: Demo.DataTableDemo },
  { id: "board", name: "Board", text: "Cards with weight. They swing as you carry them, and the others step aside.", src: installed(boardSrc), span: "lg:col-span-12", Demo: Demo.BoardDemo },
  { id: "schedule", name: "Schedule", text: "A plan you can pull around. Move a bar or stretch either end, and it clicks into a day.", src: installed(scheduleSrc), span: "lg:col-span-12", Demo: Demo.ScheduleDemo },
]
