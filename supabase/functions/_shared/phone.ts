export function phoneKey(value: string) {
  const raw = value.trim()
  let n = raw.replace(/\D/g, "").replace(/^00/, "")
  if (/^(\+|00)/.test(raw) && !n.startsWith("54")) return n
  if (n.startsWith("54") && n.length >= 12) n = n.slice(2)
  n = n.replace(/^0/, "").replace(/^9(?=\d{10}$)/, "")
  if (n.length === 12) n = n.replace(/^(\d{2,4})15(\d+)$/, "$1$2")
  return n.length === 10 ? "549" + n : raw.replace(/\D/g, "")
}
