import "react-native-url-polyfill/auto"
import AsyncStorage from "@react-native-async-storage/async-storage"
import { createClient } from "@supabase/supabase-js"
import { AppState, Platform } from "react-native"

// La dirección y la clave publicable son públicas: van también en la web.
export const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL ?? "https://fzuyiuxzjpfhpbluzndu.supabase.co",
  process.env.EXPO_PUBLIC_SUPABASE_KEY ?? "sb_publishable_a_vFJz4fx1OZTM82fct4Gw_YBkEXh_s",
  {
    auth: {
      storage: AsyncStorage,
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  },
)

export const web = "https://nosquedamos.com.ar"

if (Platform.OS !== "web")
  AppState.addEventListener("change", (state) => {
    if (state === "active") supabase.auth.startAutoRefresh()
    else supabase.auth.stopAutoRefresh()
  })
