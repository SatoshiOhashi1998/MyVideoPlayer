import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { youtubeApi } from '../../services/api/youtubeApi.js'
import './Header.css'

const SEARCH_TYPES = [
  ['default', 'デフォルト'],
  ['video', '動画のみ'],
  ['audio', '音声のみ'],
  ['youtube', 'YouTubeキャッシュ'],
]

export default function Header() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const settingsRef = useRef(null)
  const firstSearchTypeRef = useRef(null)
  const [input, setInput] = useState(searchParams.get('q') || '')
  const [searchType, setSearchType] = useState(searchParams.get('search_type') || 'default')
  const [showSettings, setShowSettings] = useState(false)
  const [availableTags, setAvailableTags] = useState([])
  const [selectedTags, setSelectedTags] = useState(searchParams.getAll('tag'))
  const [tagOperator, setTagOperator] = useState(searchParams.get('tag_operator') || 'or')

  useEffect(() => {
    setInput(searchParams.get('q') || '')
    setSearchType(searchParams.get('search_type') || 'default')
    setSelectedTags(searchParams.getAll('tag'))
    setTagOperator(searchParams.get('tag_operator') || 'or')
  }, [searchParams])

  useEffect(() => {
    if (showSettings) firstSearchTypeRef.current?.focus()
  }, [showSettings])

  useEffect(() => {
    if (searchType !== 'youtube') return
    let cancelled = false
    youtubeApi.getCacheTags()
      .then((tags) => {
        if (!cancelled) setAvailableTags(tags)
      })
      .catch((error) => console.error('YouTubeタグの取得に失敗しました:', error))
    return () => {
      cancelled = true
    }
  }, [searchType])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target)) {
        setShowSettings(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const handleSearch = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()

    if (input.trim()) params.set('q', input.trim())
    if (searchType && searchType !== 'default') params.set('search_type', searchType)

    if (searchType === 'youtube') {
      selectedTags.forEach((tag) => params.append('tag', tag))
      if (selectedTags.length > 1) params.set('tag_operator', tagOperator)
    }

    const currentDirpath = searchParams.get('dirpath')
    if (currentDirpath && searchType !== 'youtube') params.set('dirpath', currentDirpath)

    const queryString = params.toString()
    navigate(queryString ? `/?${queryString}` : '/')
    setShowSettings(false)
  }

  return (
    <header className="app-header">
      <button className="app-logo" onClick={() => navigate('/')}>
        MyTube
      </button>

      <form className="search-form" onSubmit={handleSearch}>
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder={searchType === 'youtube' ? 'キーワード（空白=AND、OR=OR）' : '検索'}
          className="search-input"
        />

        <button
          type="button"
          onClick={() => setShowSettings((value) => !value)}
          title="詳細設定"
          className={`search-settings-button ${showSettings ? 'active' : ''}`}
        >
          ⚙️
        </button>

        <button type="submit" className="search-submit-button">🔍</button>

        {showSettings && (
          <div ref={settingsRef} className="search-settings">
            <div className="search-settings-title">検索対象</div>
            {SEARCH_TYPES.map(([value, label], index) => (
              <label key={value} className="search-type-option">
                <input
                  ref={index === 0 ? firstSearchTypeRef : null}
                  type="radio"
                  name="searchType"
                  value={value}
                  checked={searchType === value}
                  onChange={(event) => setSearchType(event.target.value)}
                />
                {label}
              </label>
            ))}

            {searchType === 'youtube' && (
              <div className="youtube-search-options">
                <label className="youtube-filter-label" htmlFor="youtube-tag-filter">
                  チャンネルタグ（複数選択可）
                </label>
                <div id="youtube-tag-filter" className="youtube-tag-list">
                  {availableTags.length === 0 && (
                    <span className="youtube-no-tags">登録済みタグがありません</span>
                  )}
                  {availableTags.map((tag) => (
                    <label key={tag} className="youtube-tag-option">
                      <input
                        type="checkbox"
                        checked={selectedTags.includes(tag)}
                        onChange={(event) => {
                          setSelectedTags((current) => event.target.checked
                            ? [...current, tag]
                            : current.filter((value) => value !== tag))
                        }}
                      />
                      {tag}
                    </label>
                  ))}
                </div>
                <label className="youtube-filter-label" htmlFor="youtube-tag-operator">
                  タグの検索方法
                </label>
                <select
                  id="youtube-tag-operator"
                  className="youtube-operator-select"
                  value={tagOperator}
                  onChange={(event) => setTagOperator(event.target.value)}
                >
                  <option value="or">OR（いずれかのタグ）</option>
                  <option value="and">AND（すべてのタグ）</option>
                </select>
                <p className="youtube-search-help">
                  キーワードは空白区切りでAND検索。ORを挟むと検索グループをORで結合します。
                </p>
              </div>
            )}
          </div>
        )}
      </form>

      <div className="header-spacer" />
    </header>
  )
}
