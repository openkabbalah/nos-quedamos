import { router, type Href } from "expo-router"
import { openBrowserAsync } from "expo-web-browser"
import { View } from "react-native"
import { dateLabel } from "@lib/panel"
import { useSession } from "@/core/session"
import { web } from "@/core/supabase"
import { color } from "@/core/theme"
import { useLoad } from "@/core/useLoad"
import {
  Body,
  Button,
  Card,
  Chip,
  confirm,
  Icon,
  type IconName,
  Row,
  Screen,
  Section,
  Strong,
} from "@/core/ui"

export default function Mas() {
  const { api, property, properties, choose, owner, signOut } = useSession()
  const cleaner = property.role === "housekeeping"
  const plan = useLoad(async () => (owner ? await api.plan(property.id) : null), "plan").data
  const link = (label: string, detail: string, icon: IconName, open: () => void) => (
    <Card key={label} onPress={open}>
      <Row gap={12}>
        <Icon name={icon} size={22} color={color.brand} />
        <View style={{ flex: 1 }}>
          <Strong>{label}</Strong>
          <Body muted>{detail}</Body>
        </View>
        <Icon name="chevron-forward" size={18} color={color.muted} />
      </Row>
    </Card>
  )
  const go = (path: Href) => () => router.push(path)
  return (
    <Screen>
      {properties.length > 1 && (
        <>
          <Section>Alojamiento</Section>
          <Row>
            {properties.map((p) => (
              <Chip
                key={p.id}
                label={p.name}
                active={p.id === property.id}
                onPress={() => choose(p.id)}
              />
            ))}
          </Row>
        </>
      )}
      <Section>Día a día</Section>
      {link("Limpieza", "Qué unidades están listas", "sparkles-outline", go("/limpieza"))}
      {!cleaner &&
        link("Clientes", "Tus huéspedes y su historial", "people-outline", go("/clientes"))}
      {!cleaner &&
        link(
          "Fechas libres",
          "Publicá gratis con precio especial",
          "pricetag-outline",
          () => void openBrowserAsync(web + "/ofertas/publicar"),
        )}
      {!cleaner &&
        link("Grupos", "Pedidos de presupuesto", "people-circle-outline", go("/grupos"))}
      {!cleaner &&
        link("Experiencias", "Turnos y anotados", "calendar-outline", go("/experiencias"))}
      {owner && (
        <>
          <Section>Tu negocio</Section>
          {link(
            "Precios de feriados",
            "Fines de semana largos que vienen",
            "flame-outline",
            go("/feriados"),
          )}
          {link(
            "Reportes",
            "Ocupación, ingresos y canales",
            "bar-chart-outline",
            go("/reportes"),
          )}
          {link("Reseñas", "Leé y respondé", "star-outline", go("/resenas"))}
          {link("Airbnb y Booking", "Calendarios conectados", "sync-outline", go("/canales"))}
          {link(
            "Ajustes",
            "Alojamiento, precios, fotos, cobros y más",
            "settings-outline",
            go("/ajustes"),
          )}
        </>
      )}
      {plan && (
        <Card>
          <Strong>
            Plan {plan.pro ? "Pro" : "Base"}
            {plan.trial ? " · prueba" : ""}
          </Strong>
          {plan.until && (
            <Body muted>
              Vigente hasta el {dateLabel(plan.until, { day: "numeric", month: "long" })}
            </Body>
          )}
        </Card>
      )}
      {link(
        "Privacidad",
        "Cómo cuidamos tus datos",
        "shield-checkmark-outline",
        () => void openBrowserAsync(web + "/privacidad"),
      )}
      <Button
        label={api.demo ? "Salir del modo de prueba" : "Cerrar sesión"}
        kind="secondary"
        onPress={() =>
          api.demo ? void signOut() : confirm("¿Cerrar sesión?", () => void signOut())
        }
      />
    </Screen>
  )
}
