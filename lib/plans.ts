export const plans = {
  base: { name: "Base", price: 49000, founder: 34300 },
  pro: { name: "Pro", price: 79000, founder: 55300 },
}

export const ars = (n: number) => "$" + n.toLocaleString("es-AR")
