import { test, expect } from "@playwright/test"
import { localDate } from "../lib/dates"
import { shift } from "../lib/panel"

test("un dueño configura una sede vacía y publica una tarifa reservable", async ({
  page,
}, info) => {
  test.setTimeout(65000)
  const device = info.project.name
  const btn = (name: string) =>
    page.getByRole("button", { name, exact: true }).filter({ visible: true }).first()
  const click = (name: string) => btn(name).click({ timeout: 6000 })
  const input = (key: string) => page.locator('main [name="' + key + '"]')
  const fill = async (fields: Record<string, string>) => {
    for (const [key, value] of Object.entries(fields))
      await input(key).fill(value, { timeout: 4000 })
  }
  const save = async (name = "Guardar cambios") => {
    await click(name)
    await expect(
      page.getByRole("status").filter({ hasText: /Cambios guardados|Invitación enviada/ }),
    ).toBeVisible()
  }
  const add = async (tab: string) => {
    await click(tab)
    await click("Agregar")
  }
  const menu = async () => {
    if (device === "mobile") await click("Más")
  }
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill("panel@example.test")
  await page.getByLabel("Contraseña").fill("demo-local")
  await click("Iniciar sesión")
  await expect(page.getByTestId("timeline")).toBeVisible()
  await menu()
  await page
    .locator("select:visible")
    .first()
    .selectOption({ label: "Zeta " + device })
  await expect(page.locator("main header")).toContainText("Zeta " + device)
  await menu()
  await click("Diseño")
  await page.getByLabel("Color hexadecimal").fill("#123")
  await expect(btn("Guardar diseño")).toBeDisabled()
  await page.getByLabel("Color hexadecimal").fill("#123abc")
  await expect(page.getByLabel("Elegí un color")).toHaveValue("#123abc")
  await page.locator('input[type="file"]').setInputFiles({
    name: "logo.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><circle r="15" cx="20" cy="20"/></svg>',
    ),
  })
  await expect(page.getByAltText("Logo de tu alojamiento")).toBeVisible()
  await click("Guardar diseño")
  await expect(page.getByAltText("Logo de tu alojamiento")).toHaveAttribute(
    "src",
    /property-photos\/[a-f0-9-]+\/logo-\d+\.svg$/,
  )
  await click("Quitar logo")
  await expect(page.getByAltText("Logo de tu alojamiento")).toHaveCount(0)
  await click("Guardar diseño")
  await expect(page.getByText("Guardamos tu diseño.")).toBeVisible()
  await menu()
  await click("Ajustes")
  const listed = page.getByRole("switch", { name: "Aparecer en el directorio" })
  await expect(listed).toBeChecked()
  await listed.uncheck()
  await fill({
    name: "Zeta Sierra " + device,
    description: "Una posada entre sierras.",
    check_in: "15:00",
    check_out: "10:00",
  })
  await save()
  await expect(listed).not.toBeChecked()
  const directory = await page.request.get("/alojamientos?nombre=Zeta")
  expect(await directory.text()).not.toContain("Zeta Sierra " + device)
  await menu()
  await click("Ubicación")
  await fill({
    location: "Agua de Oro",
    coordinates:
      device === "mobile"
        ? "-31.1, -64.2"
        : "https://www.google.com/maps/place/Posada/@-31,-64,15z/data=!3d-31.1!4d-64.2",
  })
  await save()
  await expect(input("coordinates")).toHaveValue("-31.1, -64.2")
  await menu()
  await click("Fotos")
  await input("video").setInputFiles({
    name: "prueba.mp4",
    mimeType: "video/mp4",
    buffer: Buffer.from("no es un archivo mp4"),
  })
  await click("Guardar cambios")
  await expect(page.getByText("Elegí un video MP4 de hasta 50 MB.")).toBeVisible()
  const videoLast = page.getByLabel("Mostrar el video al final de la galería")
  await expect(videoLast).not.toBeChecked()
  await videoLast.check()
  await input("video").setInputFiles("e2e/fixtures/video.mp4")
  await input("files").setInputFiles({
    name: "prueba.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
      "base64",
    ),
  })
  await save()
  await expect(videoLast).toBeChecked()
  await expect(input("gallery")).toHaveValue(/property-photos/)
  await expect(page.locator("main video")).toHaveAttribute("src", /property-videos.*video.mp4/)
  await menu()
  await click("Ajustes")
  await add("Tipos")
  await fill({ name: "Doble", base_price: "75000" })
  await save()
  await add("Unidades")
  await fill({ name: "Suite 1" })
  await save()
  const start = shift(localDate(new Date()), 1),
    end = shift(start, 3)
  await add("Temporadas")
  await fill({ name: "Verano", starts_on: start, ends_on: end, price: "90000" })
  await save()
  await click("Tarifas")
  await fill({ starts_on: start, ends_on: end, price: "80000" })
  await save("Aplicar al rango")
  await add("Promociones")
  await fill({ name: "Escapada", percent: "10" })
  await save()
  await add("Cupones")
  await fill({ code: "VIAJE", batch: "3", percent: "5" })
  await save()
  await expect(page.getByText(/^VIAJE-/)).toHaveCount(3)
  await add("Extras")
  await fill({ name: "Desayuno", price: "4000" })
  await save()
  await click("Cobros")
  await input("transfer").check()
  await fill({ alias: "zeta.prueba" })
  await save()
  await add("Mensajes")
  await fill({ event: "Llegada", body: "Hola {nombre}" })
  await save()
  await click("Equipo")
  await click("Invitar")
  await fill({ email: "staff@example.test" })
  await save("Enviar invitación")
  await expect(page.getByText("staff@example.test")).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
    true,
  )
  await page.route("https://www.google.com/maps**", (route) => route.fulfill({ body: "Mapa" }))
  await page.goto("/zeta-" + device)
  const video = page.locator("video")
  await expect(video).toHaveCount(0)
  await expect(page.getByText("1 / 2", { exact: true })).toBeVisible()
  const cover = page.getByRole("button", { name: /Ampliar foto de/ }).first()
  await cover.click()
  const dialog = page.getByRole("dialog", { name: "Fotos del alojamiento" })
  await expect(dialog.getByRole("status")).toHaveText("1 / 1")
  const photo = await dialog.getByRole("img").getAttribute("src")
  await page.keyboard.press("Escape")
  await click("Foto siguiente")
  await expect(page.getByText("2 / 2", { exact: true })).toBeVisible()
  await expect(video).toHaveAttribute("poster", photo!)
  await expect(video).toBeVisible()
  await expect(video).toHaveAttribute("poster", /property-photos/)
  await expect(video).toHaveAttribute("preload", "metadata")
  await click("Foto siguiente")
  await expect(video).toHaveCount(0)
  await click("Foto anterior")
  await expect(video).toBeVisible()
  await expect(page.locator('iframe[title^="Mapa de"]')).toHaveAttribute(
    "src",
    "https://www.google.com/maps?q=-31.1,-64.2&output=embed",
  )
  await expect(page.getByRole("link", { name: "Cómo llegar" })).toHaveAttribute(
    "href",
    "https://www.google.com/maps/dir/?api=1&destination=-31.1,-64.2",
  )
  await expect(page.getByRole("heading", { name: "Zeta Sierra " + device })).toBeVisible()
  await page.getByRole("button", { name: /Llegada/ }).click()
  if (start.slice(0, 7) !== localDate(new Date()).slice(0, 7)) await click("Mes siguiente")
  await click(start)
  if (end.slice(0, 7) !== start.slice(0, 7)) await click("Mes siguiente")
  await click(end)
  await click("Listo")
  await click("Consultar disponibilidad")
  await expect(btn("Elegir")).toBeVisible()
  await expect(page.getByText(/240.000/).first()).toBeVisible()
})
