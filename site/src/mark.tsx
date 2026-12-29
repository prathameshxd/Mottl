/** The library’s mark: a small face made of dots. */
export function Mark({ className }: { className?: string }) {
  const face = ["0000000", "0100010", "0100010", "0000000", "0100010", "0011100", "0000000"]
  return (
    <svg viewBox="0 0 7 7" aria-hidden="true" className={className}>
      {face.flatMap((row, y) => [...row].map((on, x) => <circle key={`${x}${y}`} cx={x + 0.5} cy={y + 0.5} r={on === "1" ? 0.46 : 0.13} fill="currentColor" />))}
    </svg>
  )
}
