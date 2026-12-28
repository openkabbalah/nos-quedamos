import { NextRequest } from "next/server"
import { afterEach, expect, it, vi } from "vitest"

vi.mock("@/lib/supabase/config", () => ({
  supabaseUrl: "https://db.test",
  publishableKey: "publica",
}))
import { config, middleware } from "../middleware"
afterEach(() => vi.unstubAllGlobals())

const visit = async (url: string, cookie?: string) => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_: string, init: { body: string }) =>
      Response.json(["ELI", "OTRA"].includes(JSON.parse(init.body).candidate)),
    ),
  )
  const request = new NextRequest("https://sitio.test" + url)
  if (cookie) request.cookies.set("nq_ref", cookie)
  return (await middleware(request)).cookies.get("nq_ref")?.value
}

it("guarda el código en la página de publicar", async () => {
  expect(config.matcher).toContain("/alojamientos/publicar")
  expect(await visit("/alojamientos/publicar?ref=eli")).toBe("ELI")
})
it("respeta la primera recomendación y reemplaza un código que ya no sirve", async () => {
  expect(await visit("/alojamientos/publicar?ref=ELI", "OTRA")).toBeUndefined()
  expect(await visit("/alojamientos/publicar?ref=ELI", "VIEJO")).toBe("ELI")
  expect(await visit("/alojamientos/publicar?ref=NADA")).toBeUndefined()
})
