import { test, expect } from "@playwright/test"
import { localDate } from "../lib/dates"
import { shift } from "../lib/panel"

test("Plan conecta, sincroniza y desconecta calendarios por unidad", async ({
  page,
  request,
}, info) => {
  const fixture = "http://127.0.0.1:3102/plan-fixture"
  const previous = await (await request.post(fixture, { data: { pro: true } })).json()
  try {
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"])
    await page.goto("/panel")
    await page.getByLabel("Correo electrónico").fill("panel@example.test")
    await page.getByLabel("Contraseña").fill("demo-local")
    await page.getByRole("button", { name: "Iniciar sesión" }).click()
    const plan = async () => {
      if (info.project.name === "mobile")
        await page.getByRole("button", { name: "Más", exact: true }).click()
      await page
        .getByRole("button", { name: "Plan", exact: true })
        .filter({ visible: true })
        .first()
        .click({ timeout: 5000 })
    }
    await plan()
    const region = page.getByRole("region", { name: "Calendarios de B1", exact: true })
    const btn = (name: string) => region.getByRole("button", { name, exact: true })
    const field = region.getByLabel(/Enlace iCal/)
    await expect(region).toContainText("Sin calendario conectado")
    await field.fill("http://example.test")
    await btn("Conectar").click()
    await expect(region.getByRole("alert")).toContainText("https://")
    const url = "https://calendar.example.test/feed.ics?s=abcd0123456789wxyz"
    await field.fill(url)
    await btn("Conectar").click()
    await expect(region).toContainText("Calendario conectado. Se importaron 2 eventos.")
    await expect(region).toContainText("calendar.example.test/abcd…wxyz")
    await expect(region).not.toContainText("0123456789")
    await btn("Copiar enlace").click()
    await expect(region).toContainText("Enlace copiado.")
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(url)
    await expect(field).not.toBeVisible()
    await btn("Sincronizar ahora").click()
    await expect(region).toContainText("Calendarios actualizados.")
    await expect(region).toContainText("En B1 hay fechas superpuestas")
    await region.getByRole("link", { name: "Revisar en el calendario" }).click()
    await expect(page.getByLabel("Saltar al mes")).toHaveValue(
      shift(localDate(new Date()), 90).slice(0, 7),
    )
    await expect(page.locator("[data-row]:focus")).toContainText("B1")
    await plan()
    await btn("Conectar otro calendario").click()
    await expect(region.getByRole("option")).toHaveText(["Booking"])
    await field.fill("https://calendar.example.test/invalid")
    await btn("Conectar").click()
    await expect(region).toContainText("No recibimos un calendario .ics válido")
    await expect(btn("Conectar otro calendario")).toHaveCount(0)
    for (const count of [1, 0]) {
      page.once("dialog", (d) => d.accept())
      await btn("Desconectar").last().click()
      await expect(btn("Desconectar")).toHaveCount(count)
    }
    await expect(field).toBeVisible()
    await expect(region).toContainText("Sin calendario conectado")
  } finally {
    await request.post(fixture, { data: { pro: previous } })
  }
})
