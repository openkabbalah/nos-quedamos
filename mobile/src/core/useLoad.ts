import { useFocusEffect } from "expo-router"
import { useCallback, useState } from "react"
import { useSession } from "./session"

// Carga datos al mostrar la pantalla y después de cada cambio guardado.
export function useLoad<T>(load: () => Promise<T>, key: string) {
  const { version, property } = useSession()
  const [state, setState] = useState<{ key: string; data?: T; error: string }>({
    key,
    error: "",
  })
  const [busy, setBusy] = useState(false)
  const stamp = property.id + ":" + key
  const run = useCallback(async () => {
    setBusy(true)
    try {
      setState({ key: stamp, data: await load(), error: "" })
    } catch (e) {
      setState({ key: stamp, error: e instanceof Error ? e.message : "No pudimos cargar." })
    }
    setBusy(false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp])
  useFocusEffect(
    useCallback(() => {
      void run()
    }, [run, version]),
  )
  const fresh = state.key === stamp
  return {
    data: fresh ? state.data : undefined,
    error: fresh ? state.error : "",
    busy,
    reload: run,
  }
}
