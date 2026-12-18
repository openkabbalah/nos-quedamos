// Mercado Pago entrega pesos en JSON. Sólo admitir centavos positivos exactos.
export function paymentCents(value: unknown): number | null {
  if (typeof value !== "number") return null
  const parts = /^(\d+)(?:\.(\d{1,2}))?$/.exec(String(value))
  if (!parts) return null
  const cents = BigInt(parts[1]) * 100n + BigInt((parts[2] ?? "").padEnd(2, "0"))
  return cents > 0n && cents <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(cents) : null
}
