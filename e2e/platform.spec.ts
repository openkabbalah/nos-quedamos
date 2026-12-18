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

test("alta de demo y activación desde administración", async ({ page, request }, info) => {
  const slug = "prospecto-" + info.project.name
  await page.goto("/admin")
  await page.getByLabel("Correo electrónico").fill("platform@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  await page.getByText("Preparar demo", { exact: true }).click()
  await page.getByLabel("Datos del alojamiento en JSON").fill(
    JSON.stringify({
      name: slug,
      slug,
      whatsapp: "5491100000000",
      types: [{ name: "Doble", capacity: 2, base_price: 5000000, units: ["S1"] }],
    }),
  )
  await page.getByRole("button", { name: "Crear demo e importar fotos" }).click()
  const row = page.locator("article").filter({ hasText: slug })
  const link = row.locator('a[href*="/vista/"]')
  await expect(link).toBeVisible()
  const path = new URL((await link.getAttribute("href"))!).pathname
  expect((await request.get(path)).status()).toBe(200)
  expect((await request.get("/" + slug)).status()).toBe(404)
  await row.getByLabel("Correo del dueño").fill("staff@example.test")
  await row.getByRole("button", { name: "Activar", exact: true }).click()
  await expect(row).toContainText("Fundador #")
  expect((await request.get(path)).status()).toBe(404)
  expect((await request.get("/" + slug)).status()).toBe(200)
})

test("el contador de auditoría coincide con los problemas visibles", async ({ page }) => {
  await page.goto("/admin")
  await page.getByLabel("Correo electrónico").fill("platform@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  const link = page.getByRole("link", { name: /^Auditoría/ })
  await expect(link).toHaveText(/^Auditoría( · \d+)?$/)
  const n = Number((await link.innerText()).split(" · ")[1] ?? 0)
  await link.click()
  await expect(page.getByRole("heading", { name: "Auditoría de reservas" })).toBeVisible()
  await expect(page.locator("main > p")).toContainText(
    n ? n + " problema" : "No hay problemas detectados",
  )
  await expect(page.locator("main li")).toHaveCount(Math.min(n, 50))
})
