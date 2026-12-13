import "@fontsource-variable/inter/index.css"
import "./globals.css"
import Link from "next/link"
import { MapPin } from "lucide-react"
export const metadata = {
  title: "Nos Quedamos · Sistema de reservas",
  robots: { index: false },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>
        <header className="border-b">
          <div className="mx-auto flex h-20 max-w-5xl items-center justify-between px-5">
            <Link
              href="/"
              className="flex items-center gap-2 text-xl tracking-tight font-bold text-primary"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 40 40"
                className="size-10"
                fill="none"
                stroke="currentColor"
                strokeWidth="3"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <circle cx="27" cy="11" r="8" stroke="none" fill="var(--accent)" />
                <path d="M3 24 17 9l15 15M8 20v12h8V22h5v10h15M28 21v5" />
              </svg>
              Nos Quedamos
            </Link>
            <span className="hidden sm:flex gap-2 items-center text-sm text-muted-foreground">
              <MapPin size={16} />
              Córdoba, Argentina
            </span>
          </div>
        </header>
        <main className="max-w-4xl mx-auto px-5 py-10 sm:py-16">{children}</main>
      </body>
    </html>
  )
}
