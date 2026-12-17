import { test, expect } from "@playwright/test"
import { execFileSync } from "node:child_process"
const p = "10000000-0000-4000-8000-000000000001"
const b = "30000000-0000-4000-8000-000000000015"
const path = (id: string, property: string) =>
  "/panel/reservas/" + id + "/imprimir?p=" + property

test("ficha de reserva privada en A4 y A5", async ({ page }, info) => {
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill("panel@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  await expect(page.getByTestId("timeline")).toBeVisible()
  const foreign = "50000000-0000-4000-8000-000000000015"
  for (const url of [
    path(foreign, "40000000-0000-4000-8000-000000000015"),
    path(foreign, p),
  ]) {
    const response = await page.request.get(url)
    expect(response.status()).toBe(404)
    expect(await response.text()).not.toContain("PRIVADO")
  }
  await page.goto(path(b, p))
  const sheet = page.getByRole("article")
  await expect(sheet).toContainText("Clara Molina")
  await expect(sheet).toContainText("AC-7284")
  await expect(sheet).toContainText("$ 390.000")
  await expect(page.getByRole("button", { name: "A4" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  for (const format of ["A4", "A5"] as const) {
    await page.getByRole("button", { name: format }).click()
    await page.emulateMedia({ media: "print" })
    await page.evaluate(() => document.fonts.ready.then(() => true))
    const pdf = await page.pdf({
      format,
      preferCSSPageSize: true,
      path: info.outputPath(format + ".pdf"),
    })
    const text = execFileSync("pdftotext", ["-layout", "-", "-"], {
      input: pdf,
      encoding: "utf8",
    }).replace(/\s+/g, " ")
    expect(text).toContain("AC-7284")
    expect(text).toContain("Clara Molina")
    expect(text).toMatch(/Saldo a pagar en el alojamiento\s+\$ 390\.000/)
    expect(text).toContain("nosquedamos.com.ar")
    expect(text).not.toContain("Volver a la reserva")
    // Poppler puede separar las letras de los títulos con espaciado tipográfico.
    const compact = text.replace(/\s/g, "").toUpperCase()
    if (format === "A4") {
      expect(compact).toContain("DETALLEPORNOCHE")
      expect(compact).toContain("$120.000")
    } else {
      expect(compact).not.toContain("DETALLEPORNOCHE")
      expect(compact).not.toContain("$120.000")
    }
    const meta = execFileSync("pdfinfo", ["-"], {
      input: pdf,
      encoding: "utf8",
      env: { ...process.env, LC_ALL: "C" },
    })
    expect(meta).toMatch(/Pages:\s+1\b/)
    const size = meta.match(/Page size:\s+([\d.]+) x ([\d.]+)/)
    const [width, height] = format === "A4" ? [595, 842] : [420, 595]
    expect(Math.abs(Number(size?.[1]) - width)).toBeLessThan(2)
    expect(Math.abs(Number(size?.[2]) - height)).toBeLessThan(2)
    await page.emulateMedia({ media: "screen" })
  }
  await page.reload()
  await expect(page.getByRole("button", { name: "A5" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await page.getByText("Volver a la reserva").click()
  const modal = page.getByRole("dialog", { name: /AC-7284/ })
  await expect(modal.getByRole("link", { name: "Imprimir" })).toHaveAttribute(
    "href",
    path(b, p),
  )
  await expect(modal.getByRole("link", { name: "Imprimir" })).toHaveAttribute(
    "target",
    "_blank",
  )
  const tab = page.context().waitForEvent("page")
  await modal.getByRole("link", { name: "Imprimir" }).click()
  const popup = await tab
  await expect(popup.getByRole("article")).toContainText("AC-7284")
  await expect(popup.getByRole("button", { name: "A5" })).toHaveAttribute(
    "aria-pressed",
    "true",
  )
  await popup.close()
})
