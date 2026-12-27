import { trial } from "./intake"
import { test, expect, type Page } from "@playwright/test"
async function login(page: Page, path: string, email: string) {
  await page.goto(path)
  await page.getByLabel("Correo electrónico").fill(email)
  await page.getByLabel("Contraseña").fill("demo-local")
  await page.getByRole("button", { name: "Iniciar sesión" }).click()
  await expect(page.getByRole("button", { name: "Iniciar sesión" })).toHaveCount(0)
}

test("atribución por link, liquidación y paneles separados", async ({
  page,
  browser,
  baseURL,
}, info) => {
  test.setTimeout(75000)
  const device = info.project.name,
    partner = device + "@partner.test",
    name = "Estancia " + device,
    code = "VIAJE" + device.toUpperCase()
  await page.goto("/embajadores")
  const lead = page.locator("#solicitud")
  await lead.getByLabel("Nombre").fill("Ana")
  await lead.getByLabel("Email").fill(partner)
  await lead.getByLabel("WhatsApp").fill("5491112345678")
  await lead.getByLabel("¿A qué te dedicás?").fill("Fotografía")
  await lead.getByText("Enviar solicitud").click()
  await expect(lead).toContainText("Recibimos tu solicitud")
  await login(page, "/admin", "platform@example.test")
  await page
    .getByRole("link", { name: /Referidos/ })
    .first()
    .click()
  await expect(page).toHaveURL(/\/admin\/embajadores/)
  await expect(page.getByText(partner, { exact: true })).toBeVisible()
  await page.getByLabel("Nombre del embajador").fill("Ana " + device)
  await page.getByLabel("Email del embajador").fill(partner)
  await page.getByLabel("WhatsApp", { exact: true }).fill("5491112345678")
  await page.getByText("Crear e invitar").click()
  await expect(page.getByLabel("Beneficiario")).toContainText("Ana " + device)
  await page.getByLabel("Código nuevo").fill(code)
  await page.getByLabel("Etiqueta").fill("Viajes")
  await page.getByLabel("Beneficiario").selectOption({ label: "Ana " + device })
  await page.getByText("Crear código").click()
  await expect(page.locator("summary").filter({ hasText: code })).toBeVisible()
  const guest = await browser.newPage({ baseURL })
  await guest.goto("/?ref=INVALIDO")
  await guest.goto("/?ref=" + code.toLowerCase())
  await guest.goto("/?ref=LOSREARTES")
  await guest.getByText("Registrar mi alojamiento").click()
  await expect(guest.getByText("Código " + code)).toBeVisible()
  await trial(guest)
  await guest.getByLabel("Nombre del alojamiento").fill(name)
  await guest.getByLabel("Email del titular").fill(device + "@staff.test")
  await guest
    .getByLabel("WhatsApp")
    .fill(device === "mobile" ? "5491111111112" : "5491111111111")
  await guest.getByText("Enviar solicitud").click()
  await expect(guest.getByRole("status")).toContainText("Recibimos")
  await guest.close()
  await page.reload()
  const requestRow = page.getByRole("row").filter({ hasText: name })
  await requestRow.getByText("Ver respuestas").click()
  await expect(requestRow).toContainText("Agua de Oro")
  await expect(requestRow).toContainText("123000")
  await requestRow.getByText("Revisar alta").click()
  const create = page.locator("main > details form").first()
  await expect(create.locator("[name=ref]")).toHaveValue(code)
  await create.locator("[name=slug]").fill("estancia-" + device)
  await create.locator("[name=location]").fill("Córdoba")
  await create.locator("[name=plan]").fill("Base")
  await create.getByText("Crear e invitar").click()
  await expect(page.locator("article").filter({ hasText: name })).toBeVisible()
  await page
    .getByRole("link", { name: /Referidos/ })
    .first()
    .click()
  const fee = page
    .locator("form")
    .filter({ hasText: name })
    .filter({ hasText: "Registrar abono" })
  await fee.getByRole("checkbox").check()
  await fee.getByText("Registrar abono").click()
  const row = page.getByRole("row").filter({ hasText: name }).filter({ hasText: "Efectivo" })
  await row.getByLabel("Nota de liquidación").fill("Transferencia de prueba")
  await row.getByText("Marcar pagada").click()
  await expect(row).toContainText("Pagado")
  const csv = await page.request.get(
    await page.getByText("Exportar CSV").evaluate((el) => (el as HTMLAnchorElement).href),
  )
  expect(csv.ok()).toBeTruthy()
  expect(await csv.text()).toContain(code)
  const ambassador = await browser.newPage({ baseURL })
  await login(ambassador, "/embajador", partner)
  await expect(
    ambassador.getByRole("row").filter({ hasText: name }).filter({ hasText: "Efectivo" }),
  ).toContainText("Pagado")
  await expect(ambassador.getByText(device + "@staff.test")).toHaveCount(0)
  await ambassador.close()
  const owner = await browser.newPage({ baseURL })
  await login(owner, "/panel", "panel@example.test")
  await owner.goto("/panel/referidos")
  await expect(owner.getByText("Copiar código")).toBeVisible()
  await expect(owner.getByRole("progressbar")).toBeVisible()
  await owner.close()
})
