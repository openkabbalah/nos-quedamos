export const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
export const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"

export function destination(value: unknown) {
  return value === "/embajador" ? "/embajador" : value === "/admin" ? "/admin" : "/panel"
}
