"use client"
import { Shell } from "@/components/shell"
import Link from "next/link"
import { useEffect, useState } from "react"
import {
  CalendarDays,
  Check,
  ChevronRight,
  LayoutDashboard,
  RefreshCw,
  ShieldCheck,
  TriangleAlert,
  LoaderCircle,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { localTime } from "@/lib/dates"

const modules = [
  { href: "/alma-calma", title: "Página de reservas", icon: CalendarDays },
  { href: "/panel", title: "Panel del alojamiento", icon: LayoutDashboard },
  { href: "/admin", title: "Superadmin", icon: ShieldCheck },
]

export default function Status() {
  const [attempt, retry] = useState(0)
  const [report, setReport] = useState<{ results: boolean[]; time: string }>()
  useEffect(() => {
    const controller = new AbortController()
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(8000)])
    async function check() {
      const results = await Promise.all(
        modules.map(async ({ href }) => {
          try {
            return (
              await fetch(href, {
                method: "HEAD",
                cache: "no-store",
                redirect: "error",
                signal,
              })
            ).ok
          } catch {
            return false
          }
        }),
      )
      if (!controller.signal.aborted)
        setReport({ results, time: localTime.format(new Date()) })
    }
    void check()
    return () => controller.abort()
  }, [attempt])
  const healthy = report?.results.every(Boolean)
  const Icon = !report ? LoaderCircle : healthy ? Check : TriangleAlert
  return (
    <Shell>
      <div className="mb-7 flex justify-between items-center gap-2">
        <h1 className="text-2xl sm:text-4xl">Estado del sistema</h1>
        <Button
          variant="outline"
          aria-label="Actualizar estado"
          disabled={!report}
          onClick={() => {
            setReport(undefined)
            retry(attempt + 1)
          }}
        >
          <RefreshCw className={!report ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Actualizar</span>
        </Button>
      </div>
      <section
        role="status"
        className="flex items-center gap-4 rounded-lg border border-primary/15 bg-secondary p-5 sm:p-8 min-h-48 pb-32 sm:pb-8 bg-[url('/sierras.svg')] bg-no-repeat bg-bottom-right bg-[length:auto_115px] sm:bg-[length:50%_auto]"
      >
        <span
          className={`rounded-full text-white p-3 ${healthy === false ? "bg-destructive" : "bg-primary"}`}
        >
          <Icon size={26} strokeWidth={2.6} className={!report ? "animate-spin" : ""} />
        </span>
        <div>
          <h2 className="text-xl sm:text-2xl text-primary">
            {!report
              ? "Verificando rutas…"
              : healthy
                ? "Sistema en línea"
                : "Hay rutas sin respuesta"}
          </h2>
          <p className="text-sm mt-1 text-primary">
            {report ? `Última verificación · ${report.time}` : "Consultando los módulos"}
          </p>
        </div>
      </section>
      <h2 className="text-xl mt-10 mb-4">Módulos del sistema</h2>
      <ul className="bg-card rounded-lg border divide-y overflow-hidden">
        {modules.map(({ href, title, icon: ModuleIcon }, i) => (
          <li key={href}>
            <Link
              href={href}
              prefetch={false}
              className="flex items-center gap-3 sm:gap-5 px-3 sm:px-6 py-5 hover:bg-secondary/40 focus-visible:outline-offset-[-3px]"
            >
              <span className="p-2.5 bg-background text-primary rounded-xl">
                <ModuleIcon size={22} />
              </span>
              <div className="grow">
                <h3 className="text-sm sm:text-base">{title}</h3>
                <p className="text-muted-foreground text-sm mt-1">{href}</p>
              </div>
              <span
                className={`inline-flex items-center gap-2 rounded-full px-2.5 py-1 text-xs font-medium ${!report ? "bg-background" : report.results[i] ? "text-confirmed bg-secondary" : "text-destructive bg-red-50"}`}
              >
                <span className="size-1.5 rounded-full bg-current" />
                {!report ? "…" : report.results[i] ? "En línea" : "Error"}
              </span>
              <ChevronRight size={18} className="hidden sm:block text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-5 text-sm text-muted-foreground">
        La verificación comprueba el acceso a las páginas.
      </p>
    </Shell>
  )
}
