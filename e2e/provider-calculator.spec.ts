import { expect, test } from "@playwright/test"
import { ars, plans } from "../components/landing/site"

test("compara abonos sin completar datos del otro proveedor", async ({ page }) => {
  await page.goto("/alternativas-a-bamo")
  const calc = page.locator("#calculadora")
  const abono = calc.getByLabel("Abono mensual")
  const comision = calc.getByLabel("Comisión del otro")
  await expect(abono).toBeEmpty()
  await expect(comision).toBeEmpty()
  await abono.fill("60000")
  await expect(calc).toContainText("Completá")
  await comision.fill("2")
  await expect(calc).toContainText(
    "Nos Quedamos cuesta " + ars(120000 - plans.pro.price) + " menos por mes",
  )
  await comision.fill("0")
  await abono.fill("0")
  await expect(calc).toContainText(
    "Tu otro proveedor cuesta " + ars(plans.pro.price) + " menos por mes",
  )
  await calc.getByRole("button", { name: /Base/ }).click()
  await calc.getByLabel("Otros cargos").fill(String(plans.base.price))
  await expect(calc).toContainText("Ambas opciones cuestan lo mismo")
  await calc.getByLabel("Reservas por mes").fill("1.5")
  await expect(calc).toContainText("Revisá los valores")
})
