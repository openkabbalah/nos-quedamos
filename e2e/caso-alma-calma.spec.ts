import { test, expect } from "@playwright/test"
import { almaCalma, rutaCasoAlmaCalma as ruta } from "../content/casos/alma-calma"

test("la publicación del caso controla su descubrimiento sin ocultar BAMO del índice", async ({
  page,
  request,
}) => {
  const { publicado, cita, reservasDirectas, comisionAhorradaCentavos, ocupacionPorcentaje } =
    almaCalma
  const bamo = "/alternativas-a-bamo"
  const response = await page.goto(ruta)
  expect(response?.status()).toBe(200)
  await expect(page.locator("h1")).toHaveText(
    "Cómo Alma Calma recibe reservas directas con Nos Quedamos",
  )
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    publicado ? /^index/ : /^noindex/,
  )
  await expect(page.locator("#preguntas h3")).toHaveCount(4)
  await expect(page.getByRole("heading", { name: "Resultados", exact: true })).toHaveCount(
    Number(
      [reservasDirectas, comisionAhorradaCentavos, ocupacionPorcentaje].every(
        (n) => n !== null,
      ),
    ),
  )
  await expect(page.getByRole("heading", { name: "Testimonio", exact: true })).toHaveCount(
    Number(cita.texto !== null && cita.cargo !== null),
  )
  const types = await page
    .locator('script[type="application/ld+json"]')
    .evaluateAll((nodes) => nodes.map((n) => JSON.parse(n.textContent!)["@type"]))
  if (publicado)
    expect(types).toEqual(
      expect.arrayContaining(["Article", "FAQPage", "WebPage", "BreadcrumbList"]),
    )
  else expect(types).toEqual([])
  for (const path of ["/sitemap.xml", "/llms.txt"]) {
    const res = await request.get(path)
    expect(res.ok()).toBe(true)
    const text = await res.text()
    expect(text.includes(ruta)).toBe(publicado)
    expect(text).toContain(bamo)
  }
  await page.goto("/motor-de-reservas-cabanas-cordoba")
  await expect(page.locator(`footer a[href="${bamo}"]`)).toHaveCount(0)
  for (const section of ["main", "footer"]) {
    await expect(page.locator(`${section} a[href="${ruta}"]`)).toHaveCount(Number(publicado))
  }
  await page.goto(bamo)
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /^index/)
})
