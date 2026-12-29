"use client"

import * as React from "react"

/**
 * Loudness from the microphone, from 0 to 1, for VoiceButton's `level`.
 * Audio stays in the page: nothing is recorded or sent.
 */
export function useMicLevel() {
  const [level, setLevel] = React.useState(0)
  const [listening, setListening] = React.useState(false)
  const [error, setError] = React.useState<Error | null>(null)
  const cleanup = React.useRef<(() => void) | null>(null)
  const run = React.useRef(0)

  const stop = React.useCallback(() => {
    run.current++
    cleanup.current?.()
    cleanup.current = null
    setListening(false)
    setLevel(0)
  }, [])

  const start = React.useCallback(async () => {
    stop()
    const current = run.current
    setError(null)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      // Stopped, or unmounted, while the permission prompt was open.
      if (current !== run.current) return stream.getTracks().forEach((t) => t.stop())
      const context = new AudioContext()
      const analyser = context.createAnalyser()
      analyser.fftSize = 512
      context.createMediaStreamSource(stream).connect(analyser)
      const samples = new Float32Array(analyser.fftSize)
      let smooth = 0
      let last = 0
      let frame = 0
      const read = (now: number) => {
        frame = requestAnimationFrame(read)
        if (now - last < 50) return
        last = now
        analyser.getFloatTimeDomainData(samples)
        const rms = Math.sqrt(samples.reduce((sum, s) => sum + s * s, 0) / samples.length)
        // Rise quickly, fall slowly, the way speech reads best.
        const target = Math.min(1, rms * 5)
        smooth += (target - smooth) * (target > smooth ? 0.6 : 0.2)
        setLevel(smooth)
      }
      frame = requestAnimationFrame(read)
      cleanup.current = () => {
        cancelAnimationFrame(frame)
        stream.getTracks().forEach((t) => t.stop())
        void context.close()
      }
      setListening(true)
    } catch (e) {
      if (current === run.current) setError(e instanceof Error ? e : new Error("Microphone unavailable"))
    }
  }, [stop])

  React.useEffect(
    () => () => {
      run.current++
      cleanup.current?.()
    },
    [],
  )

  return { level, listening, error, start, stop }
}
