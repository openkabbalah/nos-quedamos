import { test, expect } from "@playwright/test"

test.use({ javaScriptEnabled: false })
test("las páginas legales son públicas, indexables y navegables sin JavaScript", async ({
  page,
}) => {
  await page.goto("/")
  const routes = [
    ["privacidad", "Política de privacidad"],
    ["terminos", "Términos y condiciones del servicio"],
    ["eliminar-datos", "Cómo eliminar tus datos"],
  ]
  for (const [slug, title] of routes) {
    const href = "/" + slug
    await page.locator('footer a[href="' + href + '"]').click()
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible()
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "index, follow",
    )
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      "https://nosquedamos.com.ar" + href,
    )
    await expect(page.locator("main")).not.toContainText(/resend/i)
    await expect(page.locator('main a[href^="mailto:"]')).toBeVisible()
    await expect(page.locator('main a[href^="https://wa.me/"]')).toBeVisible()
    await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0)
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBeTruthy()
  }
  await page.goto("/eliminar-datos#sin-aviso")
  await expect(page.locator("#sin-aviso")).toBeVisible()
  await expect(page.locator("#sin-aviso")).toContainText("Escribinos por WhatsApp o correo")
  await expect(page.getByLabel("Tu correo electrónico")).toBeVisible()
  await expect(page.getByText("30 días", { exact: true })).toBeVisible()
  await expect(page.locator("form")).toHaveAttribute("action", "/eliminar-datos/solicitar")
})
