import { expect, test } from "@playwright/test"
import { guias, mensajeSugerido } from "../content/guia.json"

test("la guía publica los pasos y copia el mensaje sugerido", async ({
  page,
  context,
  request,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"])
  await page.goto("/guia")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Cómo poner tu link de reservas en Instagram y WhatsApp",
  )
  for (const guia of guias) {
    const link = page.getByRole("link", { name: new RegExp(guia.titulo) })
    await expect(link).toHaveAttribute("href", "#" + guia.id)
    const section = page.locator("#" + guia.id)
    for (const paso of guia.pasos) {
      await expect(section.getByAltText(paso.texto, { exact: true })).toHaveAttribute(
        "src",
        "/guia/" + paso.imagen,
      )
    }
  }
  const schemas = await page.locator('script[type="application/ld+json"]').allTextContents()
  expect(
    schemas
      .map((s) => JSON.parse(s))
      .filter((s) => s["@type"] === "HowTo")
      .map((s) => s.step.length),
  ).toEqual(guias.map((g) => g.pasos.length))
  await page.locator('a[href="#whatsapp-mensaje"]').click()
  await expect(page).toHaveURL(/#whatsapp-mensaje$/)
  await page.getByRole("button", { name: "Copiar mensaje" }).click()
  await expect(page.getByRole("status")).toHaveText("¡Copiado!")
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(mensajeSugerido)
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
  for (const url of ["/sitemap.xml", "/llms.txt"])
    expect(await (await request.get(url)).text()).toContain("https://nosquedamos.com.ar/guia")
})

test("sin movimiento ni permiso de portapapeles permite copiar a mano", async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" })
  await page.addInitScript(() =>
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async () => {
          throw new DOMException("Sin permiso", "NotAllowedError")
        },
      },
    }),
  )
  await page.goto("/guia")
  const img = page.locator("picture img").first()
  await img.scrollIntoViewIfNeeded()
  await expect
    .poll(() => img.evaluate((node: HTMLImageElement) => node.currentSrc))
    .toContain("/guia/estatica/")
  const svg = await request.get(
    await img.evaluate((node: HTMLImageElement) => node.currentSrc),
  )
  expect(svg.ok()).toBe(true)
  const body = await svg.text()
  expect(body).toContain("<svg")
  expect(body).not.toContain("<animate")
  await page.getByRole("button", { name: "Copiar mensaje" }).click()
  await expect(page.getByRole("status")).toContainText("Seleccionamos el mensaje")
  expect(await page.evaluate(() => window.getSelection()?.toString())).toBe(mensajeSugerido)
})
