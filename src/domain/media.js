import { DEFAULT_MEDIA_TYPE, normalizeMediaType } from './mediaTypes.js'

export const normalizeMedia = (item, fallbackType = DEFAULT_MEDIA_TYPE) => ({
  ...item,
  // PersonalHub's local media API returns thumbnail_url; YouTube search uses thumbnail.
  thumbnail: item?.thumbnail || item?.thumbnail_url || null,
  type: normalizeMediaType(item?.type || fallbackType),
  filetitle: item?.filetitle || item?.title || String(item?.id ?? ''),
})

export const getMediaRoute = (media) => {
  const type = normalizeMediaType(media?.type)
  const id = encodeURIComponent(String(media?.id ?? ''))
  return `/watch?v=${id}&type=${encodeURIComponent(type)}`
}
