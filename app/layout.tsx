import "@fontsource-variable/inter/index.css"
import "./globals.css"
export const metadata = {
  title: "Nos Quedamos · Sistema de reservas",
  robots: { index: false },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es-AR">
      <body>{children}</body>
    </html>
  )
}
