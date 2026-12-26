import { test, expect, type Page } from "@playwright/test"

async function findUnits(page: Page, date: string) {
  await page.goto("/alma-calma")
  await expect(page.getByRole("heading", { name: "Alma Calma" })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
  await page.getByRole("button", { name: /Llegada/ }).click()
  await page.getByRole("button", { name: "Mes siguiente" }).click()
  await page.getByRole("button", { name: date }).click()
  await page
    .getByRole("button", {
      name: date.slice(0, 8) + String(Number(date.slice(-2)) + 5).padStart(2, "0"),
    })
    .click()
  await expect(page.getByText("¿Quiénes viajan?")).toBeVisible()
  await page.getByRole("dialog").getByRole("button", { name: "Ver disponibilidad" }).click()
}
async function checkout(page: Page, date: string) {
  await findUnits(page, date)
  await page.getByRole("button", { name: "Elegir", exact: true }).first().click()
  await page.getByLabel("Canasta de bienvenida").fill("1")
  await page.getByLabel("Cupón").fill("SIERRAS")
  await page.getByRole("button", { name: "Aplicar cambios" }).click()
  await expect(page.getByText("Cupón aplicado")).toBeVisible()
  await page.getByRole("button", { name: "Continuar", exact: true }).click()
  for (const [name, value] of Object.entries({
    name: "Ana",
    surname: "Pérez",
    email: "ana@example.test",
    emailAgain: "ana@example.test",
    phone: "91111111111",
    phoneAgain: "91111111111",
  })) {
    await page.locator('input[name="' + name + '"]').fill(value)
  }
  await page.getByRole("button", { name: "Continuar al pago" }).click()
  await expect(page.getByText("Tu lugar está reservado.", { exact: false })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
}
function arrival(day: number) {
  const now = new Date(
    new Date().toLocaleDateString("sv-SE", { timeZone: "America/Argentina/Cordoba" }) +
      "T12:00:00Z",
  )
  now.setUTCMonth(now.getUTCMonth() + 1, day)
  return now.toISOString().slice(0, 10)
}
const fixture = "http://127.0.0.1:3102/"
test("transferencia completa y seña neta", async ({ page, request }, info) => {
  const reduced = info.project.name === "mobile"
  await page.emulateMedia({ reducedMotion: reduced ? "reduce" : "no-preference" })
  const date = arrival(info.project.name === "desktop" ? 1 : 7)
  await checkout(page, date)
  await expect(page.getByText("alma.calma.demo")).toBeVisible()
  if (info.project.name === "desktop") {
    await page.getByLabel(/Comprobante opcional/).setInputFiles({
      name: "recibo.pdf",
      mimeType: "application/pdf",
      buffer: Buffer.from("%PDF-1.4\n%%EOF"),
    })
  }
  await page.getByLabel(/Declaro haber/).check()
  await page.getByLabel(/Acepto los términos/).check()
  await page.getByRole("button", { name: "Confirmar transferencia" }).click()
  await expect(page.getByRole("heading", { name: "Pendiente de verificación" })).toBeVisible()
  const canvas = page.locator("canvas[aria-hidden=true]")
  if (!reduced) {
    await expect(canvas).toHaveCSS("pointer-events", "none")
    await expect(canvas).toHaveCount(0)
  } else {
    await expect
      .poll(() =>
        page.evaluate(() =>
          Object.keys(sessionStorage).some((key) => key.startsWith("celebrated:")),
        ),
      )
      .toBe(true)
    await expect(canvas).toHaveCount(0)
  }
  await expect(page.getByText(/A pagar en el alojamiento/)).toContainText("$ 291.600")
  const rows = await (await request.post(fixture + "state", { data: { date } })).json()
  if (info.project.name === "desktop") expect(rows[0].receipt).toMatch(/\.pdf$/)
  else expect(rows[0].receipt).toBeNull()
  expect(rows).toMatchObject([
    { status: "pending", method: "transfer", holds: 0, total: "36000000", deposit: "6840000" },
  ])
})
test("el vencimiento del hold libera la unidad", async ({ page, request }, info) => {
  const date = arrival(info.project.name === "desktop" ? 13 : 19)
  await checkout(page, date)
  const stock = async () => {
    const d = new Date(date)
    d.setUTCDate(d.getUTCDate() + 5)
    const options = await (
      await request.post(fixture + "rest/v1/rpc/booking_options", {
        data: {
          p_request: {
            propertyId: "10000000-0000-4000-8000-000000000001",
            adults: 2,
            children: 0,
            pets: 0,
            babies: 0,
            extras: [],
            checkIn: date,
            checkOut: d.toISOString().slice(0, 10),
          },
        },
      })
    ).json()
    return options[0].units[0].available
  }
  expect(await stock()).toBe(1)
  await request.post(fixture + "expire", { data: { date } })
  expect(await stock()).toBe(2)
  const rows = await (await request.post(fixture + "state", { data: { date } })).json()
  expect(rows).toMatchObject([{ status: "expired", holds: 0 }])
})

test("WhatsApp deja la reserva pendiente y abre el resumen", async ({
  page,
  context,
  request,
}, info) => {
  const date = arrival(info.project.name === "desktop" ? 2 : 8)
  await context.route("https://wa.me/**", (route) =>
    route.fulfill({ body: "WhatsApp de prueba" }),
  )
  await checkout(page, date)
  await page.getByRole("button", { name: "WhatsApp", exact: true }).click()
  await page.getByLabel(/Acepto los términos/).check()
  const popup = context.waitForEvent("page")
  await page.getByRole("button", { name: "Reservar por WhatsApp" }).click()
  const chat = await popup
  await chat.waitForURL("https://wa.me/**")
  const [row] = await (await request.post(fixture + "state", { data: { date } })).json()
  expect(row).toMatchObject({ status: "pending", method: null, holds: 0 })
  expect(new URL(chat.url()).searchParams.get("text")).toContain(row.code)
  await chat.close()
})

test("la demo permite cotizar sin publicar el slug ni bloquear unidades", async ({
  page,
  request,
}) => {
  const { demo_token } = await (await request.get(fixture + "demo")).json()
  expect((await request.get("/vista-sierra")).status()).toBe(404)
  await page.goto("/vista/" + demo_token)
  await expect(page.getByRole("link", { name: "Escribinos por WhatsApp" })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex,nofollow",
  )
  await expect(
    page.getByText(/Vista previa preparada por Nos Quedamos para Vista Sierra/),
  ).toBeVisible()
  await expect(page.getByText("Cabaña del lago", { exact: true })).toBeVisible()
  const date = arrival(22)
  await page.getByRole("button", { name: /Llegada/ }).click()
  await page.getByRole("button", { name: "Mes siguiente" }).click()
  await page.getByRole("button", { name: date }).click()
  await page.getByRole("button", { name: arrival(24) }).click()
  await expect(page.getByText("¿Quiénes viajan?")).toBeVisible()
  await page.getByRole("dialog").getByRole("button", { name: "Ver disponibilidad" }).click()
  await page.getByRole("button", { name: "Elegir", exact: true }).first().click()
  await page.getByRole("button", { name: "Continuar", exact: true }).click()
  for (const [name, value] of Object.entries({
    name: "Ana",
    surname: "Pérez",
    email: "ana@example.test",
    emailAgain: "ana@example.test",
    phone: "91111111111",
    phoneAgain: "91111111111",
  }))
    await page.locator('input[name="' + name + '"]').fill(value)
  await page.getByRole("button", { name: "Continuar al pago" }).click()
  await expect(page.getByText("Fin de la vista previa")).toBeVisible()
  await expect(page.getByText("Transferencia", { exact: true })).toHaveCount(0)
})

test("muestra el contacto y las formas de reservar disponibles", async ({ page }) => {
  await page.goto("/alma-calma")
  await expect(
    page.getByRole("link", { name: "Escribinos por WhatsApp" }).locator("svg"),
  ).toBeVisible()
  await page.getByRole("link", { name: "Más formas de reservar" }).click()
  await expect(page.getByRole("heading", { name: "Más formas de reservar" })).toBeVisible()
  await page.getByText("¿Vienen 10 o más?", { exact: false }).click()
  await expect(page.getByRole("button", { name: "Pedir presupuesto" })).toBeVisible()
  await expect(page.getByText("Comprá un voucher para regalar.")).toHaveCount(0)
})

test("galería ampliada, foco y foto actual de la unidad", async ({ page }) => {
  await page.goto("/alma-calma")
  const open = page.getByRole("button", { name: "Ver las 4 fotos" })
  await open.click()
  const dialog = page.getByRole("dialog", { name: "Fotos del alojamiento" })
  const counter = dialog.getByRole("status")
  await expect(counter).toHaveText("1 / 4")
  await page.keyboard.press("Shift+Tab")
  await expect(dialog.getByRole("button", { name: "Foto siguiente" })).toBeFocused()
  await page.keyboard.press("Tab")
  await expect(dialog.getByRole("button", { name: "Cerrar fotos" })).toBeFocused()
  await page.keyboard.press("ArrowRight")
  await expect(counter).toHaveText("2 / 4")
  await dialog.getByRole("button", { name: "Foto anterior" }).click()
  await expect(counter).toHaveText("1 / 4")
  await page.keyboard.press("Escape")
  await expect(dialog).toHaveCount(0)
  await expect(open).toBeFocused()
  await findUnits(page, arrival(22))
  const card = page
    .getByRole("article")
    .filter({ has: page.getByRole("button", { name: "Elegir", exact: true }) })
    .first()
  await card.getByRole("button", { name: "Foto siguiente" }).click()
  await expect(dialog).toHaveCount(0)
  await card.getByRole("button", { name: /Ampliar foto/ }).click()
  await expect(counter).toHaveText("2 / 2")
  await expect(dialog.getByRole("img")).toHaveAttribute("src", "/demo/alma-2.jpg")
  await dialog.dispatchEvent("touchstart", {
    touches: [{ identifier: 1, clientX: 210, clientY: 200 }],
  })
  await dialog.dispatchEvent("touchend", {
    changedTouches: [{ identifier: 1, clientX: 80, clientY: 200 }],
  })
  await expect(counter).toHaveText("1 / 2")
  await dialog.click({ position: { x: 3, y: 3 } })
  await expect(dialog).toHaveCount(0)
  await card.getByRole("button", { name: "Elegir", exact: true }).click()
  await expect(page.getByRole("heading", { name: "Adicionales" })).toBeVisible()
  await expect(dialog).toHaveCount(0)
})

test("desde un bungalow, conserva la elección, muestra el ahorro y permite corregir fechas", async ({
  page,
}) => {
  await page.goto("/alma-calma")
  await expect(page.getByText("Empezá acá: elegí tus fechas")).toBeVisible()
  await page.getByRole("button", { name: "Bungalow Superior", exact: true }).click()
  const modal = page.getByRole("dialog")
  await expect(modal.getByText("Bungalow Superior")).toBeVisible()
  await expect(modal.getByRole("button", { name: "Continuar" })).toBeDisabled()
  await modal.getByLabel("Mes siguiente").click()
  await modal.getByLabel(arrival(18)).click()
  await expect(modal.getByLabel(arrival(23))).toHaveAttribute(
    "aria-describedby",
    "promo-calendar",
  )
  await modal.getByLabel(arrival(23)).click()
  await expect(modal.getByText("¿Quiénes viajan?")).toBeVisible()
  await modal.getByRole("button", { name: "Ver disponibilidad" }).click()
  const primera = page.getByRole("article").first()
  await expect(primera.getByText("La que elegiste")).toBeVisible()
  await expect(primera.getByRole("heading")).toContainText("Bungalow Superior")
  await expect(primera.locator("del")).toHaveText("$ 600.000")
  await expect(primera.getByText("Ahorrás $ 60.000 (-10%)")).toBeVisible()
  await expect(primera.getByText(/En Booking/)).toHaveCount(0)
  await page.getByRole("button", { name: "Cambiar fechas o huéspedes" }).click()
  await page.getByRole("button", { name: /Llegada/ }).click()
  await expect(modal.getByRole("button", { name: "Ver disponibilidad" })).toBeEnabled()
})

test("si no hay lugar, conserva fechas y permite corregir el grupo en el modal", async ({
  page,
}) => {
  await page.goto("/alma-calma")
  await page.getByRole("button", { name: "Ver fechas con promo" }).click()
  const modal = page.getByRole("dialog")
  await modal.getByLabel("Mes siguiente").click()
  await modal.getByLabel(arrival(18)).click()
  await modal.getByLabel(arrival(23)).click()
  for (let i = 0; i < 11; i++) await modal.getByLabel("Sumar Adultos").click()
  await modal.getByRole("button", { name: "Ver disponibilidad" }).click()
  await expect(modal.getByRole("alert")).toContainText("No hay lugar")
  await expect(modal.getByLabel("Restar Adultos")).toBeEnabled()
})

test("las tres portadas Pro conservan la cabaña en el calendario", async ({
  page,
  request,
}) => {
  const { demo_token } = await (await request.get(fixture + "demo")).json()
  await page.goto("/vista/" + demo_token)
  for (const look of ["Galería", "Explorar", "Compacta"]) {
    await page.getByRole("button", { name: look + " · Pro" }).click()
    await page
      .getByRole("button", { name: /Cabaña del lago/ })
      .first()
      .click()
    await expect(page.getByRole("dialog")).toContainText("Cabaña del lago")
    await page.keyboard.press("Escape")
  }
})

test("recargar en el pago conserva los datos de la seña", async ({ page, request }, info) => {
  const date = arrival(info.project.name === "desktop" ? 21 : 23)
  await checkout(page, date)
  await page.reload()
  await expect(page.getByText("Tu lugar está reservado.", { exact: false })).toBeVisible()
  await expect(page.getByText("alma.calma.demo")).toBeVisible()
  // Libera la unidad para no pisar los demás casos.
  await request.post(fixture + "expire", { data: { date } })
})
