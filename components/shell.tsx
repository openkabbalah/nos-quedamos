import { Logo } from "./logo"
import Link from "next/link"
import { MapPin } from "lucide-react"
export function Shell({ children }: { children: React.ReactNode }) {
  return (
    <>
      <header className="border-b">
        <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-5">
          <Link
            href="/"
            className="flex items-center gap-2 text-xl tracking-tight font-bold whitespace-nowrap text-link"
          >
            <Logo variant="claro" size={40} className="shrink-0" />
            Nos Quedamos
          </Link>
          <span className="hidden sm:flex gap-2 items-center text-sm text-muted-foreground">
            <MapPin size={16} />
            Córdoba, Argentina
          </span>
        </div>
      </header>
      <main className="max-w-4xl mx-auto px-5 py-10 sm:py-16">{children}</main>
    </>
  )
}
