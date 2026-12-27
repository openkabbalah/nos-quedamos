import { expect, it, vi, afterEach } from "vitest"
import { watchIpHash } from "./watch-ip"

afterEach(() => {
  vi.unstubAllEnvs()
})
it("usa solo la IP de Cloudflare y separa las huellas por clave", () => {
  vi.stubEnv("SUPABASE_SECRET_KEY", crypto.randomUUID())
  const h = new Headers({ "cf-connecting-ip": "2001:DB8::1" })
  const hash = watchIpHash(h)
  expect(hash).toMatch(/^[0-9a-f]{64}$/)
  h.set("x-forwarded-for", "192.0.2.1")
  h.set("cf-connecting-ip", "2001:db8::1")
  expect(watchIpHash(h)).toBe(hash)
  h.delete("cf-connecting-ip")
  expect(watchIpHash(h)).toBe(watchIpHash(new Headers()))
  expect(watchIpHash(h)).not.toBe(hash)
  h.set("cf-connecting-ip", "2001:db8::2")
  expect(watchIpHash(h)).not.toBe(hash)
  h.set("cf-connecting-ip", "2001:db8::1")
  vi.stubEnv("SUPABASE_SECRET_KEY", crypto.randomUUID())
  expect(watchIpHash(h)).not.toBe(hash)
})
