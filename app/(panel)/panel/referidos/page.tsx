import { ReferralDashboard } from "@/components/referrals/dashboard"
export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>
}) {
  return <ReferralDashboard owner property={(await searchParams).p} />
}
