import * as React from "react"

import { MyComponent } from "./my-component"

/** What people see and touch on the site. Show it doing a real job, with real words in it. */
export function Demo() {
  const [times, setTimes] = React.useState(0)
  return (
    <div className="flex min-h-[28rem] flex-1 flex-col items-center justify-center gap-6 rounded-3xl bg-muted p-6 dark:bg-card">
      <MyComponent label="Ring the bell" onClick={() => setTimes(times + 1)} />
      <p aria-live="polite" className="text-muted-foreground">{times ? `Rung ${times} ${times === 1 ? "time" : "times"}` : "Not rung yet"}</p>
    </div>
  )
}
