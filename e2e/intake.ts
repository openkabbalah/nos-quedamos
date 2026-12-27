import { expect, type Page } from "@playwright/test"
export const nextStep = (page: Page) =>
  page.getByRole("button", { name: "Continuar", exact: true }).click()
export async function begin(page: Page) {
  await expect(page.getByText(/8 preguntas breves/)).toBeVisible()
  await page.getByRole("button", { name: "Empezar", exact: true }).click()
  await page.getByRole("radio", { name: "Cabaña", exact: true }).check()
  await nextStep(page)
}
export async function trial(page: Page) {
  await begin(page)
  await page.getByRole("radio", { name: "Otra" }).check()
  await page.getByLabel("Localidad", { exact: true }).fill("Agua de Oro")
  await nextStep(page)
  await page.getByRole("button", { name: "3", exact: true }).click()
  await page.getByRole("button", { name: "Atrás", exact: true }).click()
  await expect(page.getByLabel("Localidad", { exact: true })).toHaveValue("Agua de Oro")
  await nextStep(page)
  await expect(page.getByLabel("Cantidad de unidades")).toHaveValue("3")
  await nextStep(page)
  await page.getByRole("button", { name: "4", exact: true }).click()
  await nextStep(page)
  await page.getByLabel("Precio por noche en pesos").fill("123000")
  await nextStep(page)
  await page.getByRole("button", { name: "30%" }).click()
  await nextStep(page)
  await page.getByRole("radio", { name: "Ambas" }).check()
  await nextStep(page)
  await expect(page.getByText("Pregunta 8 de 8")).toBeVisible()
}
