import { notFound } from "next/navigation"
import { cache } from "react"
import Link from "next/link"
import { landingTheme } from "@/components/landing/site"
import { published } from "../../server"
import { Details, button } from "../../details"
export const dynamic = "force-dynamic"
const get = cache((slug: string) => published(slug))
type Props = { params: Promise<{ slug: string }> }
export async function generateMetadata({ params }: Props) {
  const p = await get((await params).slug)
  return {
    title: p ? p.name + " en " + p.locality + " | Nos Quedamos" : "Aviso no disponible",
    robots: { index: !!p },
  }
}
export default async function Page({ params }: Props) {
  const { slug } = await params,
    p = await get(slug)
  if (!p) notFound()
  return (
    <main style={landingTheme} className="mx-auto grid max-w-2xl gap-6 px-5 py-10">
      <Link href="/alojamientos">← Alojamientos</Link>
      <Details p={p} />
      <form method="post" action={"/alojamientos/aviso/" + slug + "/consultar"}>
        <button className={button}>Consultar por WhatsApp</button>
      </form>
    </main>
  )
}
