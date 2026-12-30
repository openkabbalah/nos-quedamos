export const color = {
  brand: "#0B2A33",
  accent: "#22D3EE",
  accentInk: "#05333D",
  bg: "#F5F6F7",
  card: "#FFFFFF",
  ink: "#15181B",
  muted: "#5F6B72",
  line: "#E3E7EA",
  ok: "#246548",
  okBg: "#E3F2EA",
  warn: "#865403",
  warnBg: "#FCF0D9",
  bad: "#B34845",
  badBg: "#F9E4E3",
  blocked: "#C9CFD3",
}
export const statusColor: Record<string, [string, string]> = {
  confirmed: [color.ok, color.okBg],
  pending: [color.warn, color.warnBg],
  in_house: [color.accentInk, "#CFF6FC"],
  completed: [color.muted, "#ECEFF1"],
  cancelled: [color.bad, color.badBg],
}
export const channelColor: Record<string, string> = {
  direct: "#0E7490",
  booking: "#1D4ED8",
  airbnb: "#E0565B",
}
