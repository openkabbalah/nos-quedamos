import { plans } from "./plans"

export function monthlyCommission(
  plan: keyof typeof plans,
  properties: number,
  percent: number,
) {
  const basisPoints = Math.round(percent * 100)
  const cents = Math.round((plans[plan].price * 100 * basisPoints) / 10000)
  return (cents * properties) / 100
}
