import { useCallback, useEffect, useState } from 'react'

const STORAGE_KEY = 'nexa_tv_favorites_v1'

function readStoredFavorites(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is string => typeof id === 'string')
  } catch {
    return []
  }
}

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readStoredFavorites())

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(favoriteIds))
    } catch {
      // Storage may be full or disabled in private mode; ignore silently.
    }
  }, [favoriteIds])

  const isFavorite = useCallback(
    (channelId: string) => favoriteIds.includes(channelId),
    [favoriteIds]
  )

  const toggleFavorite = useCallback((channelId: string) => {
    setFavoriteIds((prev) =>
      prev.includes(channelId) ? prev.filter((id) => id !== channelId) : [...prev, channelId]
    )
  }, [])

  const clearFavorites = useCallback(() => setFavoriteIds([]), [])

  return {
    favoriteIds,
    isFavorite,
    toggleFavorite,
    clearFavorites,
  }
}
