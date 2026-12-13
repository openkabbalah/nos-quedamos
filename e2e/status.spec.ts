import { test, expect } from "@playwright/test"
test("comprueba los módulos y permite recorrerlos", async ({ page }) => {
  await page.goto("/estado")
  await expect(page.getByRole("status")).toContainText("Sistema en línea")
  await expect(page.getByText("En línea", { exact: true })).toHaveCount(3)
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
  ).toBe(true)
  for (const title of ["Página de reservas", "Panel del alojamiento", "Superadmin"]) {
    await page.getByRole("link", { name: new RegExp(title) }).click()
    await expect(page.getByRole("heading", { name: title })).toBeVisible()
    await page.getByRole("link", { name: /Volvé|Reservas con Nos Quedamos/ }).click()
    await page.getByRole("link", { name: "Estado del sistema" }).click()
  }
})
test("detecta una falla y reintenta", async ({ page }) => {
  await page.route("**/admin", (route) => route.fulfill({ status: 503 }))
  await page.goto("/estado")
  await expect(page.getByRole("status")).toContainText("Hay rutas sin respuesta")
  await page.unroute("**/admin")
  await page.getByRole("button", { name: "Actualizar estado" }).click()
  await expect(page.getByRole("status")).toContainText("Sistema en línea")
})

test("el panel y superadmin piden acceso sin mostrar datos privados", async ({ page }) => {
  for (const path of ["/panel", "/admin"]) {
    await page.goto(path)
    await expect(page.getByLabel("Correo electrónico")).toHaveAttribute("type", "email")
    await expect(page.getByLabel("Contraseña")).toHaveAttribute("type", "password")
    await expect(page.getByRole("button", { name: "Iniciar sesión" })).toBeVisible()
    await expect(page.getByRole("button", { name: "Enviarme un enlace mágico" })).toBeVisible()
    await expect(page.getByText("Cerrar sesión")).toHaveCount(0)
  }
})

test("la landing ofrece el sistema y las políticas", async ({ page }) => {
  await page.goto("/")
  await expect(
    page.getByRole("heading", { name: /Menos esfuerzo, más reservas confirmadas/ }),
  ).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
  await page.getByRole("link", { name: "Privacidad" }).click()
  await expect(page.getByRole("heading", { name: "Política de privacidad" })).toBeVisible()
})
