import { pixelId as id } from "./meta-marketing"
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
  registrationId?: string,
) {
  if (typeof window === "undefined") return
  const eventID = event === "CompleteRegistration" ? registrationId : crypto.randomUUID()
  if (!eventID) return
  try {
    window.fbq?.("track", event, params ?? {}, { eventID })
  } catch {
    // El envío al servidor es independiente del Pixel.
  }
  if (event === "CompleteRegistration" || !window.location) return
  const route = event === "Lead" ? "event" : "page-view"
  try {
    void fetch("/api/meta/" + route, {
      method: "POST",
      keepalive: true,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        eventName: event,
        eventId: eventID,
        url: window.location.origin + window.location.pathname,
      }),
    }).catch(() => {})
  } catch {
    // No interrumpir la navegación si el navegador bloquea la medición.
  }
}
