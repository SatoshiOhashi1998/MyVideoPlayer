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
  const [tagOperator, setTagOperator] = useState(searchParams.get('tag_operator') === 'and' ? 'and' : 'or')

  useEffect(() => {
    setInput(searchParams.get('q') || '')
    setSearchType(searchParams.get('search_type') || 'default')
    setSelectedTags(searchParams.getAll('tag'))
    setTagOperator(searchParams.get('tag_operator') === 'and' ? 'and' : 'or')
  }, [searchParams])

  useEffect(() => {
    if (searchType !== 'youtube') return
    let cancelled = false
    youtubeApi.getCacheTags()
      .then((tags) => { if (!cancelled) setAvailableTags(tags) })
      .catch((error) => console.error('YouTubeキャッシュタグの取得に失敗しました:', error))
    return () => { cancelled = true }
  }, [searchType])

  useEffect(() => {
    if (showSettings) firstSearchTypeRef.current?.focus()
  }, [showSettings])

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (settingsRef.current && !settingsRef.current.contains(event.target)) {
        setShowSettings(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const toggleTag = (tag) => {
    setSelectedTags((current) => current.includes(tag)
      ? current.filter((value) => value !== tag)
      : [...current, tag])
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const params = new URLSearchParams()
    if (input.trim()) params.set('q', input.trim())
    if (searchType && searchType !== 'default') params.set('search_type', searchType)

    if (searchType === 'youtube') {
      selectedTags.forEach((tag) => params.append('tag', tag))
      if (selectedTags.length > 1 && tagOperator === 'and') params.set('tag_operator', 'and')
    } else {
      const currentDirpath = searchParams.get('dirpath')
      if (currentDirpath) params.set('dirpath', currentDirpath)
    }

    const queryString = params.toString()
    navigate(queryString ? `/?${queryString}` : '/')
    setShowSettings(false)
  }

  return (
    <header className="app-header">
      <button className="app-logo" onClick={() => navigate('/')}>MyTube</button>

      <form className="search-form" onSubmit={handleSearch}>
        <input
          type="text"
          value={input}
          onChange={(event) => setInput(event.target.value)}
          placeholder="検索（例: 猫 犬 OR 鳥）"
          className="search-input"
        />

        <button
          type="button"
          onClick={() => setShowSettings((value) => !value)}
          title="詳細設定"
          className={`search-settings-button ${showSettings ? 'active' : ''}`}
        >⚙️</button>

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
              <div className="youtube-cache-search-options">
                <div className="search-settings-title">チャンネルタグ</div>
                {availableTags.length === 0 && <small>登録済みタグはありません。</small>}
                {availableTags.map((tag) => (
                  <label key={tag} className="search-type-option">
                    <input
                      type="checkbox"
                      checked={selectedTags.includes(tag)}
                      onChange={() => toggleTag(tag)}
                    />
                    {tag}
                  </label>
                ))}
                <label className="search-type-option">
                  タグ条件
                  <select value={tagOperator} onChange={(event) => setTagOperator(event.target.value)}>
                    <option value="or">OR（いずれか）</option>
                    <option value="and">AND（すべて）</option>
                  </select>
                </label>
                <small>キーワードは空白でAND、ORでグループを分けます。例: 猫 犬 OR 鳥</small>
              </div>
            )}
          </div>
        )}
      </form>

      <div className="header-spacer" />
    </header>
  )
}
