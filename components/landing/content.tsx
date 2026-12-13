import { ArrowRight } from "lucide-react"

// Piezas de las páginas de contenido (GEO).
export const h2 = "text-3xl leading-tight sm:text-4xl"
export const body = "mt-4 text-lg leading-relaxed text-[#484848]"
export const note = "mt-3 text-sm leading-relaxed text-[#717171]"

export function Table({
  head,
  rows,
  strong,
}: {
  head: readonly string[]
  rows: readonly (readonly string[])[]
  strong?: number
}) {
  return (
    <div className="mt-8 overflow-x-auto rounded-3xl ring-1 ring-black/10">
      <table className="w-full min-w-[520px]">
        <thead>
          <tr className="bg-[#F7F7F7] text-sm">
            {head.map((h, i) => (
              <th
                key={h}
                className={
                  "px-5 py-3.5 font-semibold " + (i === 0 ? "text-left" : "text-right")
                }
              >
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r[0]} className="border-t border-black/5">
              {r.map((c, i) => (
                <td
                  key={i}
                  className={
                    "px-5 py-3 " +
                    (i === 0 ? "text-left" : "text-right") +
                    (i === strong ? " font-semibold" : "")
                  }
                >
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function Quote({ children }: { children: React.ReactNode }) {
  return (
    <blockquote className="mt-5 rounded-2xl rounded-bl-sm bg-[#E7FCE3] px-5 py-4 whitespace-pre-line text-[#1F3B1A]">
      {children}
    </blockquote>
  )
}

export function Cta({ link, light }: { link: string; light?: boolean }) {
  return (
    <a
      href={link}
      className={
        "inline-flex items-center gap-2 rounded-full bg-primary px-7 py-4 font-semibold text-[#05333D]" +
        (light ? "" : " shadow-lg shadow-primary/30")
      }
    >
      Probalo 15 días gratis <ArrowRight size={18} />
    </a>
  )
}
