import { openBrowserAsync } from "expo-web-browser"
import { useState } from "react"
import { Image, KeyboardAvoidingView, Platform, ScrollView, Text, View } from "react-native"
import { useSession } from "@/core/session"
import { web } from "@/core/supabase"
import { color } from "@/core/theme"
import { Button, Field, Problem } from "@/core/ui"

export default function Login() {
  const { signIn, startDemo } = useSession()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState("")
  const [busy, setBusy] = useState(false)
  async function enter() {
    setBusy(true)
    setError(await signIn(email.trim(), password))
    setBusy(false)
  }
  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      style={{ flex: 1, backgroundColor: color.brand }}
    >
      <ScrollView
        contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 24, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <View style={{ alignItems: "center", gap: 10 }}>
          <Image
            source={require("../../../assets/icon.png")}
            style={{ width: 84, height: 84, borderRadius: 20 }}
          />
          <Text style={{ color: "#fff", fontSize: 24, fontWeight: "800" }}>Nos Quedamos</Text>
          <Text style={{ color: "#B8D4DC", fontSize: 15 }}>
            Tu alojamiento, desde el celular
          </Text>
        </View>
        <View style={{ backgroundColor: color.card, borderRadius: 20, padding: 18, gap: 12 }}>
          <Field
            label="Correo electrónico"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            autoComplete="email"
          />
          <Field
            label="Contraseña"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoComplete="current-password"
          />
          <Problem text={error} />
          <Button
            label="Entrar"
            onPress={() => void enter()}
            disabled={busy || !email || !password}
          />
          <Button
            label="¿No tenés contraseña? Creala en la web"
            kind="secondary"
            onPress={() => void openBrowserAsync(web + "/panel")}
          />
        </View>
        <Button label="Probar con datos de ejemplo" kind="secondary" onPress={startDemo} />
      </ScrollView>
    </KeyboardAvoidingView>
  )
}
