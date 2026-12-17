import { test, expect } from "@playwright/test"
import { randomUUID } from "node:crypto"
const mail = "http://127.0.0.1:3102/mailbox"
test("recupera la contraseña y vuelve a ingresar con la clave nueva", async ({
  page,
  request,
  browser,
  baseURL,
}) => {
  const email = "panel@example.test",
    password = randomUUID()
  await page.goto("/panel")
  await page.getByLabel("Correo electrónico").fill(email)
  const reset = page.getByRole("button", { name: /Olvidé/ })
  await reset.click()
  await expect(page.getByText(/Si existe la cuenta/)).toBeVisible()
  await expect(reset).toBeDisabled()
  const hash = await (await request.get(mail)).json()
  expect(hash).toBeTruthy()
  const url = "/auth/restablecer#token_hash=" + hash
  await page.goto(url)
  await expect(page.getByText("Continuar", { exact: true })).toBeVisible()
  expect(await (await request.get(mail)).json()).toBe(hash)
  await page.getByText("Continuar", { exact: true }).click()
  await page.getByLabel("Nueva contraseña", { exact: true }).fill(password)
  await page.getByLabel("Confirmar nueva contraseña").fill(password)
  await page.getByText("Guardar contraseña").click()
  await expect(page).toHaveURL(/\/panel$/)
  await page.waitForLoadState("domcontentloaded")
  const fresh = await browser.newPage({ baseURL })
  await fresh.goto("/panel")
  await fresh.getByLabel("Correo electrónico").fill(email)
  await fresh.getByLabel("Contraseña", { exact: true }).fill(password)
  await fresh.getByText("Iniciar sesión", { exact: true }).click()
  await expect(fresh.getByLabel("Correo electrónico")).toHaveCount(0)
  await fresh.goto("/auth/cuenta")
  await expect(fresh.getByLabel("Contraseña actual")).toBeVisible()
  const newPass = randomUUID()
  await fresh.getByLabel("Contraseña actual").fill("errónea")
  await fresh.getByLabel("Nueva contraseña", { exact: true }).fill(newPass)
  await fresh.getByLabel("Confirmar nueva contraseña").fill(newPass)
  await fresh.getByText("Guardar contraseña").click()
  await expect(fresh.getByText(/actual es incorrecta/)).toBeVisible()
  await fresh.getByLabel("Contraseña actual").fill(password)
  await fresh.getByText("Guardar contraseña").click()
  await expect(fresh).toHaveURL(/\/panel$/)
  await fresh.close()
  await page.goto(url)
  await page.getByText("Continuar", { exact: true }).click()
  await expect(page.getByText(/ya fue usado/)).toBeVisible()
})
test("invitación vencida y límite de correo", async ({ page }) => {
  await page.goto("/auth/invitacion")
  await expect(page.getByText("Tu invitación ya fue usada o venció")).toBeVisible()
  await page.getByLabel("Correo electrónico").fill("limit@example.test")
  await page.getByText("Definir mi contraseña").click()
  await expect(page.getByText(/Demasiados envíos/)).toBeVisible()
})
test("la invitación exige contraseña antes de entrar", async ({ page, request, context }) => {
  const invite = await (await request.post(mail + "/invite")).json()
  await page.goto("/auth/invitacion#token_hash=" + invite)
  await page.getByText("Continuar", { exact: true }).click()
  await expect(page.getByLabel("Nueva contraseña", { exact: true })).toBeVisible()
  expect((await context.cookies()).some((c) => c.name.endsWith("-auth-token"))).toBe(false)
  const password = randomUUID()
  await page.getByLabel("Nueva contraseña", { exact: true }).fill(password)
  await page.getByLabel("Confirmar nueva contraseña").fill(password)
  await page.getByText("Guardar contraseña").click()
  await expect(page).toHaveURL(/\/panel$/)
})
test("el acceso mágico espera el clic", async ({ page, request }) => {
  const magic = await (await request.post(mail + "/magiclink")).json()
  await page.goto("/auth/callback?next=/panel#token_hash=" + magic + "&type=magiclink")
  await expect(page.getByText("Continuar", { exact: true })).toBeVisible()
  expect(await (await request.get(mail)).json()).toBe(magic)
  await page.getByText("Continuar", { exact: true }).click()
  await expect(page).toHaveURL(/\/panel$/)
})
test("distingue datos incorrectos y exceso de intentos", async ({ page }) => {
  for (const [email, msg] of [
    ["panel@example.test", "Datos incorrectos"],
    ["limit@example.test", "Demasiados intentos"],
  ]) {
    await page.goto("/admin")
    await page.getByLabel("Correo electrónico").fill(email)
    await page.getByLabel("Contraseña", { exact: true }).fill(randomUUID())
    await page.getByText("Iniciar sesión", { exact: true }).click()
    await expect(page.getByText(new RegExp(msg))).toBeVisible()
  }
})
