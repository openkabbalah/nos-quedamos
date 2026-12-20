import "server-only"
import { after } from "next/server"
import { marketingPaths, pixelId } from "./meta-marketing"

type MetaEvent = {
  eventName: "Lead" | "PageView" | "CompleteRegistration"
  eventId: string
  eventSourceUrl: string
  request?: Pick<Request, "headers">
  email?: string
  phone?: string
}

async function hash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
}

export async function sendMetaEvent(event: MetaEvent) {
  const token = process.env.META_CAPI_TOKEN
  if (!token) return
  try {
    const source = new URL(event.eventSourceUrl)
    if (!marketingPaths.has(source.pathname)) return
    const headers = event.request?.headers
    const cookies = headers?.get("cookie")?.split(/;\s*/)
    const cookie = (name: string) =>
      cookies?.find((c) => c.startsWith(name + "="))?.slice(name.length + 1)
    const email = event.email?.toLowerCase().replace(/\s/g, "")
    const phone = event.phone?.replace(/\D/g, "")
    const payload = {
      test_event_code: process.env.META_CAPI_TEST_CODE || undefined,
      data: [
        {
          event_name: event.eventName,
          event_id: event.eventId,
          event_time: Math.floor(Date.now() / 1000),
          action_source: "website",
          event_source_url: source.origin + source.pathname,
          user_data: {
            client_ip_address: headers?.get("cf-connecting-ip") || undefined,
            client_user_agent: headers?.get("user-agent") || undefined,
            fbp: cookie("_fbp"),
            fbc: cookie("_fbc"),
            em: email ? [await hash(email)] : undefined,
            ph: phone ? [await hash(phone)] : undefined,
          },
        },
      ],
    }
    const response = await fetch(
      `https://graph.facebook.com/v21.0/${pixelId}/events?access_token=${encodeURIComponent(token)}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(3000),
        redirect: "error",
        cache: "no-store",
      },
    )
    if (!response.ok) console.warn("Meta CAPI", response.status)
  } catch {
    console.warn("Meta CAPI sin envío")
  }
}

// Next usa waitUntil del adaptador para mantener viva la tarea tras la respuesta.
export function scheduleMetaEvent(event: MetaEvent) {
  if (!process.env.META_CAPI_TOKEN) return
  try {
    after(() => sendMetaEvent(event))
  } catch {
    void sendMetaEvent(event)
  }
}
