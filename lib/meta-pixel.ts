type Pixel = ((...args: unknown[]) => void) & {
  callMethod?: (...args: unknown[]) => void
  queue?: unknown[][]
}

declare global {
  interface Window {
    fbq?: Pixel
    _fbq?: Pixel
  }
}

const id = process.env.NEXT_PUBLIC_META_PIXEL_ID ?? "3045700652444342"
let initialized: Pixel | undefined

export function initPixel() {
  if (!window.fbq) {
    const queue: unknown[][] = []
    const fbq: Pixel = (...args) => {
      if (fbq.callMethod) fbq.callMethod(...args)
      else queue.push(args)
    }
    Object.assign(fbq, {
      queue,
      push: fbq,
      loaded: true,
      version: "2.0",
      disablePushState: true,
    })
    window.fbq = window._fbq = fbq
  }
  if (initialized === window.fbq) return
  window.fbq("set", "autoConfig", false, id)
  window.fbq("init", id)
  initialized = window.fbq
}

export function track(
  event: "Lead" | "PageView" | "CompleteRegistration",
  params?: { content_name: string },
) {
  if (typeof window === "undefined") return
  try {
    if (params) window.fbq?.("track", event, params)
    else window.fbq?.("track", event)
  } catch {
    // Un bloqueador no debe interrumpir la navegación.
  }
}
