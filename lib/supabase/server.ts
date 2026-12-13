import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { publishableKey, supabaseUrl } from "./config"

export async function serverClient(readOnly = false) {
  const jar = await cookies()
  if (!supabaseUrl || !publishableKey) return null
  return createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(values) {
        // En Server Components la renovación ya se procesó antes del render.
        if (!readOnly)
          for (const { name, value, options } of values) jar.set(name, value, options)
      },
    },
  })
}
