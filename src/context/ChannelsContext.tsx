import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { DEFAULT_CATEGORIES, DEFAULT_CHANNELS, DEFAULT_COUNTRIES } from '../data/defaultCatalog'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import {
  fetchCategories,
  fetchChannels,
  fetchCountries,
} from '../services/channelService'
import { useFavorites } from '../hooks/useFavorites'
import type { CategoryItem, Channel, CountryItem } from '../types'
import { useAuth } from './AuthContext'

interface ChannelsContextValue {
  channels: Channel[]
  activeChannels: Channel[]
  categories: CategoryItem[]
  countries: CountryItem[]
  loading: boolean
  error: string | null
  usingFallbackCatalog: boolean
  favoriteIds: string[]
  isFavorite: (id: string) => boolean
  toggleFavorite: (id: string) => void
  refreshAll: () => Promise<void>
}

const ChannelsContext = createContext<ChannelsContextValue | null>(null)

export function ChannelsProvider({ children }: { children: ReactNode }) {
  const { isAdmin } = useAuth()
  const { favoriteIds, isFavorite, toggleFavorite } = useFavorites()

  const [channels, setChannels] = useState<Channel[]>(isSupabaseConfigured ? [] : DEFAULT_CHANNELS)
  const [categories, setCategories] = useState<CategoryItem[]>(
    isSupabaseConfigured ? [] : DEFAULT_CATEGORIES
  )
  const [countries, setCountries] = useState<CountryItem[]>(
    isSupabaseConfigured ? [] : DEFAULT_COUNTRIES
  )
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)
  const [error, setError] = useState<string | null>(null)
  const [usingFallbackCatalog, setUsingFallbackCatalog] = useState<boolean>(!isSupabaseConfigured)

  const refreshAll = useCallback(async () => {
    if (!isSupabaseConfigured || !supabase) {
      setChannels(DEFAULT_CHANNELS)
      setCategories(DEFAULT_CATEGORIES)
      setCountries(DEFAULT_COUNTRIES)
      setUsingFallbackCatalog(true)
      setError(null)
      setLoading(false)
      return
    }

    setLoading(true)
    setError(null)

    try {
      const [nextChannels, nextCategories, nextCountries] = await Promise.all([
        fetchChannels({ includeInactive: isAdmin }),
        fetchCategories(),
        fetchCountries(),
      ])

      setChannels(nextChannels)
      setCategories(nextCategories.length > 0 ? nextCategories : DEFAULT_CATEGORIES)
      setCountries(nextCountries.length > 0 ? nextCountries : DEFAULT_COUNTRIES)
      setUsingFallbackCatalog(false)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to load channels from Supabase.'
      setError(message)
      setUsingFallbackCatalog(true)
      setChannels(DEFAULT_CHANNELS)
      setCategories(DEFAULT_CATEGORIES)
      setCountries(DEFAULT_COUNTRIES)
    } finally {
      setLoading(false)
    }
  }, [isAdmin])

  useEffect(() => {
    void refreshAll()
  }, [refreshAll])

  // Subscribe to realtime changes so updates in /admin immediately reflect on the customer website
  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) return

    const channelSub = supabase
      .channel('nexa-tv-live-sync')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'channels' }, () => {
        void refreshAll()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'categories' }, () => {
        void refreshAll()
      })
      .on('postgres_changes', { event: '*', schema: 'public', table: 'countries' }, () => {
        void refreshAll()
      })
      .subscribe()

    return () => {
      void supabase?.removeChannel(channelSub)
    }
  }, [refreshAll])

  const activeChannels = useMemo(
    () => channels.filter((ch) => ch.is_active),
    [channels]
  )

  return (
    <ChannelsContext.Provider
      value={{
        channels,
        activeChannels,
        categories,
        countries,
        loading,
        error,
        usingFallbackCatalog,
        favoriteIds,
        isFavorite,
        toggleFavorite,
        refreshAll,
      }}
    >
      {children}
    </ChannelsContext.Provider>
  )
}

export function useChannels() {
  const ctx = useContext(ChannelsContext)
  if (!ctx) {
    throw new Error('useChannels must be used within ChannelsProvider')
  }
  return ctx
}
