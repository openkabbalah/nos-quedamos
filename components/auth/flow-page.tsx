import { supabaseUrl, publishableKey } from "@/lib/supabase/config"
import { PasswordFlow } from "./password-flow"
import { connection } from "next/server"
export async function FlowPage({
  mode,
  userId,
}: {
  mode: "invite" | "recovery" | "magiclink" | "change"
  userId?: string
}) {
  await connection()
  if (!supabaseUrl || !publishableKey) return <p>El acceso está pendiente de configuración.</p>
  return <PasswordFlow mode={mode} userId={userId} url={supabaseUrl} apiKey={publishableKey} />
}
