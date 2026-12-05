import { apiClient } from './client.js'
import { API_CONFIG, joinUrl } from './config.js'
import { normalizeMedia } from '../../domain/media.js'
import { MEDIA_TYPES } from '../../domain/mediaTypes.js'

const normalizeCachedVideo = (item) => normalizeMedia({
  ...item,
  id: item.video_id,
  filetitle: item.title,
  thumbnail: item.thumbnail_high || item.thumbnail_medium || item.thumbnail_default || null,
}, MEDIA_TYPES.YOUTUBE)

export const youtubeApi = {
  async searchCacheVideos({ query = '', tags = [], tagOperator = 'or', page = 1, perPage = 45 }) {
    const params = new URLSearchParams()
    if (query) params.set('q', query)
    tags.forEach((tag) => params.append('tag', tag))
    params.set('tag_operator', tagOperator)
    params.set('page', String(page))
    params.set('per_page', String(perPage))

    const response = await apiClient.get(
      joinUrl(API_CONFIG.youtubeBase, 'api/youtube/cache/search'),
      { params },
    )
    const data = response.data?.data || {}
    return {
      ...data,
      items: (data.items || []).map(normalizeCachedVideo),
    }
  },

  async getCacheTags() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.youtubeBase, 'api/youtube/cache/tags'),
    )
    return response.data?.data || []
  },

  async getVideoInfo(id) {
    const response = await apiClient.get(
      joinUrl(
        API_CONFIG.youtubeBase,
        `api/youtube/${encodeURIComponent(id)}/info`,
      ),
    )
    return normalizeMedia(response.data?.data, MEDIA_TYPES.YOUTUBE)
  },

  async getDownloadDirectories() {
    const response = await apiClient.get(
      joinUrl(API_CONFIG.videoBase, 'api/youtube/download'),
    )
    return response.data?.data || []
  },

  async download({
    videoId,
    saveDir,
    quality,
    startTime,
    endTime,
    downloadType,
  }) {
    const response = await apiClient.post(
      joinUrl(API_CONFIG.videoBase, 'api/youtube/download'),
      {
        video_id: videoId,
        save_dir: saveDir,
        save_quality: quality,
        start_time: startTime || null,
        end_time: endTime || null,
        download_type: downloadType,
      },
    )
    return response.data
  },
}
