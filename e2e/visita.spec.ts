import { test, expect } from "@playwright/test"

test("check-in y reseña vigentes, vencidos o ya usados", async ({ page, request }) => {
  const { arrival, review, expired } = await (
    await request.get("http://127.0.0.1:3102/visits")
  ).json()
  await page.goto("/visita/" + arrival)
  await expect(page.getByRole("heading", { name: "Check-in online" })).toBeVisible()
  const checkin = await request.post("http://127.0.0.1:3102/rest/v1/rpc/visit_link", {
    data: {
      t: arrival,
      answer: {
        rules: "on",
        dni: "12345678",
        signature: "data:image/png;base64,abc",
        time: "16:00",
      },
    },
  })
  expect(checkin.ok()).toBeTruthy()
  await page.goto("/visita/" + review)
  await expect(page.getByRole("heading", { name: /Cómo fue tu estadía/ })).toBeVisible()
  const submitted = await request.post("http://127.0.0.1:3102/rest/v1/rpc/visit_link", {
    data: { t: review, answer: { rating: 5 } },
  })
  expect(submitted.ok()).toBeTruthy()
  for (const token of [expired, arrival, review, crypto.randomUUID(), "invalido"]) {
    const response = await page.goto("/visita/" + token)
    await expect(
      page.getByRole("heading", { name: "Este link ya no está vigente" }),
    ).toBeVisible()
    expect(response?.status()).toBe(404)
    await expect(
      page.locator('meta[name="robots"][content*="noindex"]').first(),
    ).toBeAttached()
    await expect(page.locator("main")).not.toContainText("Zeta")
  }
})

test("un error de red permite reintentar sin indicar que venció", async ({ page }) => {
  await page.goto("/visita/00000000-0000-0000-0000-000000000000")
  await expect(page.getByText(/Reintentá en unos minutos/)).toBeVisible()
  await expect(page.getByText(/ya no está vigente/)).toHaveCount(0)
})

test("el dominio propio permite mostrar el contacto público aun con un token desconocido", async ({
  request,
}) => {
  const response = await request.get("/visita/" + crypto.randomUUID(), {
    headers: { host: "posada.test" },
  })
  expect(response.status()).toBe(404)
  const html = await response.text()
  expect(html).toContain("Alma Calma")
  expect(html).toContain("https://wa.me/5490000000000")
})
