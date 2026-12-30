import { useState } from "react"
import { Linking, View } from "react-native"
import { guestMatches, normalizeGuest, phoneKey } from "@lib/guests"
import { clients, type Guest } from "@lib/reports"
import { dateLabel, money } from "@lib/panel"
import { useSession } from "@/core/session"
import { useLoad } from "@/core/useLoad"
import {
  Body,
  Button,
  Card,
  Empty,
  Field,
  Loading,
  Problem,
  Row,
  Screen,
  Strong,
} from "@/core/ui"

export default function Clientes() {
  const { api, property, changed } = useSession()
  const [query, setQuery] = useState("")
  const [open, setOpen] = useState("")
  const [form, setForm] = useState<{
    id: string | null
    name: string
    phone: string
    email: string
    dni: string
    notes: string
    preferences: string
  }>()
  const [error, setError] = useState("")
  const load = useLoad(async () => {
    const [report, guests] = await Promise.all([
      api.report(property.id),
      api.guests(property.id),
    ])
    return clients(report.rows, guests)
  }, "clientes")
  const list = (load.data ?? [])
    .filter((c) => !query.trim() || guestMatches(c.contact, query))
    .slice(0, 60)
  const edit = (g?: Guest) => {
    setError("")
    setForm({
      id: g?.guest ?? null,
      name: g?.name ?? "",
      phone: g?.phone ?? "",
      email: g?.email ?? "",
      dni: g?.dni ?? "",
      notes: g?.notes ?? "",
      preferences: g?.preferences ?? "",
    })
  }
  async function save() {
    const { id, ...fields } = form!
    let contact
    try {
      contact = normalizeGuest(fields)
    } catch (e) {
      return setError(e instanceof Error ? e.message : "Datos inválidos.")
    }
    const message = await api.saveGuest(property.id, contact, id)
    setError(message)
    if (!message) {
      setForm(undefined)
      changed()
    }
  }
  if (form) {
    const set = (k: keyof typeof form) => (v: string) => setForm({ ...form, [k]: v })
    return (
      <Screen>
        <Card>
          <Field label="Nombre" value={form.name} onChangeText={set("name")} />
          <Field
            label="WhatsApp"
            keyboardType="phone-pad"
            value={form.phone}
            onChangeText={set("phone")}
          />
          <Field
            label="Email"
            keyboardType="email-address"
            autoCapitalize="none"
            value={form.email}
            onChangeText={set("email")}
          />
          <Field
            label="DNI"
            keyboardType="number-pad"
            value={form.dni}
            onChangeText={set("dni")}
          />
          <Field
            label="Preferencias"
            multiline
            value={form.preferences}
            onChangeText={set("preferences")}
          />
          <Field label="Notas" multiline value={form.notes} onChangeText={set("notes")} />
          <Problem text={error} />
          <Button label="Guardar" onPress={() => void save()} />
          <Button label="Volver" kind="secondary" onPress={() => setForm(undefined)} />
        </Card>
      </Screen>
    )
  }
  return (
    <Screen refresh={() => void load.reload()} refreshing={load.busy && !!load.data}>
      <Field
        label="Buscar"
        placeholder="Nombre, WhatsApp, email o DNI"
        value={query}
        onChangeText={setQuery}
      />
      <Button
        label="Nuevo cliente"
        icon="person-add-outline"
        kind="secondary"
        onPress={() => edit()}
      />
      <Problem text={load.error} retry={() => void load.reload()} />
      {!load.data && !load.error && <Loading />}
      {load.data && !list.length && <Empty text="Sin clientes para mostrar." />}
      {list.map((c) => (
        <Card
          key={c.contact.guest}
          onPress={() => setOpen(open === c.contact.guest ? "" : c.contact.guest)}
        >
          <Strong>{c.contact.name}</Strong>
          <Body muted>
            {c.stays} {c.stays === 1 ? "estadía" : "estadías"} · {money(String(c.spent))}
          </Body>
          {open === c.contact.guest && (
            <View style={{ gap: 8 }}>
              <Body>
                {[c.contact.phone, c.contact.email, c.contact.dni].filter(Boolean).join(" · ")}
              </Body>
              {c.bookings.slice(0, 5).map((b) => (
                <Body muted key={b.id}>
                  {dateLabel(b.start)} → {dateLabel(b.end)} · {money(b.total)}
                </Body>
              ))}
              <Row>
                {!!c.contact.phone && (
                  <Button
                    label="WhatsApp"
                    icon="logo-whatsapp"
                    onPress={() =>
                      void Linking.openURL("https://wa.me/" + phoneKey(c.contact.phone!))
                    }
                  />
                )}
                <Button label="Editar" kind="secondary" onPress={() => edit(c.contact)} />
              </Row>
            </View>
          )}
        </Card>
      ))}
    </Screen>
  )
}
