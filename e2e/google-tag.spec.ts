import { expect, test } from "@playwright/test"

test("Google Tag se limita a marketing, incluso al navegar al panel", async ({ page }) => {
  const id = (process.env.NEXT_PUBLIC_GTM_ID ?? "GTM-KQFL5334").trim()
  const requests: string[] = []
  await page.route("https://www.googletagmanager.com/gtm.js**", async (route) => {
    requests.push(route.request().url())
    await route.fulfill({ contentType: "application/javascript", body: "" })
  })
  const tags = page.locator(
    'script[src*="googletagmanager.com/gtm.js"], script#google-tag-init',
  )
  for (const url of ["/alternativas-a-bamo", "/guia", "/alojamientos", "/"]) {
    await page.goto(url)
    await expect(tags).toHaveCount(id ? 2 : 0)
    if (id) {
      await expect
        .poll(() => requests.at(-1))
        .toBe(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(id)}`)
      await expect
        .poll(() => page.evaluate(() => Reflect.get(window, "dataLayer")?.[0]?.[0]))
        .toBe("js")
    }
  }
  const count = requests.length
  expect(count).toBe(id ? 4 : 0)
  await page.getByRole("link", { name: "Ingresá a tu panel" }).click()
  for (const direct of [false, true]) {
    if (direct) await page.goto("/panel")
    await expect(page.getByLabel("Correo electrónico")).toBeVisible()
    await expect(tags).toHaveCount(0)
    expect(await page.evaluate(() => "dataLayer" in window || "gtag" in window)).toBe(false)
    expect(requests).toHaveLength(count)
  }
})
