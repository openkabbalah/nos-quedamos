import { test, expect } from "@playwright/test"

test("embajadores: condiciones, WhatsApp y comisión por plan", async ({ page, request }) => {
  await page.goto("/embajadores")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Recomendá Nos Quedamos · 30% de comisión sobre abonos pagados",
  )
  await expect(page).toHaveTitle(/embajadores/i)
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
    "content",
    "https://nosquedamos.com.ar/embajadores",
  )
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute(
    "href",
    "https://nosquedamos.com.ar/embajadores",
  )
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    "content",
    /embajadores\/opengraph-image/,
  )
  const links = page.getByRole("link", { name: "Quiero ser embajador" })
  await expect(links).toHaveCount(2)
  for (const cta of await links.all()) await expect(cta).toHaveAttribute("href", "#solicitud")
  // El pie tiene el WhatsApp general; acá importan los de la página.
  for (const link of await page
    .locator("header, main")
    .getByRole("link", { name: /WhatsApp/ })
    .all())
    await expect(link).toHaveAttribute(
      "href",
      "https://wa.me/5493534139487?text=" +
        encodeURIComponent("Hola, quiero ser embajador de Nos Quedamos"),
    )
  await expect(
    page.locator("footer").getByRole("link", { name: "Embajadores" }),
  ).toHaveAttribute("href", "/embajadores")
  expect(await (await request.get("/sitemap.xml")).text()).toContain(
    "<loc>https://nosquedamos.com.ar/embajadores</loc>",
  )
  const amount = page.locator("output")
  const slider = page.getByRole("slider", { name: "Alojamientos activos" })
  await expect(amount).toHaveText("$14.700")
  await expect(page.getByText("$1.185.000", { exact: true })).toHaveCount(0)
  await page.locator("label").filter({ hasText: "Pro" }).click()
  await expect(amount).toHaveText("$23.700")
  await slider.fill("50")
  await expect(amount).toHaveText("$1.185.000")
  await slider.press("End")
  await expect(amount).toHaveText("$2.370.000")
  await page.getByRole("radio", { name: /Base/ }).focus()
  await page.keyboard.press("Space")
  await expect(amount).toHaveText("$1.470.000")
  await expect(page.locator("main details")).toHaveCount(5)
  await page.getByText("¿Cobro durante los 15 días de prueba?").click()
  await expect(page.getByText(/Durante la prueba gratuita/)).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
})
