import "@/core/polyfills"
import { Stack } from "expo-router"
import { StatusBar } from "expo-status-bar"
import { View } from "react-native"
import { SessionProvider, useSession } from "@/core/session"
import { color } from "@/core/theme"
import { Button, Loading, Screen, Body } from "@/core/ui"
import Login from "@/features/auth/Login"

function Gate() {
  const { status, reload, signOut } = useSession()
  if (status === "out") return <Login />
  if (status === "loading")
    return (
      <View style={{ flex: 1, justifyContent: "center", backgroundColor: color.bg }}>
        <Loading />
      </View>
    )
  if (status !== "in")
    return (
      <Screen>
        <View style={{ paddingTop: 80, gap: 12 }}>
          <Body>
            {status === "empty"
              ? "Tu cuenta todavía no tiene un alojamiento."
              : "No pudimos cargar. Revisá tu conexión."}
          </Body>
          <Button label="Reintentar" onPress={() => void reload()} />
          <Button label="Cerrar sesión" kind="secondary" onPress={() => void signOut()} />
        </View>
      </Screen>
    )
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: color.brand },
        headerTintColor: "#fff",
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="reserva/[id]" options={{ title: "Reserva" }} />
      <Stack.Screen
        name="nueva"
        options={{ title: "Cargar en el calendario", presentation: "modal" }}
      />
      <Stack.Screen name="clientes" options={{ title: "Clientes" }} />
      <Stack.Screen name="limpieza" options={{ title: "Limpieza" }} />
      <Stack.Screen name="reportes" options={{ title: "Reportes" }} />
      <Stack.Screen name="resenas" options={{ title: "Reseñas" }} />
      <Stack.Screen name="canales" options={{ title: "Airbnb y Booking" }} />
      <Stack.Screen name="grupos" options={{ title: "Grupos" }} />
      <Stack.Screen name="experiencias" options={{ title: "Experiencias" }} />
      <Stack.Screen name="feriados" options={{ title: "Precios de feriados" }} />
      <Stack.Screen name="ajustes/index" options={{ title: "Ajustes" }} />
      <Stack.Screen name="ajustes/[section]" options={{ title: "Ajustes" }} />
    </Stack>
  )
}

export default function Layout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Gate />
    </SessionProvider>
  )
}
