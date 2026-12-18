import { CalendarCheck, CalendarX, ExternalLink, CalendarDays } from "lucide-react"
import { dateLabel, offset, type IcalDetail } from "@/lib/panel"
import { sources } from "@/lib/plan"
import { Button } from "@/components/ui/button"

const kindLabels = { reserva: "Reserva", bloqueo: "Bloqueado", desconocido: "No disponible" }

export function IcalBar({ detail }: { detail: IcalDetail }) {
  const { kind, source } = detail
  const name = sources[source]
  const label = kindLabels[kind] + " · " + name
  const Icon =
    kind === "reserva" ? CalendarCheck : kind === "bloqueo" ? CalendarX : CalendarDays
  const color =
    kind !== "reserva"
      ? "border border-dashed border-block-line bg-blocked text-foreground"
      : source === "airbnb"
        ? "bg-rose-700 text-white"
        : "bg-blue-800 text-white"
  return (
    <span
      title={label + " · iCal"}
      className={"flex h-full items-center gap-1 rounded-lg px-1.5 font-semibold " + color}
    >
      <Icon aria-hidden size={15} className="shrink-0" />
      <span className="min-w-0 leading-4">
        {kind === "reserva" ? (
          <>
            <span className="sr-only">Reserva · </span>
            {name}
          </>
        ) : (
          label
        )}
        <span className="sr-only"> · iCal</span>
      </span>
    </span>
  )
}

function safeUrl({ reservationUrl, source }: IcalDetail) {
  if (!reservationUrl || source === "otro") return null
  try {
    const url = new URL(reservationUrl)
    const domain = source + ".com"
    if (
      url.protocol === "https:" &&
      !url.username &&
      !url.password &&
      !url.port &&
      (url.hostname === domain || url.hostname.endsWith("." + domain))
    )
      return url.href
  } catch {
    return null
  }
  return null
}

export function IcalDetails({
  detail,
  end,
  unit,
}: {
  detail: IcalDetail
  end: string
  unit: string
}) {
  const { source, kind, start, phoneLast4, syncedAt } = detail
  const platform = sources[source]
  const link = safeUrl(detail)
  const nights = offset(start, end)
  const full = { dateStyle: "medium" } as const
  const type =
    kind === "reserva" ? "Reserva" : kind === "bloqueo" ? "Bloqueo" : "Tipo sin confirmar"
  return (
    <div className="space-y-5 p-5 text-sm [overflow-wrap:anywhere]">
      <div>
        <p className="font-medium text-muted-foreground">{type} · Solo lectura</p>
        <h3 className="text-xl font-bold">
          {platform} · {unit}
        </h3>
      </div>
      <div className="rounded-xl bg-muted p-4">
        <dl className="grid grid-cols-2 gap-3">
          <div>
            <dt>Entrada</dt>
            <dd className="font-semibold">{dateLabel(start, full)}</dd>
          </div>
          <div>
            <dt>Salida</dt>
            <dd className="font-semibold">{dateLabel(end, full)}</dd>
          </div>
        </dl>
        <p className="mt-3 border-t pt-2 font-semibold">
          {nights} {nights === 1 ? "noche" : "noches"}
        </p>
      </div>
      {kind === "desconocido" && (
        <p>
          El calendario indica que la unidad no está disponible. No especifica si es una
          reserva o un bloqueo.
        </p>
      )}
      {phoneLast4 && (
        <p>
          Últimos 4 dígitos del teléfono · <strong>{phoneLast4}</strong>
        </p>
      )}
      {source === "airbnb" && kind === "reserva" && (
        <p>
          Airbnb no comparte el nombre del huésped por iCal. Para ver los datos completos, abrí
          la reserva en Airbnb.
        </p>
      )}
      {link && (
        <Button asChild className="w-full">
          <a href={link} target="_blank" rel="noopener noreferrer">
            Ver en {platform} <ExternalLink aria-hidden />
          </a>
        </Button>
      )}
      <div className="space-y-2 border-t pt-4 text-muted-foreground">
        <p>
          Última sincronización ·{" "}
          {syncedAt
            ? dateLabel(syncedAt, { dateStyle: "short", timeStyle: "short" }) + " (Argentina)"
            : "Sin información"}
        </p>
        <p>
          Los cambios se hacen en {source === "otro" ? "el calendario de origen" : platform}.
          Para desconectar el calendario, el dueño puede ir a{" "}
          <strong>Plan → Airbnb y Booking</strong>, buscar la unidad y tocar el ícono de la
          papelera.
        </p>
      </div>
    </div>
  )
}
