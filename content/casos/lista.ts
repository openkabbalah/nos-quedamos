// Los alojamientos que tienen página de caso. Sumar uno acá lo agrega al menú,
// al carrusel de logos, al índice, al pie y al mapa del sitio.
export type Caso = {
  clave: string
  // Dirección de su motor de reservas: nosquedamos.com.ar/<reservas>
  reservas: string
  nombre: string
  lugar: string
  bajada: string
  portada: string
  // Para dejar fuera algo del primer plano. La placa toma un cuadrado más chico,
  // pegado a la derecha (lado y arriba son fracciones de la foto), y la web
  // corre la foto a "foco" (object-position).
  recorte?: { lado: number; arriba: number; foco: string }
  // Solo para los que recién se suman: datos tomados de su página de reservas.
  unidades?: string[]
  datos?: [string, string][]
  cobro?: string
  fotos?: string[]
}

export const casos: Caso[] = [
  {
    clave: "alma-calma",
    reservas: "alma-calma",
    nombre: "Alma Calma",
    lugar: "Agua de Oro, Córdoba",
    bajada: "Bungalows en las Sierras Chicas, con pileta, restaurante y desayuno.",
    portada: "/alma-calma/p98.jpg",
  },
  {
    clave: "cabanas-mi-sueno",
    reservas: "mi-sueno",
    nombre: "Cabañas Mi Sueño",
    lugar: "Villa Carlos Paz, Córdoba",
    bajada: "Una cabaña para hasta cuatro personas en un barrio tranquilo.",
    portada: "/mi-sueno/p09.jpg",
    unidades: ["Cabaña para hasta 4 personas"],
    datos: [
      ["Entrada", "13:00"],
      ["Salida", "10:00"],
      ["Seña", "50%"],
      ["Mascotas", "1, de tamaño pequeño"],
    ],
    cobro:
      "El huésped transfiere la seña y carga el comprobante. El alojamiento la revisa y confirma la reserva.",
    fotos: [
      "/mi-sueno/p01.jpg",
      "/mi-sueno/p04.jpg",
      "/mi-sueno/p05.jpg",
      "/mi-sueno/p03.jpg",
      "/mi-sueno/p06.jpg",
      "/mi-sueno/p02.jpg",
    ],
  },
  {
    clave: "complejo-munay",
    reservas: "complejo-munay",
    nombre: "Complejo Munay",
    lugar: "Mina Clavero, Córdoba",
    bajada: "Departamentos equipados en Traslasierra, con pileta y vista a las sierras.",
    portada:
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/b9338d5c-8b62-4b39-ba18-113edd1a12e3.jpg",
    unidades: [
      "Departamento para parejas",
      "Departamento para 4 personas",
      "Departamento para 4 en dos plantas",
      "Departamento familiar para 5",
    ],
    datos: [
      ["Entrada", "15:00"],
      ["Salida", "10:00"],
      ["Seña", "20%"],
      ["Mascotas", "Sin cargo"],
    ],
    cobro:
      "El huésped transfiere la seña y carga el comprobante. El alojamiento la revisa y confirma la reserva.",
    fotos: [
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/57ecfcdd-18d0-442f-8661-fa0a7a81b590.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/467a31f7-3cc7-4d76-a256-423db10daccd.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/e9f6092a-8445-484d-a726-07692b102932.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/86698ccc-019c-4bd4-976b-bed190c5aef2.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/d0b62d17-f4b0-4f6a-b540-23c9eff8a25b.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/92716a70-5aa7-4344-b127-2c3ad7988236/fa0c4883-4c56-4e47-90eb-80399e87a17a.jpg",
    ],
  },
  {
    clave: "aloja-hostal",
    reservas: "aloja-hostal",
    nombre: "Aloja Hostal",
    lugar: "Chuquis, La Rioja",
    bajada: "Habitaciones con baño propio y desayuno en Castro Barros.",
    portada:
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/1161883543222654.jpg",
    recorte: { lado: 0.72, arriba: 0.155, foco: "50% 12%" },
    unidades: [
      "Habitación doble",
      "Dos habitaciones triples",
      "Habitación cuádruple",
      "Habitación quíntuple",
    ],
    datos: [
      ["Entrada", "10:00"],
      ["Salida", "09:00"],
      ["Seña", "50%"],
      ["Desayuno", "Incluido"],
    ],
    cobro:
      "El huésped transfiere la seña y carga el comprobante. El alojamiento la revisa y confirma la reserva.",
    fotos: [
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/1059128453253694.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/1662687468182858.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/1202431318883366.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/1756575829428950.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/4786594291626316.jpg",
      "https://fzuyiuxzjpfhpbluzndu.supabase.co/storage/v1/object/public/property-photos/2c3a3c23-38f3-4a24-8cc5-b7c728fa0f18/1699574018314561.jpg",
    ],
  },
]

export const rutaCaso = (clave: string) => "/casos-de-exito/" + clave
export const casoDeReservas = (slug: string) => casos.find((c) => c.reservas === slug)
