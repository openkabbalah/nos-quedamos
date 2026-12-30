import { Heart } from "lucide-react"
import Link from "next/link"
import { Logo } from "@/components/logo"

export const action =
  "flex h-11 items-center gap-1.5 rounded-full bg-[#22D3EE] px-4 text-sm font-bold whitespace-nowrap text-[#0B2A33]"

export function Brand() {
  return (
    <Link href="/" className="flex items-center gap-2 font-bold text-white">
      <Logo variant="claro" size={30} />
      Nos Quedamos
    </Link>
  )
}

export function Footer() {
  return (
    <footer className="bg-[#0B2A33] text-white">
      <div className="mx-auto grid max-w-3xl gap-6 px-4 py-10 text-center">
        <section className="grid justify-items-center gap-3 rounded-3xl bg-[#15404C] px-5 py-7">
          <p className="font-bold text-[#22D3EE]">¿Tenés cabañas o un alojamiento?</p>
          <h2 className="text-2xl font-bold text-balance">
            Menos mensajes sueltos, más reservas en orden
          </h2>
          <p className="max-w-md text-[#D8E5E9]">
            Con nuestro sistema de reservas simple ves todo tu calendario en un solo lugar, te
            reservan directo desde tu propia página y no pagás comisión.
          </p>
          <Link
            href="/registro"
            className="flex h-13 items-center rounded-xl bg-[#22D3EE] px-6 text-lg font-bold text-[#0B2A33]"
          >
            Probalo 15 días gratis
          </Link>
        </section>
        <div className="grid justify-items-center gap-3">
          <Brand />
          <p className="text-sm text-[#D8E5E9]">
            Hecho con{" "}
            <Heart aria-label="amor" className="inline size-4 fill-[#22D3EE] text-[#22D3EE]" />{" "}
            para quienes nos apasiona viajar y ahorrar.
          </p>
        </div>
      </div>
    </footer>
  )
}
