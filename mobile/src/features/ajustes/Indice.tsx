import { router } from "expo-router"
import { openBrowserAsync } from "expo-web-browser"
import { View } from "react-native"
import { sections } from "@lib/settings"
import { useSession } from "@/core/session"
import { web } from "@/core/supabase"
import { color } from "@/core/theme"
import { Button, Card, Body, Icon, Row, Screen, Section, Strong } from "@/core/ui"

const groups: [string, string[]][] = [
  ["Tu alojamiento", ["properties", "photos", "location", "unit_types", "units"]],
  [
    "Precios",
    ["rates", "seasons", "holidays", "promotions", "coupons", "extras", "extra_slots"],
  ],
  ["Cobros y mensajes", ["payment", "message_templates"]],
  ["Equipo y más", ["team_invites", "integration"]],
]

export default function Indice() {
  const { owner } = useSession()
  return (
    <Screen>
      {!owner && <Body muted>Los ajustes los maneja el dueño.</Body>}
      {owner &&
        groups.map(([title, keys]) => (
          <View key={title} style={{ gap: 8 }}>
            <Section>{title}</Section>
            {keys.map((key) => (
              <Card key={key} onPress={() => router.push(`/ajustes/${key}`)}>
                <Row>
                  <View style={{ flex: 1 }}>
                    <Strong>{sections[key][0]}</Strong>
                  </View>
                  <Icon name="chevron-forward" size={18} color={color.muted} />
                </Row>
              </Card>
            ))}
          </View>
        ))}
      {owner && (
        <>
          <Body muted>
            El diseño de tu página y la conexión con Mercado Pago se hacen en la web.
          </Body>
          <Button
            label="Abrir el panel web"
            kind="secondary"
            onPress={() => void openBrowserAsync(web + "/panel")}
          />
        </>
      )}
    </Screen>
  )
}
