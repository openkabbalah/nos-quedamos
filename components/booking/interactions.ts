export function tap() {
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(30)
}

export function count(
  node: HTMLElement,
  from: bigint,
  to: bigint,
  format: (value: bigint) => string,
) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const start = performance.now()
  let frame = 0
  function tick(time: number) {
    const t = Math.min(1, Math.max(0, (time - start) / 300))
    if (t === 1 || reduced.matches) {
      node.textContent = format(to)
      return
    }
    const progress = BigInt(Math.round((1 - (1 - t) ** 3) * 1000))
    node.textContent = format(from + ((to - from) * progress) / 1000n)
    frame = requestAnimationFrame(tick)
  }
  frame = requestAnimationFrame(tick)
  return () => cancelAnimationFrame(frame)
}
