// La foto se achica en el teléfono antes de subirla.
export async function compress(file: File) {
  const image = await createImageBitmap(file)
  const canvas = document.createElement("canvas")
  const scale = Math.min(1, 1440 / Math.max(image.width, image.height))
  canvas.width = Math.round(image.width * scale)
  canvas.height = Math.round(image.height * scale)
  canvas.getContext("2d")!.drawImage(image, 0, 0, canvas.width, canvas.height)
  image.close()
  for (const quality of [0.82, 0.65, 0.45]) {
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", quality),
    )
    if (blob && blob.size <= 500000) return blob
  }
  throw Error()
}
