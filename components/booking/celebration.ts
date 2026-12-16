import { ding } from "./sound"

const seen = new Set<string>()

export function celebrate(code: string, color: string, soft = false) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  const key = (soft ? "welcome:" : "celebrated:") + code
  if (!code || seen.has(key)) return
  seen.add(key)
  try {
    if (sessionStorage.getItem(key)) return
    sessionStorage.setItem(key, "1")
  } catch {
    /* Si el navegador bloquea el almacenamiento, queda la marca en memoria. */
  }
  if (reduced.matches) return
  if (!soft) {
    ding()
    try {
      navigator.vibrate?.([20, 40, 60])
    } catch {
      /* La vibración es opcional. */
    }
  }
  const canvas = document.createElement("canvas")
  const ctx = canvas.getContext("2d")
  if (!ctx) return
  canvas.setAttribute("aria-hidden", "true")
  canvas.style.cssText =
    "position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2147483647"
  const w = (canvas.width = innerWidth),
    h = (canvas.height = innerHeight)
  const colors = [color, "#fff", "color-mix(in srgb, " + color + " 38%, white)"]
  const random = Math.random
  const particles = Array.from({ length: soft ? 64 : 120 }, (_, i) => ({
    x: w * (0.35 + random() * 0.3),
    y: h * (0.6 + random() * 0.14),
    vx: (random() - 0.5) * w * 1.75,
    vy: h * (1.9 + random() * 1.9),
    spin: random() * 22 + 6,
    size: 4 + random() * 6,
    color: colors[i % 3],
  }))
  document.body.append(canvas)
  const start = performance.now()
  let frame = 0
  function stop() {
    cancelAnimationFrame(frame)
    canvas.remove()
  }
  const draw = (now: number) => {
    const t = Math.max(0, (now - start) / 2500)
    if (t >= 1 || reduced.matches) return stop()
    ctx.clearRect(0, 0, w, h)
    ctx.globalAlpha = (soft ? 0.56 : 0.95) * Math.min(1, (1 - t) * 4)
    for (const p of particles) {
      const x = p.x + (p.vx * (1 - Math.exp(-3 * t))) / 1.7 + Math.sin(t * p.spin) * 12
      const y = p.y - p.vy * t + 4 * h * t * t
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(t * p.spin)
      ctx.fillStyle = p.color
      ctx.fillRect(-p.size / 2, 0, p.size, p.size * 0.65 * Math.cos(t * p.spin))
      ctx.restore()
    }
    frame = requestAnimationFrame(draw)
  }
  frame = requestAnimationFrame(draw)
  return stop
}
