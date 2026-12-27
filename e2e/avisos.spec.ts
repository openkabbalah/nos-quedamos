import { begin, nextStep } from "./intake"
import { test, expect } from "@playwright/test"
test("publicar, moderar, consultar y retirar un aviso con su enlace privado", async ({
  page,
}, info) => {
  const name = "Refugio " + info.project.name
  await page.goto("/alojamientos/publicar")
  await begin(page)
  await page.getByRole("radio", { name: "Cosquín" }).check()
  await expect(page.getByLabel(/Latitud|Longitud/)).toHaveCount(0)
  await page.getByLabel("Google Maps").fill("https://maps.app.goo.gl/ejemplo")
  await nextStep(page)
  await page.getByRole("button", { name: "3", exact: true }).click()
  await nextStep(page)
  await page.getByLabel("Pileta").check()
  await page.getByLabel("Acepto mascotas").check()
  await nextStep(page)
  await expect(page.getByLabel("Entrada")).toHaveValue("14:00")
  await expect(page.getByLabel("Salida")).toHaveValue("10:00")
  await nextStep(page)
  await page.getByLabel("Desde $").fill("10000")
  await nextStep(page)
  await page.locator("input[type=file]").setInputFiles({
    name: "prueba.png",
    mimeType: "image/png",
    buffer: await page.screenshot(),
  })
  await nextStep(page)
  await expect(page.getByLabel("Descripción")).toHaveValue(
    /Cabaña en Cosquín.*Pileta.*mascotas/,
  )
  await page.getByLabel("Descripción").fill("Casa con jardín")
  await page.getByLabel("Nombre del alojamiento").fill(name)
  await page.getByLabel("WhatsApp con código").fill("5493511234567")
  await page.getByLabel("Email privado").fill("privado@example.test")
  await page.getByRole("button", { name: "Atrás" }).click()
  await expect(page.locator("input[type=file]")).toHaveValue(/prueba.png/)
  await nextStep(page)
  await expect(page.getByLabel("Descripción")).toHaveValue("Casa con jardín")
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
  await expect(page.getByText("Ver ubicación")).toHaveAttribute(
    "href",
    "https://maps.app.goo.gl/ejemplo",
  )
  await expect(page.getByText("Consultar por WhatsApp")).toBeVisible()
  await expect(page.locator("body")).not.toContainText("privado@example.test")
  for (let i = 0; i < 2; i++) {
    const res = await page.request.post(page.url() + "/consultar", { maxRedirects: 0 })
    expect(res.status()).toBe(303)
  }
  const path = new URL(page.url()).pathname
  const sitemap = async () => (await page.request.get("/sitemap.xml")).text()
  expect(await sitemap()).toContain(path)
  const town = "/alojamientos/en/cosquin"
  expect(await sitemap()).toContain(town + "</loc>")
  await page.goto(town)
  await expect(page.getByText("Ya hay 1 alojamiento publicado en Cosquín.")).toBeVisible()
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://nosquedamos.com.ar" + town,
  )
  await expect(page.getByRole("link", { name: new RegExp(name) })).toHaveAttribute(
    "href",
    path,
  )
  expect(await page.content()).toContain('"@type":"ItemList"')
  await page.goto(href!)
  await expect(page.getByText("Te consultó 1 persona este mes")).toBeVisible()
  await page.getByLabel("Descripción").fill("Casa con patio")
  await page.getByLabel(/Autorizo publicar/).check()
  await page.getByText("Ver vista previa").click()
  await page.getByText("Enviar a revisión").click()
  await page.getByText("Volver a mi aviso").click()
  await expect(page.getByText("Estado · pendiente")).toBeVisible()
  expect(await sitemap()).not.toContain(path)
  expect(await sitemap()).not.toContain(town + "</loc>")
  page.once("dialog", (dialog) => dialog.accept())
  await page.getByText("Dar de baja").click()
  await expect(page.getByText("Tu aviso está dado de baja.")).toBeVisible()
})

test("el pin del navegador es opcional y el borrador de WhatsApp es de solo lectura", async ({
  page,
  request,
  context,
}) => {
  await context.grantPermissions(["geolocation"])
  await context.setGeolocation({ latitude: -31.4, longitude: -64.2 })
  await page.goto("/alojamientos/publicar")
  await begin(page)
  await page.getByRole("button", { name: "Usar mi ubicación" }).click()
  await expect(page.getByLabel("Google Maps")).toHaveValue(
    "https://maps.google.com/?q=-31.400000,-64.200000",
  )
  const { token } = await (await request.get("http://127.0.0.1:3102/draft-avisos")).json()
  await page.goto("/alojamientos/gestionar#" + token)
  await expect(page.getByText("Cabaña del cerro")).toBeVisible()
  await expect(page.getByText(/respondé PUBLICAR/)).toBeVisible()
  await expect(page.locator("form")).toHaveCount(0)
  await expect(page.locator("meta[name=robots]")).toHaveAttribute("content", /noindex/)
})
