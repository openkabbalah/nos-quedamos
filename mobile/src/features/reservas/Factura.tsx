import { useState } from "react"
import type { Detail } from "@lib/panel"
import { useSession } from "@/core/session"
import { Body, Button, Card, Field, Strong } from "@/core/ui"

const names = {
  document: "DNI o pasaporte",
  address: "Calle y número",
  city: "Ciudad",
  province: "Provincia",
  country: "País",
}

// Documento y domicilio del huésped, para facturar.
export default function Factura({ b, readOnly }: { b: Detail; readOnly: boolean }) {
  const { api, property, changed } = useSession()
  const [data, setData] = useState<Record<string, string>>({
    country: b.country ?? "",
    document: b.dni ?? b.passport ?? "",
    province: b.province ?? "",
    city: b.city ?? "",
    address: b.address ?? "",
  })
  const [open, setOpen] = useState(false)
  const [message, setMessage] = useState("")
  async function save() {
    const error = await api
      .saveGuestData(property.id, b.id, data)
      .catch(() => "No se guardó. Revisá tu conexión.")
    setMessage(error || "Datos guardados.")
    if (!error) changed()
  }
  if (!open)
    return (
      <Button
        label="Datos para la factura"
        kind="secondary"
        icon="receipt-outline"
        onPress={() => setOpen(true)}
      />
    )
  return (
    <Card>
      <Strong>Datos para la factura</Strong>
      {(Object.keys(names) as (keyof typeof names)[]).map((key) => (
        <Field
          key={key}
          label={names[key]}
          editable={!readOnly}
          value={data[key]}
          onChangeText={(v) => setData({ ...data, [key]: v })}
        />
      ))}
      {!!message && <Body>{message}</Body>}
      {!readOnly && <Button label="Guardar datos" onPress={() => void save()} />}
    </Card>
  )
}
