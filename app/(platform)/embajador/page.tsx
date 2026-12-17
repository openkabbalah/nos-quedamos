import { ReferralDashboard } from "@/components/referrals/dashboard"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ auth?: string }>
}) {
  return <ReferralDashboard notice={(await searchParams).auth} />
}
