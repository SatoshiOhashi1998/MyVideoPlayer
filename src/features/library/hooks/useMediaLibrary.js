import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { mediaApi } from '../../../services/api/mediaApi.js'
import { youtubeApi } from '../../../services/api/youtubeApi.js'
import { MEDIA_TYPES } from '../../../domain/mediaTypes.js'

const LIMIT = 45

const normalizeDirpath = (value = '') =>
  String(value)
    .replace(/\\/g, '/')
    .replace(/^\/+|\/+$/g, '')

const getDirectoryPrefixes = (dirpath) => {
  const normalized = normalizeDirpath(dirpath)
  if (!normalized) return []

  const segments = normalized.split('/').filter(Boolean)
  return segments.map((_, index) => segments.slice(0, index + 1).join('/'))
}

export function useMediaLibrary() {
  const [searchParams, setSearchParams] = useSearchParams()
  const query = searchParams.get('q') || ''
  const searchType = searchParams.get('search_type') || 'default'
  const selectedDirpath = normalizeDirpath(searchParams.get('dirpath') || '')
  const page = Math.max(Number.parseInt(searchParams.get('page') || '1', 10) || 1, 1)
  const selectedTags = searchParams.getAll('tag').filter(Boolean)
  const tagOperator = searchParams.get('tag_operator') === 'and' ? 'and' : 'or'
  const [items, setItems] = useState([])
  const [totalPages, setTotalPages] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    const fetchMedia = async () => {
      setLoading(true)
      setError(null)

      try {
        if (searchType === MEDIA_TYPES.YOUTUBE) {
          if (!query.trim() && selectedTags.length === 0) {
            if (!cancelled) {
              setItems([])
              setTotalPages(1)
            }
            return
          }

          const result = await youtubeApi.searchCacheVideos({
            query,
            tags: selectedTags,
            tagOperator,
            page,
            perPage: LIMIT,
          })
          if (!cancelled) {
            setItems(result.items || [])
            setTotalPages(Math.max(result.pagination?.total_pages || 1, 1))
          }
          return
        }

        // ローカルメディアの取得経路はmainの実装を維持する。
        const [videos, audios] = await Promise.all([
          mediaApi.getVideos(),
          mediaApi.getAudios(),
        ])

        if (!cancelled) {
          setItems([...videos, ...audios])
          setTotalPages(1)
        }
      } catch (fetchError) {
        console.error('データ取得エラー:', fetchError)
        if (!cancelled) {
          setError('メディアデータの取得に失敗しました。')
          setItems([])
          setTotalPages(1)
        }
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    fetchMedia()
    return () => {
      cancelled = true
    }
  }, [query, searchType, searchType === MEDIA_TYPES.YOUTUBE ? page : 1, searchType === MEDIA_TYPES.YOUTUBE ? selectedTags.join('\u0000') : '', searchType === MEDIA_TYPES.YOUTUBE ? tagOperator : 'or'])

  const directories = useMemo(() => {
    if (searchType === MEDIA_TYPES.YOUTUBE) return []

    const availableItems = items.filter((item) => {
      if (searchType === MEDIA_TYPES.VIDEO) return item.type === MEDIA_TYPES.VIDEO
      if (searchType === MEDIA_TYPES.AUDIO) return item.type === MEDIA_TYPES.AUDIO
      return item.type === MEDIA_TYPES.VIDEO || item.type === MEDIA_TYPES.AUDIO
    })

    const directorySet = new Set()
    availableItems.forEach((item) => {
      getDirectoryPrefixes(item.dirpath).forEach((path) => directorySet.add(path))
    })

    return [...directorySet]
      .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }))
      .map((path) => ({
        value: path,
        depth: path.split('/').length - 1,
        label: path.split('/').at(-1),
      }))
  }, [items, searchType])

  const filteredItems = useMemo(() => {
    if (searchType === MEDIA_TYPES.YOUTUBE) return items

    const normalizedQuery = query.toLocaleLowerCase()
    const normalizedSelectedDirpath = selectedDirpath.toLocaleLowerCase()

    return items.filter((item) => {
      const matchesQuery = (item.filetitle || '').toLocaleLowerCase().includes(normalizedQuery)
      if (!matchesQuery) return false

      if (searchType === MEDIA_TYPES.VIDEO && item.type !== MEDIA_TYPES.VIDEO) return false
      if (searchType === MEDIA_TYPES.AUDIO && item.type !== MEDIA_TYPES.AUDIO) return false

      if (normalizedSelectedDirpath) {
        const itemDirpath = normalizeDirpath(item.dirpath).toLocaleLowerCase()
        const matchesDirectory =
          itemDirpath === normalizedSelectedDirpath ||
          itemDirpath.startsWith(`${normalizedSelectedDirpath}/`)
        if (!matchesDirectory) return false
      }

      return true
    })
  }, [items, query, searchType, selectedDirpath])

  const localTotalPages = Math.ceil(filteredItems.length / LIMIT) || 1
  const currentPage = searchType === MEDIA_TYPES.YOUTUBE
    ? Math.min(page, totalPages)
    : Math.min(page, localTotalPages)
  const startIndex = (currentPage - 1) * LIMIT
  const currentItems = searchType === MEDIA_TYPES.YOUTUBE
    ? filteredItems
    : filteredItems.slice(startIndex, startIndex + LIMIT)

  const handlePageChange = (nextPage) => {
    const params = new URLSearchParams(searchParams)
    if (nextPage === 1) params.delete('page')
    else params.set('page', String(nextPage))
    setSearchParams(params)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const handleDirectoryChange = (nextDirpath) => {
    const params = new URLSearchParams(searchParams)
    if (nextDirpath) params.set('dirpath', nextDirpath)
    else params.delete('dirpath')
    params.delete('page')
    setSearchParams(params)
  }

  return {
    query,
    searchType,
    selectedDirpath,
    selectedTags,
    tagOperator,
    directories,
    page: currentPage,
    items: currentItems,
    totalPages: searchType === MEDIA_TYPES.YOUTUBE ? totalPages : localTotalPages,
    loading,
    error,
    handlePageChange,
    handleDirectoryChange,
  }
}
