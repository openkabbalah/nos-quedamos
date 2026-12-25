import { expect, test } from "@playwright/test"

test("la portada muestra la marca y Next sirve los dos favicons", async ({
  page,
  request,
}) => {
  await page.goto("/")
  for (const region of ["header", "footer"]) {
    const logo = page.locator(region + ' svg[viewBox="4 8 92 86"]')
    await expect(logo).toBeVisible()
    await expect(logo.locator("path").first()).toHaveAttribute(
      "stroke",
      region === "header" ? "#0B2A33" : "#FFFFFF",
    )
    await expect(logo.locator("..")).toHaveText("Nos Quedamos")
    await expect(logo.locator("..")).toHaveCSS("white-space", "nowrap")
  }
  const icons = await page
    .locator('link[rel="icon"]')
    .evaluateAll((nodes) => nodes.map((n) => new URL((n as HTMLLinkElement).href).pathname))
  expect(icons.sort()).toEqual(["/favicon.ico", "/icon.svg"])
  for (const path of icons) {
    const response = await request.get(path)
    expect(response.status()).toBe(200)
    expect(response.headers()["content-type"]).toMatch(/^image\//)
  }
  const data = (
    await page.locator('script[type="application/ld+json"]').allTextContents()
  ).map((s) => JSON.parse(s))
  for (const schema of [
    data.find((d) => d["@type"] === "Organization"),
    data.find((d) => d["@type"] === "WebPage")?.isPartOf,
  ]) {
    expect(schema.logo).toBe("https://nosquedamos.com.ar/logo.svg")
  }
  await page.setViewportSize({ width: 320, height: 720 })
  expect(
    await page
      .locator("header")
      .evaluate((header) => header.scrollWidth <= header.clientWidth),
  ).toBe(true)
  await page.goto("/panel")
  await expect(page.locator('link[rel="apple-touch-icon"]')).toHaveAttribute(
    "href",
    "/icons/apple-touch-icon.png",
  )
  await expect(page.locator("header svg path").first()).toHaveAttribute("stroke", "#FFFFFF")
})
