"use client"
import { useState } from "react"
import Link from "next/link"
import { Download, Plus, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { download } from "@/lib/reports"
import { etapas, alertas, fecha, filtrar, type Lead } from "@/lib/leads"
export function Lista({ rows, now }: { rows: Lead[]; now: number }) {
  const [q, buscar] = useState(""),
    [stage, filtrarEtapa] = useState("")
  const visible = filtrar(rows, stage, q)
  const count = (s: string) => rows.filter((r) => r.etapa === s).length
  const stats = {
    "Nuevos · 7 días": rows.filter((r) => Date.parse(r.created_at) >= now - 7 * 86400000)
      .length,
    "Pruebas activas": count("prueba_activa"),
    "Por vencer": count("por_vencer"),
    "Conversión a cliente": rows.length
      ? ((100 * count("cliente")) / rows.length).toLocaleString("es-AR", {
          maximumFractionDigits: 1,
        }) + " %"
      : "—",
  }
  function exportar() {
    download("leads", [
      [
        "Alojamiento",
        "Contacto",
        "Localidad",
        "WhatsApp",
        "Origen",
        "Etapa",
        "Último contacto",
        "Fin de prueba",
        "Seguimiento",
      ],
      ...visible.map((r) => [
        r.nombre_alojamiento ?? "",
        r.nombre_contacto ?? "",
        r.localidad ?? "",
        r.whatsapp,
        r.origen,
        etapas[r.etapa],
        fecha(r.ultimo_contacto),
        r.trial_fin ?? "",
        r.proximo_seguimiento ?? "",
      ]),
    ])
  }
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <h1>Leads</h1>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" disabled={!visible.length} onClick={exportar}>
            <Download />
            Exportar CSV
          </Button>
          <Button asChild>
            <Link className="!text-primary-foreground" href="/admin/leads?id=nuevo">
              <Plus />
              Nuevo lead
            </Link>
          </Button>
        </div>
      </header>
      <section className="my-5 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Object.entries(stats).map(([k, v]) => (
          <div key={k} className="rounded-2xl bg-muted p-4 text-sm">
            <strong className="block text-2xl">{v}</strong>
            {k}
          </div>
        ))}
      </section>
      <div className="grid items-center gap-2 sm:grid-cols-[1fr_auto]">
        <input
          type="search"
          aria-label="Buscar leads"
          placeholder="Nombre, localidad o teléfono"
          value={q}
          onChange={(e) => buscar(e.target.value)}
        />
        <select
          aria-label="Etapa"
          className="rounded-xl border p-3"
          value={stage}
          onChange={(e) => filtrarEtapa(e.target.value)}
        >
          <option value="">Todas las etapas</option>
          {Object.entries(etapas).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
      </div>
      <p aria-live="polite">{visible.length} resultados · Último contacto primero</p>
      <ul className="divide-y rounded-2xl border">
        {visible.map((r) => {
          const warning = alertas(r, now)
          return (
            <li key={r.id}>
              <Link
                prefetch={false}
                href={"/admin/leads?id=" + r.id}
                className="flex items-center gap-3 p-4 hover:bg-muted"
              >
                <div className="grid min-w-0 flex-1 gap-2 sm:grid-cols-2">
                  <div>
                    <strong>{r.nombre_alojamiento || r.nombre_contacto || r.whatsapp}</strong>
                    <div className="text-sm font-normal text-foreground">
                      {[r.nombre_alojamiento && r.nombre_contacto, r.localidad]
                        .filter(Boolean)
                        .join(" · ")}
                    </div>
                  </div>
                  <div className="text-sm text-foreground">
                    <span className="inline-block rounded-full bg-muted px-3 py-1">
                      {etapas[r.etapa]}
                    </span>
                    <div className="mt-1 font-normal">
                      {r.ultimo_contacto ? fecha(r.ultimo_contacto) : "Sin contacto"}
                      {r.etapa === "por_vencer" && " · Fin " + fecha(r.trial_fin)}
                    </div>
                  </div>
                  {warning && (
                    <span className="rounded-lg bg-amber-100 p-2 text-sm text-amber-950 sm:col-span-2">
                      {warning}
                    </span>
                  )}
                </div>
                <ChevronRight className="size-4 shrink-0" />
              </Link>
            </li>
          )
        })}
      </ul>
      {!visible.length && (
        <p>
          {rows.length
            ? "Probá con otra búsqueda o etapa."
            : "Todavía no hay leads. Cargá el primero con Nuevo lead."}
        </p>
      )}
    </>
  )
}
