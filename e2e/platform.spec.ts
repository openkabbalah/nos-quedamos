import { test, expect } from "@playwright/test"
test("alta asistida, importación y soporte en menos de diez minutos", async ({
  page,
}, info) => {
  const name = "Posada " + info.project.name
  await page.goto("/admin")
  await page.getByLabel("Correo electrónico").fill("platform@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  await page.getByText("+ Nuevo alojamiento").click({ timeout: 6000 })
  const form = page.locator("main > details")
  for (const [key, value] of Object.entries({
    name,
    slug: "posada-" + info.project.name,
    email: "staff@example.test",
    plan: "Inicial",
    location: "Córdoba",
    monthly: "9000",
  }))
    await form.locator('[name="' + key + '"]').fill(value)
  const file = (csv: string) => ({
    name: "alta.csv",
    mimeType: "text/csv",
    buffer: Buffer.from(csv),
  })
  await form
    .locator('[name="csv"]')
    .setInputFiles(file("unit,type,capacity,price\nA,Doble,2,50000"))
  await form.getByRole("button", { name: /Crear e invitar/ }).click()
  const card = page.locator("article").filter({ hasText: name })
  await expect(card).toContainText("1 unidades")
  await card.getByText("Importar reservas", { exact: true }).first().click()
  const day = new Date()
  const date = (n: number) => new Date(day.getTime() + 86400000 * n).toISOString().slice(0, 10)
  await card
    .locator('[name="csv"]')
    .setInputFiles(
      file(
        "code,unit,name,email,phone,check_in,check_out,adults,total,paid,status,channel\nDEMO,A,Luz,,, " +
          date(1) +
          "," +
          date(3) +
          ",1,100000,20000,confirmed,direct",
      ),
    )
  await card.getByRole("checkbox").check()
  await card.getByRole("button", { name: "Importar reservas" }).click()
  await expect(card).toContainText("1 reservas")
  await card.getByText("Ver como · soporte").click()
  await card.getByLabel("Motivo o número de caso").fill("Prueba")
  await card.getByRole("button", { name: "Abrir calendario auditado" }).click()
  await expect(page.getByText(/Luz · DEMO/)).toBeVisible()
})
