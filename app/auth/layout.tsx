export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
}
import { InternalTheme } from "@/components/internal-theme"

export default function Layout({ children }: { children: React.ReactNode }) {
  return <InternalTheme>{children}</InternalTheme>
}
