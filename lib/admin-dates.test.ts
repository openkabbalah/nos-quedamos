import { expect, it, vi } from "vitest"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import Page from "../app/(platform)/admin/page"
vi.mock("@/components/shell", () => ({ Shell: "main" }))
vi.mock("@/components/auth/access", () => ({ Access: "div" }))
vi.mock("@/components/ui/button", () => ({ Button: "button" }))
vi.mock("@/app/auth/actions", () => ({ signOut: () => {} }))
vi.mock("@/lib/panel", () => import("./panel"))
vi.mock("@/lib/dates", () => import("./dates"))
vi.mock("../app/(platform)/admin/actions", () => ({ manage: () => {} }))
vi.mock("../app/(platform)/admin/copy", () => ({ Copy: "span" }))
vi.mock("@/lib/supabase/config", () => ({ appUrl: "https://example.test" }))
vi.mock("@/lib/supabase/server", () => ({
  serverClient: () => ({
    auth: { getUser: () => ({ data: { user: { app_metadata: { role: "superadmin" } } } }) },
    rpc: (_name: string, { op }: { op: string }) => ({
      data:
        op === "list"
          ? [{ id: "1", name: "Posada", until: "2027-01-01T02:59:59Z" }]
          : { rows: [] },
    }),
    from: () => ({ select: () => ({ count: 0 }) }),
  }),
}))
it("muestra el vencimiento del abono en Córdoba, incluso al cambiar el año", async () => {
  vi.stubGlobal("React", React)
  try {
    const html = renderToStaticMarkup(await Page({ searchParams: Promise.resolve({}) }))
    expect(html.includes("2026-12-31")).toBe(true)
  } finally {
    vi.unstubAllGlobals()
  }
})
