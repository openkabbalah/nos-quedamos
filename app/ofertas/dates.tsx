"use client"
import { useState } from "react"
import { discount, maxDates, today } from "../../supabase/functions/_shared/offer"

export const input =
  "mt-1 h-12 w-full min-w-0 rounded-xl border border-neutral-300 bg-white px-3"

type Row = { id: number; normal: string; price: string }

export function Dates() {
  const [rows, set] = useState<Row[]>([{ id: 0, normal: "", price: "" }])
  const change = (id: number, key: "normal" | "price", value: string) =>
    set((all) => all.map((r) => (r.id === id ? { ...r, [key]: value } : r)))
  return (
    <div className="grid gap-4">
      {rows.map((r) => {
        const normal = Number(r.normal),
          price = Number(r.price)
        return (
          <fieldset
            key={r.id}
            className="grid grid-cols-2 gap-3 rounded-2xl bg-neutral-100 p-4"
          >
            <label>
              Desde
              <input className={input} type="date" name="from" min={today()} required />
            </label>
            <label>
              Hasta
              <input className={input} type="date" name="to" min={today()} required />
            </label>
            <p className="col-span-2 -mb-1 font-bold">Precio por noche</p>
            {(["normal", "price"] as const).map((key) => (
              <label key={key}>
                {key === "normal" ? "Normal" : "Con oferta"}
                <input
                  className={input}
                  type="number"
                  inputMode="numeric"
                  name={key}
                  min={1}
                  required
                  placeholder="$"
                  value={r[key]}
                  onChange={(e) => change(r.id, key, e.target.value)}
                />
              </label>
            ))}
            {normal > 0 && price > 0 && (
              <p aria-live="polite" className="col-span-2 text-center font-semibold">
                {price < normal
                  ? "El viajero ve: " + discount({ normal, price }) + "% menos"
                  : "El precio de oferta tiene que ser menor al normal."}
              </p>
            )}
            {rows.length > 1 && (
              <button
                type="button"
                className="col-span-2 text-sm underline"
                onClick={() => set((all) => all.filter((x) => x.id !== r.id))}
              >
                Quitar esta fecha
              </button>
            )}
          </fieldset>
        )
      })}
      {rows.length < maxDates && (
        <button
          type="button"
          className="h-12 rounded-xl border border-neutral-900 font-bold"
          onClick={() => {
            const last = rows.at(-1)!
            set([...rows, { ...last, id: last.id + 1 }])
          }}
        >
          + Agregar otras fechas
        </button>
      )}
    </div>
  )
}
