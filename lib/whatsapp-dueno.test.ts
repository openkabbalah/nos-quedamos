import { afterEach, expect, test, vi } from "vitest"
import { avisarDueno } from "../supabase/functions/whatsapp-bot/dueno"

afterEach(() => vi.unstubAllGlobals())
const config: Record<string, string> = {
  APP_URL: "https://example.test",
  EMAIL_PROVIDER: "resend",
  RESEND_API_KEY: "clave",
  RESEND_FROM: "avisos@example.test",
}

test("manda el correo del aviso y lo marca como enviado", async () => {
  const mail = vi.fn().mockResolvedValue(Response.json({ id: "1" }))
  vi.stubGlobal("fetch", mail)
  const aviso = {
    id: "a",
    title: "Nueva oferta publicada",
    body: "Cabaña",
    path: "/ofertas/x",
  }
  const rpc = vi.fn(async (name: string) =>
    name === "fer_avisos_tomar"
      ? [{ ...aviso, attempts: 1, email: "dueno@example.test" }]
      : [],
  )
  await avisarDueno((k) => config[k] ?? "", rpc)
  expect(JSON.parse(mail.mock.calls[0][1].body).to).toEqual(["dueno@example.test"])
  expect(rpc).toHaveBeenCalledWith("fer_aviso_listo", { aviso: "a" })
})
