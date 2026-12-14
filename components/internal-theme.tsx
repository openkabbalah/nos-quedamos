import { landingTheme } from "@/components/landing/site"
import "./internal-theme.css"

// El panel de muestra en /vista comparte componentes, pero no este layout.
export function InternalTheme({ children }: { children: React.ReactNode }) {
  return (
    <div className="internal min-h-dvh bg-background text-foreground" style={landingTheme}>
      {children}
    </div>
  )
}
