import { plans } from "./plans"

export const commissionPercent = 30

export function monthlyCommission(plan: keyof typeof plans, properties: number) {
  return (plans[plan].price * commissionPercent * properties) / 100
}
