import { test, expect } from "@playwright/test"
test("publicar, moderar, consultar y retirar un aviso con su enlace privado", async ({
  page,
}, info) => {
  const name = "Refugio " + info.project.name
  await page.goto("/alojamientos/publicar")
  for (const [k, v] of Object.entries({
    name,
    locality: "Cosquín",
    province: "Córdoba",
    description: "Casa con jardín",
    whatsapp: "5493511234567",
    email: "privado@example.test",
    arrival: "15:00",
    departure: "10:00",
    capacity: "3",
    price: "10000",
  }))
    await page
      .locator('form [name="' + k + '"]')
      .first()
      .fill(v)
  await page.locator("input[type=file]").setInputFiles({
    name: "prueba.png",
    mimeType: "image/png",
    buffer: await page.screenshot(),
  })
  await page.getByLabel(/Autorizo publicar/).check()
  await page.getByText("Ver vista previa").click()
  await expect(page.getByText(name, { exact: true })).toBeVisible()
  await page.getByText("Enviar a revisión").click()
  const link = page.locator('a[href*="gestionar#"]')
  await expect(link).toBeVisible()
  const href = await link.getAttribute("href")
  await page.goto("/admin")
  await page.getByLabel("Correo electrónico").fill("platform@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  await page.getByRole("link", { name: "Avisos gratuitos" }).click()
  const card = page.getByRole("article").filter({ hasText: name })
  await card.getByText("Aprobar").click()
  await expect(card).toContainText("publicado")
  await page.goto("/alojamientos?zona=cosquin&desde=2099-02-01&hasta=2099-02-04")
  await expect(page.getByText("Sin disponibilidad confirmada")).toBeVisible()
  await page.getByRole("link", { name: new RegExp(name) }).click()
  await expect(page.getByText("Consultar por WhatsApp")).toBeVisible()
  await expect(page.locator("body")).not.toContainText("privado@example.test")
  for (let i = 0; i < 2; i++) {
    const res = await page.request.post(page.url() + "/consultar", { maxRedirects: 0 })
    expect(res.status()).toBe(303)
  }
  const path = new URL(page.url()).pathname
  const sitemap = async () => (await page.request.get("/sitemap.xml")).text()
  expect(await sitemap()).toContain(path)
  await page.goto(href!)
  await expect(page.getByText("Te consultó 1 persona este mes")).toBeVisible()
  await page.getByLabel("Descripción").fill("Casa con patio")
  await page.getByLabel(/Autorizo publicar/).check()
  await page.getByText("Ver vista previa").click()
  await page.getByText("Enviar a revisión").click()
  await page.getByText("Volver a mi aviso").click()
  await expect(page.getByText("Estado · pendiente")).toBeVisible()
  expect(await sitemap()).not.toContain(path)
  page.once("dialog", (dialog) => dialog.accept())
  await page.getByText("Dar de baja").click()
  await expect(page.getByText("Tu aviso está dado de baja.")).toBeVisible()
})
