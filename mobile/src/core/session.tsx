import AsyncStorage from "@react-native-async-storage/async-storage"
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react"
import type { Property } from "@lib/panel"
import { live, type Api } from "./api"
import { demoApi } from "./demo"
import { supabase } from "./supabase"

type Status = "loading" | "out" | "in" | "empty" | "failed"
type Session = {
  status: Status
  api: Api
  properties: Property[]
  property: Property
  owner: boolean
  choose(id: string): void
  startDemo(): void
  signIn(email: string, password: string): Promise<string>
  signOut(): Promise<void>
  reload(): Promise<void>
  version: number
  changed(): void
}
const Context = createContext<Session | null>(null)
export const useSession = () => useContext(Context)!
const none: Property = { id: "", name: "", slug: "", role: "housekeeping" }

export function SessionProvider({ children }: { children: ReactNode }) {
  const [api, setApi] = useState<Api>(live)
  const [status, setStatus] = useState<Status>("loading")
  const [properties, setProperties] = useState<Property[]>([])
  const [selected, setSelected] = useState("")
  const [version, setVersion] = useState(0)

  const load = useCallback(async (source: Api) => {
    try {
      if (!source.demo) {
        const { data } = await supabase.auth.getSession()
        if (!data.session) return setStatus("out")
      }
      const list = await source.properties()
      const saved = await AsyncStorage.getItem("property")
      setProperties(list ?? [])
      setSelected(list?.find((p) => p.id === saved)?.id ?? list?.[0]?.id ?? "")
      setStatus(list?.length ? "in" : "empty")
    } catch {
      setStatus((current) => (current === "in" ? current : "failed"))
    }
  }, [])

  useEffect(() => {
    void load(live)
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_OUT") setStatus("out")
    })
    return () => data.subscription.unsubscribe()
  }, [load])

  const value: Session = {
    status,
    api,
    properties,
    property: properties.find((p) => p.id === selected) ?? none,
    owner: properties.find((p) => p.id === selected)?.role === "owner",
    version,
    changed: () => setVersion((v) => v + 1),
    choose(id) {
      setSelected(id)
      void AsyncStorage.setItem("property", id)
    },
    startDemo() {
      const source = demoApi()
      setApi(source)
      setStatus("loading")
      void load(source)
    },
    async signIn(email, password) {
      const { error } = await supabase.auth.signInWithPassword({ email, password })
      if (error)
        return error.code === "invalid_credentials"
          ? "Correo o contraseña incorrectos."
          : error.status === 429
            ? "Demasiados intentos. Probá en unos minutos."
            : "No pudimos entrar. Revisá tu conexión."
      setStatus("loading")
      await load(live)
      return ""
    },
    async signOut() {
      if (!api.demo) await supabase.auth.signOut({ scope: "local" })
      setApi(live)
      setProperties([])
      setSelected("")
      setStatus("out")
    },
    reload: () => load(api),
  }
  return <Context.Provider value={value}>{children}</Context.Provider>
}
