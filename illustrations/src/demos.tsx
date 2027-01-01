import { DustMoth } from "@/registry/illustrations/ui/dust-moth"
import { Stepwell } from "@/registry/illustrations/ui/stepwell"

const frame = "grid min-h-[30rem] flex-1 place-items-center rounded-[2.5rem] bg-muted p-3 sm:p-6 dark:bg-card"

export const StepwellDemo = () => <div className={frame}><Stepwell className="max-w-[40rem]" /></div>
export const DustMothDemo = () => <div className={frame}><DustMoth className="max-w-[44rem]" /></div>
