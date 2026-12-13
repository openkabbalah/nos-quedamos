import { test, expect } from "@playwright/test"
test("comprueba los módulos y permite recorrerlos", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("status")).toContainText("Sistema en línea")
  await expect(page.getByText("En línea", { exact: true })).toHaveCount(3)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)
  for (const title of ["Página de reservas", "Panel del alojamiento", "Superadmin"]) {
    await page.getByRole("link", { name: new RegExp(title) }).click()
    await expect(page.getByRole("heading", { name: title })).toBeVisible()
    await page.getByRole("link", { name: /Volvé/ }).click()
  }
})
test("detecta una falla y reintenta", async ({ page }) => {
  await page.route("**/admin", (route) => route.fulfill({ status: 503 }))
  await page.goto("/")
  await expect(page.getByRole("status")).toContainText("Hay rutas sin respuesta")
  await page.unroute("**/admin")
  await page.getByRole("button", { name: "Actualizar estado" }).click()
  await expect(page.getByRole("status")).toContainText("Sistema en línea")
})
