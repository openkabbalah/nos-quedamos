import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
export function ModulePage({ title, subtitle }: { title: string; subtitle: string }) {
  return (
    <section className="rounded-lg bg-card border p-7">
      <h1 className="text-3xl">{title}</h1>
      <p className="my-5 text-muted-foreground">{subtitle}</p>
      <Button asChild>
        <Link href="/">
          <ArrowLeft />
          Volvé al estado del sistema
        </Link>
      </Button>
    </section>
  )
}
