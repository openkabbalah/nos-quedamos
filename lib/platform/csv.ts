import { nights } from "../dates"
const header = "code,unit,name,email,phone,check_in,check_out,adults,total,paid,status,channel"
export function cents(s: string) {
  if (!/^\d+([.,]\d{1,2})?$/.test(s)) throw Error("Importe inválido")
  const [a, b = ""] = s.split(/[.,]/)
  return String(BigInt(a) * 100n + BigInt(b.padEnd(2, "0")))
}
export function parse(text: string, inventory = false) {
  const lines = text.trim().split(/\r?\n/)
  const sep = lines[0].includes(";") ? ";" : ","
  const keys = (inventory ? "unit,type,capacity,price" : header).split(",")
  if (lines.shift() !== keys.join(sep) || !lines.length || lines.length > 3000)
    throw Error("Encabezado o cantidad inválida")
  return lines.map((line) => {
    const fields: string[] = []
    let value = "",
      quoted = false
    for (let i = 0; i < line.length; i++) {
      const ch = line[i]
      if (ch === '"') {
        if (quoted && line[i + 1] === '"') {
          value += '"'
          i++
        } else quoted = !quoted
      } else if (ch === sep && !quoted) {
        fields.push(value.trim())
        value = ""
      } else value += ch
    }
    fields.push(value.trim())
    if (quoted || fields.length !== keys.length) throw Error("Columnas inválidas")
    const row = Object.fromEntries(keys.map((k, i) => [k, fields[i]]))
    if (!row.unit) throw Error("Falta unidad")
    if (inventory) {
      if (!row.type || !/^\d+$/.test(row.capacity)) throw Error("Tipo inválido")
      row.price = cents(row.price)
    } else {
      if (
        !row.name ||
        !row.code ||
        !row.channel ||
        !["confirmed", "completed", "in_house", "pending", "cancelled"].includes(row.status) ||
        ![row.check_in, row.check_out].every((v) => /^\d{4}-\d\d-\d\d$/.test(v))
      )
        throw Error("Reserva inválida")
      if (nights(row.check_in, row.check_out) > 3650) throw Error("Estadía demasiado larga")
      row.total = cents(row.total)
      row.paid = cents(row.paid)
      if (BigInt(row.paid) > BigInt(row.total)) throw Error("El pago supera el total")
    }
    return row
  })
}
