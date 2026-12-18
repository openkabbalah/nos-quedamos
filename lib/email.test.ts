import { afterEach, expect, it, vi } from "vitest"
import { handle } from "../supabase/functions/payments/service"

afterEach(() => {
  vi.unstubAllGlobals()
})

function setup(provider = "") {
  const env: Record<string, string> = {
    EMAIL_PROVIDER: provider,
    SUPABASE_URL: "https://db.test",
    SUPABASE_SERVICE_ROLE_KEY: "service",
    PAYMENTS_INTERNAL: "internal",
    APP_URL: "https://app.test",
    BREVO_API_KEY: "brevo-key",
    BREVO_FROM: "mail@example.test",
    RESEND_API_KEY: "resend-key",
    RESEND_FROM: "mail@example.test",
  }
  const mail = {
    id: "message",
    attempts: 1,
    sender: "Posada",
    event: "Confirmación",
    recipient: "ana@example.test",
    body: "Visitá {app}",
    reply_to: "owner@example.test",
    created_at: new Date().toISOString(),
  }
  const send = vi.fn<typeof fetch>().mockImplementation(async () => {
    return Response.json({ messageId: "<brevo-id>", id: "resend-id" })
  })
  const patch = vi.fn()
  const current = { status: "sending", attempts: 2 }
  const mockFetch = async (url: string, init: RequestInit) => {
    if (!url.startsWith(env.SUPABASE_URL)) return send(url, init)
    if (url.endsWith("/claim_mail_for_delivery")) return Response.json([mail])
    if (url.endsWith("/push_targets")) return Response.json([])
    if (init.method === "GET") return Response.json([current])
    patch(JSON.parse(String(init.body)))
    return new Response(null, { status: 204 })
  }
  vi.stubGlobal("fetch", vi.fn(mockFetch))
  const run = () =>
    handle(
      new Request("https://db.test/functions/v1/payments", {
        method: "POST",
        headers: { "x-internal": "internal" },
        body: JSON.stringify({ action: "mail" }),
      }),
      (key) => env[key],
    )
  return { run, mail, current, send, patch }
}

it("usa Resend configurado con clave de idempotencia", async () => {
  const { run, send, patch } = setup("resend")
  await run()
  const [url, init] = send.mock.calls[0]
  expect(url).toBe("https://api.resend.com/emails")
  expect(init?.headers).toMatchObject({
    Authorization: "Bearer resend-key",
    "Idempotency-Key": "message",
  })
  expect(JSON.parse(String(init?.body)).reply_to).toBe("owner@example.test")
  expect(JSON.parse(String(init?.body)).html).toContain("<!DOCTYPE html>")
  expect(patch).toHaveBeenCalledWith(expect.objectContaining({ provider_id: "resend-id" }))
})

it("envía por Brevo por defecto y registra messageId", async () => {
  const { run, send, patch } = setup()
  await run()
  const [url, init] = send.mock.calls[0]
  expect(url).toBe("https://api.brevo.com/v3/smtp/email")
  expect(init?.method).toBe("POST")
  expect(init?.headers).toEqual({
    "Content-Type": "application/json",
    "api-key": "brevo-key",
  })
  expect(JSON.parse(String(init?.body))).toEqual({
    sender: { name: "Posada", email: "mail@example.test" },
    to: [{ email: "ana@example.test" }],
    subject: "Confirmación · Posada",
    textContent: expect.stringContaining("https://app.test"),
    htmlContent: expect.stringContaining('href="https://app.test/"'),
    replyTo: { email: "owner@example.test" },
  })
  expect(patch).toHaveBeenCalledWith(
    expect.objectContaining({ status: "sent", provider_id: "<brevo-id>" }),
  )
})

it("no reenvía por Brevo si ya figura enviado tras un timeout", async () => {
  const { run, mail, current, send, patch } = setup("brevo")
  send.mockRejectedValueOnce(new DOMException("timeout", "TimeoutError"))
  await run()
  expect(patch).toHaveBeenCalledWith(expect.objectContaining({ status: "queued" }))
  mail.attempts++
  current.status = "sent"
  await run()
  expect(send).toHaveBeenCalledTimes(1)
  expect(patch).toHaveBeenCalledTimes(1)
})

it("reintenta por Brevo si sigue pendiente y omite la dirección ausente", async () => {
  const { run, mail, send } = setup("brevo")
  mail.attempts++
  mail.reply_to = ""
  await run()
  expect(JSON.parse(String(send.mock.calls[0][1]?.body))).not.toHaveProperty("replyTo")
})

it("rechaza un proveedor desconocido antes de tomar mensajes", async () => {
  const { run } = setup("otro")
  expect((await run()).status).toBe(503)
  expect(fetch).not.toHaveBeenCalled()
})
