export { listingInput, type Profile } from "../supabase/functions/_shared/listing"
import type { Profile } from "../supabase/functions/_shared/listing"
export type Notice = {
  slug: string
  profile: Profile
  email: string
  news_at: string | null
  updated_at: string
  status: string
  clicks: number
  referral_code?: string | null
}
export { validPhoto } from "../supabase/functions/_shared/listing-photo"
