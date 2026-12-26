import { expect, test } from "@playwright/test"

test("la portada muestra los alojamientos publicados y arma el pedido de demo", async ({
  page,
}) => {
  await page.goto("/")
  // Con logo se procesa en el navegador; sin logo queda el nombre.
  await expect(page.locator(".logo img").first()).toHaveAttribute("src", /^data:image\/png/)
  await expect(page.locator(".logo span").first()).toContainText("Zeta")

  await expect(
    page.locator('.logo a[href="/casos-de-exito/alma-calma"]').first(),
  ).toBeAttached()

  const demo = page.locator("#demo")
  await demo.getByPlaceholder("Nombre de tu alojamiento").fill("Cabañas del Lago")
  await demo.getByRole("button", { name: /Siguiente/ }).click()
  await demo.getByRole("button", { name: /Siguiente/ }).click()
  await expect(demo.locator('a[href^="https://wa.me/"]')).toHaveAttribute(
    "href",
    /Caba%C3%B1as%20del%20Lago/,
  )
})

test("cambia de idioma y no desborda en pantallas chicas", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto("/")
  await page.getByRole("button", { name: "Español / English" }).click()
  await expect(page.getByRole("heading", { level: 1 })).toContainText("direct bookings")
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
})

test("la página de prueba simula una reserva sin guardar nada", async ({ page }) => {
  await page.goto("/prueba?nombre=Cabañas%20del%20Lago%3Cb%3E")
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Cabañas del Lago b")
  await page.getByRole("button", { name: "Reservar" }).click()
  await page.getByRole("button", { name: "Simular el pago de la seña" }).click()
  await expect(page.getByRole("status")).toContainText("Reserva confirmada")
})
