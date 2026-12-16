import { test, expect } from "@playwright/test"

test("el retorno de MP usa el estado del servidor y espera al webhook", async ({
  page,
  request,
}, info) => {
  const db = "http://127.0.0.1:3102"
  const post = async (path: string, data: object) => {
    const response = await request.post(db + path, { data })
    expect(response.ok()).toBeTruthy()
    return response.json()
  }
  const month = info.project.name === "mobile" ? "06" : "05"
  const r = {
    propertyId: "10000000-0000-4000-8000-000000000001",
    checkIn: "2098-" + month + "-10",
    checkOut: "2098-" + month + "-13",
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
  const url = "/alma-calma?payment_id=123&external_reference=" + reference
  await page.goto(url + "&collection_status=approved")
  await expect(page.getByText("No pudimos procesar el pago")).toBeVisible()
  await expect(page.locator("meta[name=robots][content*=noindex]")).toBeAttached()
  await page.evaluate(
    (value) => sessionStorage.setItem("mp:alma-calma", value),
    JSON.stringify({
      hold: { ...hold, alias: null, cbu: null, mercadoPago: true },
      selected,
      r,
    }),
  )
  await page.getByRole("button", { name: "Reintentar" }).click()
  await expect(page.getByText(/Tu lugar está reservado/)).toBeVisible()
  await post("/mp-retry", { reference })
  await page.goto(url + "&status=rejected")
  await expect(page.getByText("Estamos confirmando tu pago")).toBeVisible()
  await expect(page.getByRole("link", { name: /WhatsApp/ })).toBeVisible()
  const burst = page.locator("canvas[aria-hidden=true]")
  await expect(burst).toHaveCount(0)
  await post("/mp-test", { reference })
  await expect(page.getByText("¡Reserva confirmada!")).toBeVisible({ timeout: 10000 })
  await expect(burst).toHaveCount(1)
  await expect(page.getByText(hold.code)).toBeVisible()
  await expect
    .poll(() =>
      page.evaluate((code) => sessionStorage.getItem("celebrated:" + code), hold.code),
    )
    .toBe("1")
  await page.reload()
  await expect(page.getByText("¡Reserva confirmada!")).toBeVisible()
  await expect(burst).toHaveCount(0)
  await expect(page.getByRole("link", { name: "Agregar al calendario" })).toHaveAttribute(
    "download",
    "reserva.ics",
  )
  await expect(page.getByRole("link", { name: "Volver al inicio" })).toHaveAttribute(
    "href",
    "/alma-calma",
  )
})
