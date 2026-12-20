import { expect, test, type Page } from "@playwright/test"

const script = 'script[src*="connect.facebook.net/en_US/fbevents.js"]'
test.beforeEach(async ({ page }) => {
  await page.route("https://connect.facebook.net/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  )
})
function events(page: Page) {
  return page.evaluate(() => window.fbq?.queue?.filter((row) => row[0] === "track"))
}

test("verificación en el head, navegación y clic en WhatsApp", async ({ page }) => {
  const html = await (await page.request.get("/")).text()
  expect(html.split("</head>")[0]).toContain(
    'name="facebook-domain-verification" content="wc7orqhpi8svhuvc4dgfxn3ocqacux"',
  )
  await page.goto("/")
  await expect(page.locator(script)).toHaveCount(1)
  await expect.poll(() => events(page)).toEqual([["track", "PageView"]])
  await page.locator('footer a[href="/embajadores"]').first().click()
  await expect(page).toHaveURL(/\/embajadores$/)
  await expect
    .poll(() => events(page))
    .toEqual([
      ["track", "PageView"],
      ["track", "PageView"],
    ])
  const link = page.locator('header a[href^="https://wa.me/"]')
  const label = await link.getAttribute("data-meta-lead")
  await link.evaluate((a) => a.addEventListener("click", (e) => e.preventDefault()))
  await link.click()
  expect((await events(page))?.at(-1)).toEqual(["track", "Lead", { content_name: label }])
})

test("solo cuenta una solicitud exitosa, sin duplicarla al recargar", async ({ page }) => {
  await page.goto("/registro?solicitud=lista")
  await expect.poll(() => events(page)).toEqual([["track", "PageView"]])
  await page.goto("/registro")
  await page.getByLabel("Nombre del alojamiento").fill("Prueba Pixel")
  await page.getByLabel("Email del titular").fill("pixel@example.test")
  await page.getByLabel("WhatsApp").fill("5491111111111")
  await page.getByText("Enviar solicitud").click()
  await expect(page.getByRole("status")).toContainText("Recibimos")
  await expect
    .poll(async () => (await events(page))?.filter((row) => row[1] === "CompleteRegistration"))
    .toEqual([["track", "CompleteRegistration"]])
  await page.reload()
  await expect.poll(() => events(page)).toEqual([["track", "PageView"]])
})

test("sin Pixel en áreas privadas ni de huéspedes", async ({ page }) => {
  await page.goto("/")
  await expect(page.locator(script)).toHaveCount(1)
  await page.getByRole("link", { name: "Ingresá a tu panel" }).click()
  await expect(page).toHaveURL(/\/panel/)
  for (const path of [
    "",
    "/admin",
    "/auth/restablecer",
    "/alma-calma",
    "/visita/00000000-0000-4000-8000-000000000000",
    "/privacidad",
    "/alojamientos",
  ]) {
    if (path) await page.goto(path)
    await expect(page.locator(script)).toHaveCount(0)
    expect(await page.evaluate(() => "fbq" in window)).toBe(false)
  }
})
