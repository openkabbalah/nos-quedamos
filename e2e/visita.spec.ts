import { test, expect } from "@playwright/test"
test("check-in de dos adultos y bienvenida privada", async ({ page, request }, info) => {
  const db = "http://127.0.0.1:3102"
  const post = async (path: string, data: object) => {
    const response = await request.post(db + path, { data })
    expect(response.ok()).toBeTruthy()
    return response.json()
  }
  const month = info.project.name === "mobile" ? "06" : "05"
  const r = {
    propertyId: "10000000-0000-4000-8000-000000000001",
    checkIn: "2097-" + month + "-10",
    checkOut: "2097-" + month + "-13",
    adults: 2,
    children: 0,
    babies: 0,
    pets: 0,
    extras: [],
  }
  const [selected] = await post("/rest/v1/rpc/booking_options", { p_request: r })
  const hold = await post("/rest/v1/rpc/begin_checkout", {
    p_request: r,
    p_ref: selected.ref,
    p_contact: { name: "Ana", email: "ana@example.test", phone: "+5491100000000" },
  })
  const { reference } = await post("/mp-test", { token: hold.token })
  await post("/mp-test", { reference })
  const { arrival: token } = await post("/arrival-test", { code: hold.code })
  await page.goto("/visita/" + token)
  await page.getByRole("button", { name: "Continuar" }).click()
  await expect(page.locator("form").getByRole("alert")).toContainText("DNI")
  await page.locator("[name=dni]").first().fill("12345678")
  await page.locator("[name=dni]").last().fill("87654321")
  const next = page.getByRole("button", { name: "Continuar" })
  await next.click()

  await page.locator("[name=time]").fill("15:00")
  await next.click()

  await page.locator("[name=rules]").check()
  await page.getByRole("button", { name: "Enviar" }).click()
  await expect(page.locator("form").getByRole("alert")).toContainText("firma")
  const c = page.locator("canvas")
  await c.scrollIntoViewIfNeeded()
  const b = (await c.boundingBox())!
  await page.mouse.move(b.x + 30, b.y + 35)
  await page.mouse.down()
  await page.mouse.move(b.x + 95, b.y + 56, { steps: 6 })
  await page.mouse.up()
  await page.getByRole("button", { name: /Enviar/ }).click()
  await page.waitForURL(/ok=1/)
  await expect(page.getByRole("link", { name: "Agregar al calendario" })).toHaveAttribute(
    "download",
    "reserva.ics",
  )
  await expect(page.getByRole("link", { name: /Google Maps/ })).toBeVisible()
  await expect(page.getByRole("link", { name: "WhatsApp" })).toBeVisible()
  await expect(page.locator("canvas[aria-hidden=true]")).toHaveCount(1)
  await page.reload()
  await expect(page.getByText("Ya está todo listo")).toBeVisible()

  await page.context().clearCookies()
  await page.goto("/visita/" + token + "?ok=1")
  await expect(page.getByText("Ya está todo listo")).toHaveCount(0)
  await page.goto("/visita/" + token)
  await expect(page.locator("[name=dni]")).toHaveCount(0)
})
