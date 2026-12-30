import { Tabs } from "expo-router"
import { useSession } from "@/core/session"
import { color } from "@/core/theme"
import { Icon, type IconName } from "@/core/ui"

const tabs: [string, string, IconName][] = [
  ["index", "Hoy", "today-outline"],
  ["calendario", "Calendario", "calendar-outline"],
  ["reservas", "Reservas", "list-outline"],
  ["mas", "Más", "menu-outline"],
]

export default function TabsLayout() {
  const { property, api } = useSession()
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: color.brand },
        headerTintColor: "#fff",
        headerTitleAlign: "left",
        tabBarActiveTintColor: color.brand,
      }}
    >
      {tabs.map(([name, title, icon]) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            headerTitle:
              name === "index" ? property.name + (api.demo ? " · prueba" : "") : title,
            tabBarIcon: ({ color: tint, size }) => (
              <Icon name={icon} color={tint as string} size={size} />
            ),
          }}
        />
      ))}
    </Tabs>
  )
}
