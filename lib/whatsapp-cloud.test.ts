import { afterEach, describe, expect, it, vi } from "vitest"
import {
  messagePayload,
  recipient,
  sendMessage,
  templatePayload,
  waConfig,
} from "./whatsapp-cloud"

const config = { token: "secreto", phoneId: "1", wabaId: "2" }
afterEach(() => vi.unstubAllGlobals())

describe("WhatsApp Cloud API", () => {
  it("exige las tres claves", () => {
    expect(waConfig({ WA_OMNI_TOKEN: "a", WA_OMNI_PHONE_ID: "b" })).toBeNull()
  })
  it("limpia y valida el número", () => {
    expect(recipient("+54 9 353 000-0000")).toBe("5493530000000")
    expect(() => recipient("123")).toThrow()
  })
  it("manda texto, o la plantilla de prueba si va vacío", () => {
    expect(messagePayload("5493530000000", " Hola ")).toMatchObject({
      type: "text",
      text: { body: "Hola" },
    })
    expect(messagePayload("5493530000000", "")).toMatchObject({ type: "template" })
  })
  it("valida la plantilla", () => {
    expect(() => templatePayload("Con Espacios", "es_AR", "Hola")).toThrow()
    expect(() => templatePayload("ok", "es_AR", "Hola {{1}}")).toThrow()
    expect(templatePayload("aviso_llegada", "es_AR", "Hola").category).toBe("UTILITY")
  })
  it("el error muestra el mensaje de Meta sin la clave", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async () =>
        Response.json({ error: { message: "Número no permitido" } }, { status: 400 }),
      ),
    )
    await expect(sendMessage(config, "5493530000000", "Hola")).rejects.toThrow(
      /^Número no permitido$/,
    )
  })
})
