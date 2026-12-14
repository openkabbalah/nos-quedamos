import { expect, it } from "vitest"
import { coordinates, validVideo, mp4Header, maxVideoBytes } from "./property-media"

it("lee coordenadas y prioriza el pin sobre el centro de la cámara", () => {
  expect(coordinates("0, 0")).toEqual({ lat: 0, lng: 0 })
  for (const input of [
    "-31.1, -64.2",
    "https://maps.google.com/?q=-31.1%2C-64.2",
    "https://www.google.com/maps/@-31.1,-64.2,12z",
    "https://www.google.com/maps/place/x/@1,2,10z/data=!3d-31.1!4d-64.2",
  ]) {
    expect(coordinates(input)).toEqual({ lat: -31.1, lng: -64.2 })
  }
  for (const input of [
    "91,0",
    "0,-181",
    "1,",
    "https://example.org/?q=0,0",
    "https://maps.app.goo.gl/test",
  ])
    expect(coordinates(input)).toBeNull()
})
it("exige el tipo, la firma y el límite de MP4", () => {
  expect(validVideo("video/mp4", maxVideoBytes)).toBe(true)
  expect(validVideo("video/mp4", maxVideoBytes + 1)).toBe(false)
  expect(validVideo("video/webm", 100)).toBe(false)
  expect(mp4Header(Buffer.from("0000ftypisom"))).toBe(true)
  expect(mp4Header(Buffer.from("0000ftypheic"))).toBe(false)
})
