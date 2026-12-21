import { clickCookie, pixelId as id } from "./meta-marketing"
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

let firstClick: string | undefined
let leadId: string | undefined

function attribution(lead: boolean) {
  let cookies: string[] = []
  try {
    cookies = document.cookie.split(/;\s*/)
  } catch {
    // El navegador puede bloquear el almacenamiento.
  }
  const read = (key: string) =>
    cookies.find((c) => c.startsWith(key + "="))?.slice(key.length + 1)
  const saved = read("_fbc")
  firstClick = saved || firstClick || clickCookie(new URL(window.location.href))
  if (!saved && firstClick) {
    try {
      document.cookie = `_fbc=${firstClick}; Path=/; Max-Age=7776000; SameSite=Lax; Secure`
    } catch {
      // Conservar el primer clic en memoria durante esta visita.
    }
  }
  if (lead && !leadId) {
    leadId = crypto.randomUUID()
    try {
      const stored = localStorage.getItem("nq_lead_id")
      if (stored && /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(stored))
        leadId = stored
      else localStorage.setItem("nq_lead_id", leadId)
    } catch {
      // El UUID sigue siendo estable dentro de la visita.
    }
  }
  return {
    fbc: firstClick,
    fbp: read("_fbp") || undefined,
    externalId: lead ? leadId : undefined,
  }
}

export function track(
  event: "Lead" | "PageView" | "CompleteRegistration",
  params?: { content_name: string },
  registrationId?: string,
  contact?: { email?: string; phone?: string },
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
        ...attribution(event === "Lead"),
        ...(event === "Lead" ? contact : {}),
        eventName: event,
        eventId: eventID,
        url: window.location.origin + window.location.pathname,
      }),
    }).catch(() => {})
  } catch {
    // No interrumpir la navegación si el navegador bloquea la medición.
  }
}
