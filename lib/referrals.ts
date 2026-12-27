import type { Answers } from "./intake"
import { pesos } from "./money"
export type Code = {
  id: string
  code: string
  type: "ambassador" | "property" | "institutional"
  label: string
  commission_pct: number
  referred_discount_pct: number
  referred_trial_days: number | null
  active: boolean
  property_id: string | null
  ambassador_id: string | null
}
type Contact = { id: string; name: string; phone: string; email: string }
export type Entry = {
  id: string
  name: string
  code: string
  period: string
  amount: string
  kind: "cash" | "credit"
  status: "pending" | "applied" | "paid" | "void"
  paid_at: string | null
  note: string | null
  fee: string | null
}
export type Dashboard = {
  month: string
  name: string
  own: string | null
  cap: number
  codes: Code[]
  ledger: Entry[]
  referrals: {
    id: string
    name: string
    code: string
    status: string
    fee: string | null
    earned: string
    source: string
  }[]
  receipts: {
    period: string
    name: string
    gross: string
    discount: string
    credit: string
    net: string
  }[]
}
export type AdminData = Dashboard & {
  config: {
    commission_pct: number
    property_credit_cap_pct: number
    standard_trial_days: number
  }
  ambassadors: (Contact & { active: boolean; user_id: string | null; cuit: string | null })[]
  properties: { id: string; name: string; net: string; manual: boolean }[]
  requests: (Contact & { code: string | null; answers?: Answers | null })[]
  leads: (Contact & { occupation: string })[]
}
export const money = (v: string | null) => (v == null ? "Sin abono" : pesos(BigInt(v)))
export const labels = {
  pending: "Pendiente",
  applied: "Aplicado",
  paid: "Pagado",
  void: "Vencido",
}
export function total(rows: Entry[]) {
  return rows.reduce((n, r) => (r.status === "void" ? n : n + BigInt(r.amount)), 0n)
}
export function exportRows(data: AdminData, period: string) {
  const rows = [
    [
      "Período",
      "Código",
      "Beneficiario",
      "Alojamiento",
      "Neto (centavos)",
      "Comisión (centavos)",
      "Tipo",
      "Estado",
      "Fecha",
      "Nota",
    ],
    ...data.ledger
      .filter((l) => l.period === period)
      .map((l) => {
        const code = data.codes.find((c) => c.code === l.code)
        const name =
          data.ambassadors.find((a) => a.id === code?.ambassador_id)?.name ??
          data.properties.find((a) => a.id === code?.property_id)?.name
        return [
          l.period,
          l.code,
          name,
          l.name,
          l.fee,
          l.amount,
          l.kind === "cash" ? "Efectivo" : "Crédito",
          labels[l.status],
          l.paid_at,
          l.note,
        ]
      }),
  ]
  return (
    "\uFEFF" +
    rows
      .map((row) =>
        row
          .map((value) => {
            const text = value ?? ""
            return (
              '"' + (/^\s*[=+@-]/.test(text) ? "'" : "") + text.replaceAll('"', '""') + '"'
            )
          })
          .join(";"),
      )
      .join("\r\n")
  )
}
