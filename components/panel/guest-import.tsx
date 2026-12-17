import { useState, useMemo } from "react"
import { Download, Upload } from "lucide-react"
import { importGuests } from "@/app/(panel)/panel/actions"
import { Button } from "@/components/ui/button"
import { labels } from "@/lib/guests"
import { download, type Guest } from "@/lib/reports"
import {
  columns,
  detect,
  maxBytes,
  parseCSV,
  preview,
  sheetData,
  type Mapping,
  type Sheet,
  type Issue,
} from "@/lib/guest-import"
import { Dialog } from "./modals"

async function read(file: File) {
  if (file.size > maxBytes) throw Error("El archivo supera los 2 MB.")
  if (/\.csv$/i.test(file.name)) return sheetData(parseCSV(await file.text()))
  if (!/\.xlsx$/i.test(file.name)) throw Error("Elegí un archivo CSV o XLSX.")
  const { readSheet } = await import("read-excel-file/browser")
  const rows = await readSheet(file, { parseNumber: (n) => n }).catch(() => {
    throw Error("No pudimos leer la primera hoja de Excel.")
  })
  return sheetData(rows.map((row) => row.map((cell) => String(cell ?? "").trim())))
}

export function GuestImport({
  p,
  guests,
  refresh,
  close,
}: {
  p: string
  guests: Guest[]
  refresh: () => void
  close: () => void
}) {
  const [file, setFile] = useState<Sheet>(),
    [map, setMap] = useState<Mapping>({}),
    [error, fail] = useState(""),
    [busy, setBusy] = useState(false)
  const [done, finish] = useState<{ saved: number; issues: Issue[] }>()
  const mapped = Object.values(map).filter((i) => i >= 0)
  const problem =
    map.name < 0
      ? "Elegí la columna de nombre."
      : new Set(mapped).size !== mapped.length
        ? "Usá cada columna una sola vez."
        : ""
  const result = useMemo(
    () => (file && !problem ? preview(file, map, guests) : null),
    [file, map, guests, problem],
  )
  const issues = done?.issues ?? result?.issues ?? []
  const duplicates = issues.filter((i) => i.duplicate).length
  async function confirm() {
    if (!result || busy || !result.valid.length) return
    setBusy(true)
    fail("")
    try {
      const response = await importGuests(
        p,
        result.valid.map((v) => v.data),
      )
      if (response.error) return fail(response.error)
      const late = response.duplicates.map(({ index }) => {
        const { row, data } = result.valid[index]
        return { row, name: data.name, duplicate: true, reason: "Ya existe en Clientes" }
      })
      finish({
        saved: response.saved,
        issues: [...result.issues, ...late].sort((a, b) => a.row - b.row),
      })
      refresh()
    } catch {
      fail("No pudimos confirmar el resultado. Revisá Clientes antes de reintentar.")
    } finally {
      setBusy(false)
    }
  }
  return (
    <Dialog
      title={done ? "Importación finalizada" : "Importar clientes"}
      wide
      close={() => {
        if (!busy) close()
      }}
      error={error}
    >
      <div className="space-y-4 p-5 text-sm sm:p-7">
        {!done && (
          <>
            <p>
              Usá un CSV o la primera hoja de un Excel (.xlsx) con encabezados. Hasta 2.000
              filas y 2 MB. No se enviarán mensajes.
            </p>
            <div className="flex flex-wrap items-end gap-3">
              <label className="min-w-0 flex-1">
                Archivo de clientes
                <input
                  type="file"
                  accept=".csv,.xlsx"
                  disabled={busy}
                  onChange={async (e) => {
                    const f = e.currentTarget.files?.[0]
                    setFile(undefined)
                    fail("")
                    if (!f) return
                    setBusy(true)
                    try {
                      const sheet = await read(f)
                      setMap(detect(sheet.headers))
                      setFile(sheet)
                    } catch (e) {
                      fail(e instanceof Error ? e.message : "Archivo inválido.")
                    } finally {
                      setBusy(false)
                    }
                  }}
                />
              </label>
              <Button
                variant="outline"
                onClick={() =>
                  download("plantilla-clientes", [
                    ["nombre", "whatsapp", "email", "dni", "notas"],
                  ])
                }
              >
                <Download />
                Descargar plantilla
              </Button>
            </div>
            {file && (
              <>
                <h3>Asigná las columnas</h3>
                <fieldset disabled={busy} className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                  {columns.map((f) => (
                    <label key={f}>
                      {labels[f]}
                      {f === "name" ? " *" : ""}
                      <select
                        value={map[f]}
                        onChange={(e) => setMap({ ...map, [f]: Number(e.target.value) })}
                      >
                        <option value={-1}>{f === "name" ? "Elegí columna" : "Omitir"}</option>
                        {file.headers.map((h, i) => (
                          <option key={i} value={i}>
                            {h || "Columna " + (i + 1)}
                          </option>
                        ))}
                      </select>
                    </label>
                  ))}
                </fieldset>
                {problem && <p role="alert">{problem}</p>}
                <div className="overflow-auto rounded-xl border">
                  <table className="w-full text-left text-xs">
                    <caption className="p-3 text-left font-semibold">
                      Vista previa · primeras filas
                    </caption>
                    <thead className="bg-muted">
                      <tr>
                        <th className="p-2">Fila</th>
                        {file.headers.map((h, i) => (
                          <th className="p-2" key={i}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {file.rows.slice(0, 5).map((r, i) => (
                        <tr className="border-t" key={i}>
                          <td className="p-2">{i + 2}</td>
                          {r.map((v, j) => (
                            <td className="max-w-52 truncate p-2" key={j}>
                              {v || "—"}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </>
        )}
        {(result || done) && (
          <div
            role="status"
            className="grid grid-cols-3 gap-2 rounded-xl bg-secondary p-4 text-center font-semibold"
          >
            <span>
              {done ? "Importados" : "Válidos"} · {done?.saved ?? result?.valid.length}
            </span>
            <span>Duplicados · {duplicates}</span>
            <span>Con errores · {issues.length - duplicates}</span>
          </div>
        )}
        {issues.length > 0 && (
          <>
            <div className="max-h-32 overflow-auto">
              {issues.map((i) => (
                <p className="break-words py-1" key={i.row}>
                  Fila {i.row} · {i.name || "Sin nombre"} · {i.reason}
                </p>
              ))}
            </div>
            <Button
              variant="outline"
              onClick={() =>
                download("clientes-omitidos", [
                  ["Fila", "Nombre", "Motivo"],
                  ...issues.map((i) => [String(i.row), i.name, i.reason]),
                ])
              }
            >
              <Download />
              Descargar reporte de omitidos
            </Button>
          </>
        )}
        <div className="flex justify-end gap-2">
          {done ? (
            <Button onClick={close}>Volver a Clientes</Button>
          ) : (
            <>
              <Button variant="outline" disabled={busy} onClick={close}>
                Cancelar
              </Button>
              <Button disabled={busy || !result?.valid.length} onClick={confirm}>
                <Upload />
                {busy ? "Procesando…" : "Confirmar importación"}
              </Button>
            </>
          )}
        </div>
      </div>
    </Dialog>
  )
}
