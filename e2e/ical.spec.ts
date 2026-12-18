import { test, expect } from "@playwright/test"
import { localDate } from "../lib/dates"
import { shift } from "../lib/panel"

test("Airbnb distingue una reserva de un bloqueo y permite verlos sin editarlos", async ({
  page,
  request,
}) => {
  const fixture = "http://127.0.0.1:3102/ical-fixture"
  const today = localDate(new Date())
  const day = (n: number) => shift(today, n).replaceAll("-", "")
  const url = "https://www.airbnb.com/hosting/reservations/details/ABC123"
  const body = [
    "BEGIN:VCALENDAR",
    "BEGIN:VEVENT",
    "UID:reserva",
    "DTSTART:" + day(1),
    "DTEND:" + day(3),
    "SUMMARY:Reserved",
    "DESCRIPTION:Reservation URL: " + url + "\\nPhone Number (Last 4 Digits): 0071",
    "END:VEVENT",
    "BEGIN:VEVENT",
    "UID:bloqueo",
    "DTSTART:" + day(3),
    "DTEND:" + day(4),
    "SUMMARY:Airbnb (Not available)",
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
  try {
    const response = await request.post(fixture, { data: { body } })
    expect(await response.json()).toMatchObject({ events: 2 })
    await page.goto("/panel")
    await page.getByLabel("Correo electrónico").fill("panel@example.test")
    await page.getByLabel("Contraseña").fill("demo-local")
    await page.getByRole("button", { name: "Iniciar sesión" }).click()
    const timeline = page.getByTestId("timeline")
    const reserva = timeline.getByRole("button", { name: /Reserva.*Airbnb.*iCal/ })
    const bloqueo = timeline.getByRole("button", { name: /Bloqueado.*Airbnb.*iCal/ })
    await expect(reserva).toBeVisible()
    await expect(bloqueo).toBeVisible()
    await expect(reserva).not.toContainText("Bloqueado")
    await reserva.click()
    const dialog = page.getByRole("dialog", { name: "Detalle de iCal" })
    await expect(dialog).toContainText("Airbnb · B1")
    await expect(dialog).toContainText("2 noches")
    await expect(dialog).toContainText("0071")
    await expect(dialog).toContainText("Última sincronización")
    await expect(dialog).toContainText("Airbnb no comparte el nombre del huésped")
    await expect(dialog).toContainText("Plan → Airbnb y Booking")
    const link = dialog.getByRole("link", { name: "Ver en Airbnb" })
    await expect(link).toHaveAttribute("href", url)
    await expect(link).toHaveAttribute("rel", "noopener noreferrer")
    await expect(link).toHaveAttribute("target", "_blank")
    await expect(dialog.getByRole("button")).toHaveCount(1)
    await dialog.getByLabel("Cerrar").click()
    await bloqueo.click()
    await expect(dialog).toContainText("Bloqueo · Solo lectura")
    await expect(dialog).toContainText("1 noche")
    await expect(dialog.getByRole("link")).toHaveCount(0)
    await expect(dialog).not.toContainText("teléfono")
    await expect(dialog.getByRole("button")).toHaveCount(1)
  } finally {
    await request.post(fixture, { data: {} })
  }
})
