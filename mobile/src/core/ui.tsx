import { Ionicons } from "@expo/vector-icons"
import type { ComponentProps, ReactNode } from "react"
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type TextInputProps,
} from "react-native"
import { color } from "./theme"

export type IconName = ComponentProps<typeof Ionicons>["name"]
export const Icon = Ionicons

export function Screen({
  children,
  refresh,
  refreshing = false,
  footer,
}: {
  children: ReactNode
  refresh?: () => void
  refreshing?: boolean
  footer?: ReactNode
}) {
  return (
    <View style={s.screen}>
      <ScrollView
        contentContainerStyle={s.content}
        keyboardShouldPersistTaps="handled"
        refreshControl={
          refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} /> : undefined
        }
      >
        {children}
      </ScrollView>
      {footer}
    </View>
  )
}

export function Card({ children, onPress }: { children: ReactNode; onPress?: () => void }) {
  if (!onPress) return <View style={s.card}>{children}</View>
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [s.card, pressed && s.pressed]}
    >
      {children}
    </Pressable>
  )
}

export const Title = ({ children }: { children: ReactNode }) => (
  <Text accessibilityRole="header" style={s.title}>
    {children}
  </Text>
)
export const Section = ({ children }: { children: ReactNode }) => (
  <Text accessibilityRole="header" style={s.section}>
    {children}
  </Text>
)
export const Body = ({ children, muted }: { children: ReactNode; muted?: boolean }) => (
  <Text style={[s.body, muted && s.muted]}>{children}</Text>
)
export const Strong = ({ children }: { children: ReactNode }) => (
  <Text style={[s.body, s.strong]}>{children}</Text>
)
export const Row = ({ children, gap = 8 }: { children: ReactNode; gap?: number }) => (
  <View style={[s.row, { gap }]}>{children}</View>
)

export function Button({
  label,
  onPress,
  kind = "primary",
  icon,
  disabled,
}: {
  label: string
  onPress: () => void
  kind?: "primary" | "secondary" | "danger"
  icon?: IconName
  disabled?: boolean
}) {
  const ink = kind === "primary" ? "#fff" : kind === "danger" ? color.bad : color.brand
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        kind !== "primary" && s.buttonLight,
        (pressed || disabled) && s.pressed,
      ]}
    >
      {icon && <Ionicons name={icon} size={18} color={ink} />}
      <Text style={[s.buttonText, { color: ink }]}>{label}</Text>
    </Pressable>
  )
}

export function Chip({
  label,
  active,
  onPress,
}: {
  label: string
  active: boolean
  onPress: () => void
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      style={[s.chip, active && s.chipOn]}
    >
      <Text style={[s.chipText, active && { color: "#fff" }]}>{label}</Text>
    </Pressable>
  )
}

export function Choice<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label?: string
  value: T
  options: [T, string][]
  onChange: (v: T) => void
}) {
  return (
    <View style={s.field}>
      {label && <Text style={s.label}>{label}</Text>}
      <View style={[s.row, s.wrap]}>
        {options.map(([v, text]) => (
          <Chip key={v} label={text} active={v === value} onPress={() => onChange(v)} />
        ))}
      </View>
    </View>
  )
}

export function Badge({ text, ink, bg }: { text: string; ink: string; bg: string }) {
  return (
    <View style={[s.badge, { backgroundColor: bg }]}>
      <Text style={[s.badgeText, { color: ink }]}>{text}</Text>
    </View>
  )
}

export function Field({ label, ...props }: { label: string } & TextInputProps) {
  return (
    <View style={s.field}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={color.muted}
        {...props}
        style={[s.input, props.multiline && s.area]}
      />
    </View>
  )
}

export function Stepper({
  label,
  value,
  min = 0,
  onChange,
}: {
  label: string
  value: number
  min?: number
  onChange: (v: number) => void
}) {
  return (
    <View style={s.stepper}>
      <Text style={s.body}>{label}</Text>
      <View style={[s.row, { gap: 14 }]}>
        <Pressable
          accessibilityLabel={"Quitar " + label}
          onPress={() => onChange(Math.max(min, value - 1))}
          style={s.round}
        >
          <Ionicons name="remove" size={18} color={color.brand} />
        </Pressable>
        <Text style={[s.body, s.strong, { minWidth: 20, textAlign: "center" }]}>{value}</Text>
        <Pressable
          accessibilityLabel={"Sumar " + label}
          onPress={() => onChange(value + 1)}
          style={s.round}
        >
          <Ionicons name="add" size={18} color={color.brand} />
        </Pressable>
      </View>
    </View>
  )
}

export const Loading = () => (
  <ActivityIndicator
    accessibilityLabel="Cargando"
    color={color.brand}
    style={{ margin: 40 }}
  />
)
export function Problem({ text, retry }: { text: string; retry?: () => void }) {
  if (!text) return null
  return (
    <View accessibilityRole="alert" style={s.problem}>
      <Text style={{ color: color.bad }}>{text}</Text>
      {retry && <Button label="Reintentar" kind="secondary" onPress={retry} />}
    </View>
  )
}
export const Empty = ({ text }: { text: string }) => <Text style={s.empty}>{text}</Text>

export function confirm(title: string, action: () => void) {
  if (Platform.OS === "web") {
    if (window.confirm(title)) action()
    return
  }
  Alert.alert(title, undefined, [
    { text: "Volver", style: "cancel" },
    { text: "Confirmar", style: "destructive", onPress: action },
  ])
}

const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: color.bg },
  content: { padding: 16, gap: 12, paddingBottom: 96 },
  card: {
    backgroundColor: color.card,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: color.line,
    padding: 14,
    gap: 8,
  },
  pressed: { opacity: 0.6 },
  title: { fontSize: 22, fontWeight: "700", color: color.ink },
  section: { fontSize: 16, fontWeight: "700", color: color.ink, marginTop: 8 },
  body: { fontSize: 15, color: color.ink },
  strong: { fontWeight: "700" },
  muted: { color: color.muted },
  row: { flexDirection: "row", alignItems: "center", flexWrap: "wrap" },
  wrap: { flexWrap: "wrap", gap: 8 },
  button: {
    minHeight: 48,
    borderRadius: 999,
    backgroundColor: color.brand,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingHorizontal: 18,
  },
  buttonLight: { backgroundColor: color.card, borderWidth: 1, borderColor: color.line },
  buttonText: { fontSize: 15, fontWeight: "700" },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 9,
    borderRadius: 999,
    backgroundColor: color.card,
    borderWidth: 1,
    borderColor: color.line,
  },
  chipOn: { backgroundColor: color.brand, borderColor: color.brand },
  chipText: { fontSize: 14, color: color.ink },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 999,
    alignSelf: "flex-start",
  },
  badgeText: { fontSize: 12, fontWeight: "700" },
  field: { gap: 6 },
  label: { fontSize: 13, color: color.muted, fontWeight: "600" },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: color.line,
    borderRadius: 12,
    paddingHorizontal: 12,
    fontSize: 15,
    color: color.ink,
    backgroundColor: color.card,
  },
  area: { minHeight: 96, paddingTop: 10, textAlignVertical: "top" },
  stepper: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  round: {
    width: 36,
    height: 36,
    borderRadius: 18,
    borderWidth: 1,
    borderColor: color.line,
    alignItems: "center",
    justifyContent: "center",
  },
  problem: { backgroundColor: color.badBg, borderRadius: 12, padding: 12, gap: 8 },
  empty: { color: color.muted, textAlign: "center", paddingVertical: 20 },
})
