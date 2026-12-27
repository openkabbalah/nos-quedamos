import { ListingForm } from "../form"
export const dynamic = "force-dynamic"
export const metadata = {
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
}
export default function Page() {
  return <ListingForm edit />
}
