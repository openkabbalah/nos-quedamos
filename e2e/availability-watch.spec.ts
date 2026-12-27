import { test, expect } from "@playwright/test"

test("aviso privado por fechas ocupadas y baja por enlace", async ({
  page,
  request,
}, info) => {
  const email = info.project.name + "@aviso.example"
  await page.goto("/alma-calma")
  await page.getByRole("button", { name: "Ver fechas con promo" }).click()
  const modal = page.getByRole("dialog")
  await modal.getByText("¿Tus fechas están en gris?").click()
  await modal.locator("[name=arrival]").fill("2099-10-12")
  await modal.locator("[name=departure]").fill("2099-10-15")
  await modal.getByRole("button", { name: "Elegir huéspedes" }).click()
  await modal.getByRole("button", { name: "Ver disponibilidad" }).click()
  await expect(modal.getByText("Avisame si se libera")).toBeVisible()
  await modal.getByLabel("Nombre").fill("Huésped privado")
  await modal.getByLabel("Email", { exact: true }).fill(email)
  await modal.getByRole("button", { name: "Activar aviso" }).click()
  await expect(modal.getByLabel(/Acepto recibir/)).not.toBeChecked()
  await modal.getByLabel(/Acepto recibir/).check()
  await modal.getByRole("button", { name: "Activar aviso" }).click()
  const link = modal.getByRole("link", { name: "Dar de baja el aviso" })
  await expect(link).toBeVisible()
  const cancel = await link.getAttribute("href")
  expect(cancel).toMatch(/\/espera\/baja\/disponibilidad#[a-f0-9]{64}$/)
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill("panel@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  await expect(page.getByTestId("timeline")).toBeVisible()
  if (info.project.name === "mobile")
    await page.getByRole("button", { name: "Más", exact: true }).click()
  await page
    .getByRole("button", { name: "Inicio", exact: true })
    .filter({ visible: true })
    .first()
    .click()
  const panel = page.getByRole("region", { name: "Avisos de disponibilidad" })
  await expect(panel).toContainText("1 persona")
  await expect(panel).not.toContainText(email)
  await expect(panel).not.toContainText("Huésped privado")
  await page.goto(cancel!)
  await expect(page.getByText("Este aviso ya no está activo.")).toBeVisible()
  expect(await (await request.get("http://127.0.0.1:3102/watch-count")).json()).toEqual({
    n: 0,
  })
})
