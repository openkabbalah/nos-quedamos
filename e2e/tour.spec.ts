import { expect, test } from "@playwright/test"

test("primer ingreso, recorrido, reapertura y cierre por teclado", async ({
  page,
  request,
}) => {
  test.setTimeout(60000)
  await page.emulateMedia({ reducedMotion: "reduce" })
  expect((await request.post("http://127.0.0.1:3102/tour/reset")).ok()).toBeTruthy()
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill("panel@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  const dialog = page.getByRole("dialog")
  const reopen = page.getByRole("button", { name: "Ver guía" })
  for (const title of ["Calendario", "Reservas", "Tarifas", "Publicar"]) {
    await expect(dialog).toHaveAccessibleName(title, { timeout: 10000 })
    await expect(page.locator(".guide-target")).toBeInViewport()
    await expect(dialog.getByRole("button", { name: "Saltar guía" })).toBeFocused()
    await dialog
      .getByRole("button", { name: title === "Publicar" ? "Terminar" : "Siguiente" })
      .click()
  }
  await expect(reopen).toBeFocused()
  const setup = page.getByRole("region", { name: "Prepará tu alojamiento" })
  await expect(setup.getByRole("listitem")).toHaveCount(6)
  await setup.getByRole("button", { name: /Políticas de cancelación/ }).click()
  await expect(page.locator('textarea[name="policies"]')).toBeFocused()
  await reopen.click()
  await expect(dialog).toHaveAccessibleName("Calendario")
  await page.keyboard.press("Escape")
  await expect(reopen).toBeFocused()
  await page.reload()
  await expect(page.getByTestId("timeline")).toBeVisible()
  await expect(dialog).toHaveCount(0)
})
