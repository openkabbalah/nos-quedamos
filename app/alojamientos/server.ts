import "server-only"
import { rpc } from "@/lib/booking-server"
import type { Profile } from "@/lib/free-listings"
export const enabled = process.env.FREE_LISTINGS !== "0"
export async function hash(text: string) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text))
  return Array.from(new Uint8Array(digest), (n) => n.toString(16).padStart(2, "0")).join("")
}
export async function published(target: string, visitor: string | null = null) {
  if (!enabled) return null
  return rpc<Profile | null>("free_public", { target, visitor })
}
