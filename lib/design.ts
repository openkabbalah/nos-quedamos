export const validColor = (value: string) => /^#[0-9a-fA-F]{6}$/.test(value)
export const logoLimit = 1024 * 1024
export const logoTypes = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"]
export function validLogoURL(value: string) {
  return !value || (URL.canParse(value) && /^https?:\/\//i.test(value))
}
