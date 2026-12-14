type LogoProps = {
  variant?: "claro" | "oscuro"
  size?: number
  className?: string
}

// El nombre de la marca ya se lee en el texto junto al símbolo.
export function Logo({ variant = "oscuro", size = 32, className }: LogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      viewBox="4 8 92 86"
      width={size}
      height={size}
      className={className}
      fill="none"
      strokeWidth="9"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M10,46 L50,14 L90,46" stroke={variant === "claro" ? "#FFFFFF" : "#0B2A33"} />
      <path d="M30,88 V66 A20,20 0 0 1 70,66 V88" stroke="#22D3EE" />
    </svg>
  )
}
