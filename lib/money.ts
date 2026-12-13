export function pesos(cents: bigint) {
  const value = cents < 0n ? -cents : cents
  const fraction = value % 100n
  return (
    (cents < 0n ? "-" : "") +
    "$ " +
    (value / 100n).toLocaleString("es-AR") +
    (fraction ? "," + String(fraction).padStart(2, "0") : "")
  )
}
