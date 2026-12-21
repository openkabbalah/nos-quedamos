import "server-only"
import { after } from "next/server"
import { phoneKey } from "./guests"
import { clickCookie, marketingPaths, pixelId } from "./meta-marketing"

type MetaEvent = {
  eventName: "Lead" | "PageView" | "CompleteRegistration"
  eventId: string
  eventSourceUrl: string
  request?: Pick<Request, "headers">
  email?: string
  phone?: string
  externalId?: string
  fbp?: string
  fbc?: string
}

async function hash(value: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("")
}

export async function sendMetaEvent(event: MetaEvent) {
  const token = process.env.META_CAPI_TOKEN
  if (!token) return
  const sensitive = [
    token,
    encodeURIComponent(token),
    event.email,
    event.phone,
    event.eventId,
    event.externalId,
    event.fbp,
    event.fbc,
  ]
  function diagnostic(message: string) {
    let text = message.replace(/https?:\/\/\S+/gi, "[URL]")
    for (const value of sensitive) {
      if (value) text = text.replaceAll(value, value === token ? "[token]" : "[dato]")
    }
    return text
      .replace(/(?:access_token=|bearer\s+)\S+/gi, "[token]")
      .replace(/\S+@\S+|\+?\d[\d .()-]{6,}\d|\b[\da-f]{32,}\b/gi, "[dato]")
      .replace(/\s+/g, " ")
      .slice(0, 300)
  }
  try {
    const source = new URL(event.eventSourceUrl)
    if (!marketingPaths.has(source.pathname)) return
    const headers = event.request?.headers
    const cookies = headers?.get("cookie")?.split(/;\s*/)
    const cookie = (name: string) =>
      cookies?.find((c) => c.startsWith(name + "="))?.slice(name.length + 1)
    const email = event.email?.toLowerCase().replace(/\s/g, "")
    const digits =
      event.phone && /^[+0-9 ().-]+$/.test(event.phone) ? phoneKey(event.phone) : ""
    const phone =
      /^[1-9]\d{7,14}$/.test(digits) &&
      (/^(?:\+|00)/.test(event.phone?.trim() ?? "") || digits.length >= 11)
        ? digits
        : undefined
    const ref = headers?.get("referer")
    const page = ref && URL.canParse(ref) ? new URL(ref) : undefined
    const fbc =
      cookie("_fbc") ||
      event.fbc ||
      clickCookie(source) ||
      (page?.origin === source.origin && marketingPaths.has(page.pathname)
        ? clickCookie(page)
        : undefined)
    const fbp = cookie("_fbp") || event.fbp
    sensitive.push(
      fbc,
      fbp,
      fbc?.split(".").slice(3).join("."),
      source.searchParams.get("fbclid") ?? undefined,
      page?.searchParams.get("fbclid") ?? undefined,
      email,
      phone,
    )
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
            fbp,
            fbc,
            external_id: event.externalId ? [await hash(event.externalId)] : undefined,
            em: email ? [await hash(email)] : undefined,
            ph: phone ? [await hash(phone)] : undefined,
          },
        },
      ],
    }
    sensitive.push(...Object.values(payload.data[0].user_data).flat(), email, phone)
    const response = await fetch(`https://graph.facebook.com/v21.0/${pixelId}/events`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(3000),
      // Workers admite manual sin flags adicionales. Nunca reenviar el Bearer.
      redirect: "manual",
    })
    if (!response.ok) {
      const body = await response.json().catch(() => null)
      const error = body?.error
      console.warn(
        "Meta CAPI",
        response.status,
        Number.isInteger(error?.code) ? error.code : "sin código",
        typeof error?.message === "string" ? diagnostic(error.message) : "sin mensaje",
      )
    }
  } catch (error) {
    console.warn(
      "Meta CAPI sin envío",
      error instanceof Error ? diagnostic(error.name + ": " + error.message) : "desconocido",
    )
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
