import { Shell } from "@/components/shell"
import { Access } from "@/components/auth/access"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string }>
}) {
  return (
    <Shell>
      <Access path="/panel" notice={(await searchParams).auth} />
    </Shell>
  )
}
