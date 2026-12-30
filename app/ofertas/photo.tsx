import Image from "next/image"

// Cualquier foto entra entera en un marco fijo; el fondo desenfocado rellena lo que sobra.
export function Photo({ src, alt }: { src: string; alt: string }) {
  return (
    <>
      <Image
        unoptimized
        fill
        src={src}
        alt=""
        aria-hidden
        className="scale-110 object-cover blur-xl"
      />
      <Image unoptimized fill src={src} alt={alt} className="object-contain" />
    </>
  )
}
