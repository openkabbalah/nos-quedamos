import { expect, test, type Page } from "@playwright/test"
import { localDate } from "../lib/dates"
import { shift } from "../lib/panel"

async function login(page: Page) {
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill("panel@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click({ timeout: 5000 })
  await expect(page.getByTestId("timeline")).toBeVisible({ timeout: 8000 })
}
test("crear, mover, extender y cancelar sin recargar", async ({ page, request }, info) => {
  await login(page)
  const mobile = info.project.name === "mobile"
  const name = mobile ? "Ana Río" : "Eva Lago"
  const today = localDate(new Date())
  const start = mobile ? "B3" : "B1"
  const dest = mobile ? "B4" : "B2"
  const cell = (unit: string, d: string) =>
    page.getByRole("button", { name: unit + " " + d, exact: true })
  const bar = (unit: string) =>
    page.getByRole("button", { name: "Reserva " + name + " " + unit })
  const frames: string[] = []
  page.on("framenavigated", (f) => {
    if (f === page.mainFrame()) frames.push(f.url())
  })
  await cell(start, today).click()
  await page.getByLabel("Nombre y apellido").fill(name)
  await page.getByRole("button", { name: "Crear reserva" }).click()
  await expect(bar(start)).toBeVisible()
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    .toBe(true)
  const position = await bar(start).boundingBox()
  const target = await cell(dest, today).boundingBox()
  await page.mouse.move(position!.x + 40, position!.y + 20)
  await page.mouse.down()
  await page.mouse.move(target!.x + 40, target!.y + 25, { steps: 8 })
  await page.mouse.up()
  await expect(bar(dest)).toBeVisible()
  const end = await bar(dest).locator('[data-edge="end"]').boundingBox()
  await page.mouse.move(end!.x + 5, end!.y + 20)
  await page.mouse.down()
  await page.mouse.move(end!.x + 113, end!.y + 20, { steps: 8 })
  await page.mouse.up()
  await expect.poll(async () => (await bar(dest).boundingBox())?.width).toBeGreaterThan(190)
  await bar(dest).click({ position: { x: 40, y: 20 } })
  const modal = page.getByRole("dialog")
  await expect(modal.getByText(/Estadía ampliada/)).toBeVisible()
  const code = (await modal.getByRole("heading", { name: /Reserva ·/ }).innerText()).split(
    " · ",
  )[1]
  await modal.getByRole("button", { name: "Cancelar reserva" }).click()
  await modal.getByRole("button", { name: "Confirmar cancelación" }).click()
  await expect(bar(dest)).toHaveCount(0)
  const events = await (
    await request.post("http://127.0.0.1:3102/audit", { data: { code } })
  ).json()
  expect(events.map((e: { action: string }) => e.action)).toEqual([
    "create",
    "move",
    "move",
    "cancel",
  ])
  expect(
    events.every(
      (e: { actor_id: string }) => e.actor_id === "20000000-0000-4000-8000-000000000001",
    ),
  ).toBe(true)
  expect(frames).toEqual([])
  await cell(dest, shift(today, 1)).click()
  await expect(page.getByRole("dialog", { name: "Nueva reserva" })).toBeVisible()
})

test("otra sesión recibe el bloqueo y la tarifa por rango", async ({
  page,
  context,
}, info) => {
  const mobile = info.project.name === "mobile"
  await login(page)
  const other = await context.newPage()
  await other.goto("/panel")
  await expect(other.getByLabel("En vivo")).toBeVisible()
  const today = localDate(new Date())
  await page.getByRole("button", { name: "B1 " + today }).click()
  const modal = page.getByRole("dialog")
  await modal.getByRole("button", { name: "Bloqueo", exact: true }).click()
  await modal.getByLabel("Motivo").fill("Pintura")
  await modal.getByText("Crear bloqueo").click()
  await expect(other.getByText("Pintura")).toBeVisible()
  await other.getByText("Pintura").click()
  await other.getByRole("button", { name: "Quitar bloqueo" }).click()
  await expect(page.getByText("Pintura")).toHaveCount(0)
  await page.getByRole("button", { name: "Tarifa Bungalow Estándar " + today }).click()
  await modal.getByLabel("Hasta inclusive").fill(shift(today, 1))
  await modal.getByLabel("Precio por noche").fill(mobile ? "88000" : "87000")
  await modal.getByLabel("Estadía mínima").fill("1")
  await modal.getByRole("button", { name: "Guardar tarifa" }).click()
  await expect(
    other.getByRole("button", { name: "Tarifa Bungalow Estándar " + shift(today, 1) }),
  ).toContainText(mobile ? "$ 88.000" : "$ 87.000")
  await other.close()
})

test("la ficha actualiza notas, pagos y estado de la estadía", async ({ page }, info) => {
  await login(page)
  const unit = info.project.name === "desktop" ? "B2" : "B4"
  const name = "Clara " + unit
  await page.getByRole("button", { name: unit + " " + localDate(new Date()) }).click()
  await page.getByLabel("Nombre y apellido").fill(name)
  await page.getByRole("button", { name: "Crear reserva" }).click()
  await page.getByRole("button", { name: "Reserva " + name + " " + unit }).click()
  const dialog = page.getByRole("dialog")
  await dialog.getByLabel("Notas internas").fill("Llegan después del mediodía")
  await dialog.getByText("Guardar notas").click()
  await expect(dialog.getByText(/Notas actualizadas/)).toBeVisible()
  await dialog.getByText("Registrar pago", { exact: true }).click()
  await dialog.getByLabel("Importe ($)").fill("1400")
  await dialog.getByText("Guardar pago").click()
  await expect(dialog.getByText(/Pagos acreditados/)).toContainText("$ 1.400")
  await dialog.getByText("Marcar check-in").click()
  await dialog.getByText("Marcar check-out").click()
  await expect(dialog.getByText("Finalizada", { exact: true })).toBeVisible()
  await dialog.getByRole("button", { name: "Cerrar", exact: true }).click()
  await expect(page.getByRole("button", { name: "Reserva " + name + " " + unit })).toHaveCount(
    0,
  )
})

test("reservas filtradas, ficha, inicio y métricas comparten el historial", async ({
  page,
}, info) => {
  await login(page)
  const mobile = info.project.name === "mobile"
  const name = mobile ? "Rosa Estero" : "Inés Pampa"
  const click = (label: string) =>
    page
      .getByRole("button", { name: label, exact: true })
      .filter({ visible: true })
      .first()
      .click({ timeout: 5000 })
  const go = async (label: string) => {
    if (mobile && label !== "Reservas") await click("Más")
    await click(label)
    await expect(page.getByRole("heading", { name: label, exact: true })).toBeVisible()
  }
  const unit = mobile ? "B4" : "B2"
  await click(unit + " " + shift(localDate(new Date()), 4))
  await page.getByLabel("Nombre y apellido").fill(name)
  await click("Crear reserva")
  await expect(
    page.getByRole("button", { name: "Reserva " + name + " " + unit }),
  ).toBeVisible()
  await go("Reservas")
  await click("Próximas")
  await page.getByPlaceholder("Nombre o código").fill(name)
  await expect(page.getByText("1 reserva", { exact: true })).toBeVisible()
  const download = page.waitForEvent("download")
  await click("Exportar CSV")
  expect((await download).suggestedFilename()).toBe("reservas.csv")
  await go("Clientes")
  await page.getByText(name, { exact: true }).click()
  await page.getByLabel("Preferencias").fill("Sin gluten")
  await click("Guardar ficha")
  await expect(page.getByText("Ficha guardada.")).toBeVisible()
  await click("Cerrar")
  await go("Inicio")
  await expect(page.getByText("Próximos 7 días")).toBeVisible()
  await go("Métricas")
  await page.getByLabel("Hasta", { exact: true }).fill(shift(localDate(new Date()), 6))
  await expect(page.getByText("ADR", { exact: true })).toBeVisible()
  await expect(page.getByText("Directa", { exact: true })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
})
