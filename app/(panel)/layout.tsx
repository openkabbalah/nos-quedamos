import { InternalTheme } from "@/components/internal-theme"
import type { Metadata, Viewport } from "next"
import { RegisterPanelApp } from "@/components/panel/install"

// Solo el panel se instala como app: los visitantes usan la página del alojamiento en el navegador.
export const metadata: Metadata = {
  manifest: "/panel.webmanifest",
  applicationName: "Nos Quedamos",
  appleWebApp: { capable: true, title: "Nos Quedamos", statusBarStyle: "default" },
  icons: { apple: "/icons/apple-touch-icon.png" },
}
export const viewport: Viewport = { themeColor: "#0B2A33" }

export default function PanelLayout({ children }: { children: React.ReactNode }) {
  return (
    <InternalTheme>
      {children}
      <RegisterPanelApp />
    </InternalTheme>
  )
}
