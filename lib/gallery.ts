// El visor solo contiene fotos. El video no ocupa un índice en esa lista.
export function gallerySlide(
  index: number,
  photos: number,
  hasVideo: boolean,
  videoLast = false,
) {
  const count = photos + Number(hasVideo)
  const videoIndex = videoLast ? photos : 0
  const isVideo = hasVideo && index === videoIndex
  const photoIndex = isVideo ? 0 : index - Number(hasVideo && !videoLast)
  return { count, isVideo, photoIndex }
}
