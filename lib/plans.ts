export const plans = {
  base: { name: "Base", price: 49000, founder: 39000 },
  pro: { name: "Pro", price: 79000, founder: 59000 },
}

export const ars = (n: number) => "$" + n.toLocaleString("es-AR")
