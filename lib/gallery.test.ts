import { expect, test } from "vitest"
import { gallerySlide } from "./gallery"

function slides(photos: number, video: boolean, last?: boolean) {
  const { count } = gallerySlide(0, photos, video, last)
  return Array.from({ length: count }, (_, index) => {
    const slide = gallerySlide(index, photos, video, last)
    return slide.isVideo ? "video" : slide.photoIndex
  })
}

test("el video abre la galería por defecto", () => {
  expect(slides(3, true)).toEqual(["video", 0, 1, 2])
  expect(slides(3, true, false)).toEqual(["video", 0, 1, 2])
})
test("video al final conserva los índices de las fotos y la portada", () => {
  expect(slides(3, true, true)).toEqual([0, 1, 2, "video"])
  expect(gallerySlide(3, 3, true, true).photoIndex).toBe(0)
})
test.each([true, false])(
  "sin fotos o sin video no agrega slides vacíos (videoLast=%s)",
  (last) => {
    expect(slides(2, false, last)).toEqual([0, 1])
    expect(slides(0, true, last)).toEqual(["video"])
    expect(slides(0, false, last)).toEqual([])
  },
)
