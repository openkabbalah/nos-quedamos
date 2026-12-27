import { test, expect } from "@playwright/test"

test("el directorio filtra en la URL y nunca lista demos", async ({ page }) => {
  await page.goto("/alojamientos")
  const results = page.getByRole("region", { name: "Resultados" })
  await expect(results.getByText("Alma Calma", { exact: true })).toBeVisible()
  await expect(results.getByText("Vista Sierra")).toHaveCount(0)
  await expect(results.locator('a[href="/vista-sierra"]')).toHaveCount(0)
  await page.getByLabel("Localidad o zona").fill("cordoba")
  await page.getByLabel("Personas (mín.)").fill("4")
  await page.getByLabel("Acepta mascotas").check()
  await page.getByRole("button", { name: "Buscar" }).click()
  await expect(page).toHaveURL(/zona=cordoba.*personas=4.*mascotas=1/)
  await expect(results.getByRole("status")).toHaveText("1 alojamiento")
  await expect(results.getByText(/120.000/)).toBeVisible()
  await expect(results.locator('a[href="/alma-calma"]')).toHaveCount(1)
  await page.getByLabel("Personas (mín.)").fill("99")
  await page.getByRole("button", { name: "Buscar" }).click()
  await expect(
    results.getByText("No encontramos alojamientos con esos filtros."),
  ).toBeVisible()
  await page.getByRole("link", { name: "Limpiar filtros", exact: true }).click()
  await expect(page).toHaveURL(/\/alojamientos$/)
  await expect(
    page.locator("footer").getByRole("link", { name: "Alojamientos", exact: true }),
  ).toHaveAttribute("href", "/alojamientos")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
})

test("fechas y precio compartibles, ficha y sitemap con autorización", async ({
  page,
  request,
}) => {
  await page.goto("/alojamientos")
  await page.getByLabel("Llegada").fill("2099-02-01")
  await page.getByLabel("Salida").fill("2099-02-06")
  await page.getByLabel("Personas (mín.)").fill("4")
  await page.getByLabel("Ordenar por").selectOption("asc")
  await page.getByRole("button", { name: "Buscar" }).click()
  await expect(page).toHaveURL(/desde=2099-02-01&hasta=2099-02-06&orden=asc/)
  const results = page.getByRole("region", { name: "Resultados" })
  await expect(results.getByText(/108.000/)).toBeVisible()
  await expect(results.getByRole("link", { name: /Alma Calma/ })).toHaveAttribute(
    "href",
    "/alma-calma?desde=2099-02-01&hasta=2099-02-06&personas=4",
  )
  const html = await (await request.get(page.url())).text()
  expect(html).toContain('"@type":"LodgingBusiness"')
  const sitemap = await (await request.get("/sitemap.xml")).text()
  expect(sitemap).toContain("/alojamientos</loc>")
  expect(sitemap).toContain("/alma-calma</loc>")
  expect(sitemap).not.toContain("/zeta-")
})

test("localidad vacía con publicación gratuita y sin indexar", async ({ page, request }) => {
  await page.goto("/alojamientos")
  const links = page.getByRole("navigation", { name: "Localidades de Córdoba" })
  await expect(links.getByRole("link")).toHaveCount(9)
  await links.getByRole("link", { name: "La Falda" }).click()
  await expect(page.getByRole("heading", { name: "Alojamientos en La Falda" })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/)
  await expect(
    page.getByRole("link", { name: "Publicá gratis tu alojamiento" }),
  ).toHaveAttribute("href", "/alojamientos/publicar")
  expect((await request.get("/alojamientos/en/inexistente")).status()).toBe(404)
})
