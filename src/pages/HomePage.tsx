import { useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  Database,
  Globe2,
  Heart,
  Radio,
  RefreshCw,
  Share2,
  Sparkles,
  Tv,
} from 'lucide-react'
import type { Channel, NavSection } from '../types'
import { useChannels } from '../context/ChannelsContext'
import { useToast } from '../context/ToastContext'
import { isPlaceholderStreamUrl, isSriLankanChannel } from '../lib/streamUtils'
import { Navbar } from '../components/layout/Navbar'
import { LivePlayer } from '../components/player/LivePlayer'
import { ChannelList } from '../components/channels/ChannelList'
import { FilterBar } from '../components/channels/FilterBar'
import { ChannelAvatar } from '../components/common/ChannelAvatar'
import { LiveIndicator } from '../components/common/LiveIndicator'
import { NexaLogo } from '../components/common/NexaLogo'

const CURRENT_YEAR = new Date().getFullYear()

interface HomePageProps {
  section: NavSection
}

export function HomePage({ section }: HomePageProps) {
  const {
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
  } = useChannels()
  const { notify } = useToast()

  const [searchQuery, setSearchQuery] = useState('')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedCountry, setSelectedCountry] = useState('All')
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null)

  // Synchronize section route with default category/country context
  useEffect(() => {
    setSelectedCategory('All')
    setSelectedCountry('All')
  }, [section])

  // Apply section + search + category + country filters
  const filteredChannels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()

    return activeChannels.filter((channel) => {
      if (section === 'sri-lanka' && !isSriLankanChannel(channel.country, channel.category)) {
        return false
      }
      if (section === 'international' && isSriLankanChannel(channel.country, channel.category)) {
        return false
      }
      if (section === 'favorites' && !favoriteIds.includes(channel.id)) {
        return false
      }
      if (selectedCategory !== 'All' && channel.category !== selectedCategory) {
        return false
      }
      if (selectedCountry !== 'All' && channel.country !== selectedCountry) {
        return false
      }
      if (query) {
        const haystack = `${channel.name} ${channel.country} ${channel.category} ${channel.description ?? ''}`.toLowerCase()
        return haystack.includes(query)
      }
      return true
    })
  }, [activeChannels, section, favoriteIds, selectedCategory, selectedCountry, searchQuery])

  // Ensure a valid channel is selected whenever the filtered lineup changes
  useEffect(() => {
    if (filteredChannels.length === 0) {
      return
    }
    const stillVisible = filteredChannels.some((ch) => ch.id === selectedChannelId)
    if (!stillVisible) {
      setSelectedChannelId(filteredChannels[0].id)
    }
  }, [filteredChannels, selectedChannelId])

  const selectedChannel: Channel | null = useMemo(() => {
    if (!selectedChannelId) return filteredChannels[0] ?? activeChannels[0] ?? null
    return (
      filteredChannels.find((ch) => ch.id === selectedChannelId) ??
      activeChannels.find((ch) => ch.id === selectedChannelId) ??
      filteredChannels[0] ??
      null
    )
  }, [filteredChannels, activeChannels, selectedChannelId])

  const sectionHeading =
    section === 'sri-lanka'
      ? 'Sri Lankan Channels'
      : section === 'international'
        ? 'International Broadcasts'
        : section === 'favorites'
          ? 'Your Favorites'
          : 'Live TV Lineup'

  const sectionSubtitle =
    section === 'sri-lanka'
      ? 'National television networks broadcasting from Sri Lanka.'
      : section === 'international'
        ? 'Global newsrooms and round-the-clock international television.'
        : section === 'favorites'
          ? 'Quick access to the channels you pinned for instant viewing.'
          : 'Stream Sri Lankan and global television in one refined interface.'

  const emptyMessage =
    section === 'favorites' && favoriteIds.length === 0
      ? 'Tap the heart icon on any channel to save it to your favorites.'
      : 'Try adjusting your search query, category, or country filter.'

  const handleToggleFavorite = (channelId: string) => {
    const channel = activeChannels.find((c) => c.id === channelId)
    const adding = !isFavorite(channelId)
    toggleFavorite(channelId)
    if (channel) {
      notify(
        adding ? `Added ${channel.name} to favorites.` : `Removed ${channel.name} from favorites.`,
        adding ? 'success' : 'info'
      )
    }
  }

  const handleShareChannel = async () => {
    if (!selectedChannel) return
    const shareText = `Watch ${selectedChannel.name} on NEXA TV`
    try {
      if (navigator.share) {
        await navigator.share({
          title: `${selectedChannel.name} — NEXA TV`,
          text: shareText,
          url: window.location.href,
        })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(window.location.href)
        notify('Channel link copied to clipboard.', 'success')
      }
    } catch {
      // User dismissed native share dialog
    }
  }

  const handleResetFilters = () => {
    setSearchQuery('')
    setSelectedCategory('All')
    setSelectedCountry('All')
  }

  const hasActiveFilters = Boolean(
    searchQuery.trim() || selectedCategory !== 'All' || selectedCountry !== 'All'
  )

  const selectedIsLiveReady = selectedChannel
    ? !isPlaceholderStreamUrl(selectedChannel.stream_url)
    : false

  return (
    <div className="nexa-canvas-bg flex min-h-screen flex-col">
      <Navbar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        favoritesCount={favoriteIds.length}
      />

      <main className="mx-auto w-full max-w-[1600px] flex-1 px-4 pt-5 pb-12 sm:px-6 lg:px-8 lg:pt-6">
        {/* Compact page header */}
        <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-white sm:text-[26px]">
              {sectionHeading}
            </h1>
            <p className="mt-1 text-sm text-slate-400">{sectionSubtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {usingFallbackCatalog && (
              <span
                className="inline-flex items-center gap-1.5 rounded-full bg-white/[0.04] px-3 py-1 text-[11px] font-medium text-slate-300 ring-1 ring-white/10"
                title="Connect Supabase in .env to enable live database syncing and admin management."
              >
                <Database className="h-3 w-3 text-[#58b8ff]" />
                <span>Starter Catalog Mode</span>
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1d8eff]/12 px-3 py-1 text-[11px] font-semibold text-[#63bcff] ring-1 ring-[#3ea3ff]/25 tabular-nums">
              <Radio className="h-3 w-3" />
              <span>{activeChannels.length} Active Channels</span>
            </span>
          </div>
        </div>

        {/* Database connection error banner (never falls back silently to placeholder channels) */}
        {error && (
          <div
            role="alert"
            id="db-connection-error-banner"
            className="glass-panel mb-5 flex flex-col gap-3 rounded-2xl border border-rose-500/35 bg-rose-950/35 px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between sm:px-5"
          >
            <div className="flex items-start gap-3">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
              <div>
                <p className="font-semibold text-white">Database Connection Error</p>
                <p className="mt-0.5 text-xs text-rose-200/90">
                  Failed to load live channels from Supabase: {error}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => void refreshAll()}
              disabled={loading}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-rose-500/20 px-4 py-1.5 text-xs font-semibold text-rose-100 ring-1 ring-rose-400/40 hover:bg-rose-500/30 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
              <span>Retry</span>
            </button>
          </div>
        )}

        {/* Main Theater Layout: Player Left + Scrollable Channel List Right */}
        <section className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_350px] lg:items-start xl:grid-cols-[minmax(0,1fr)_370px]">
          {/* Left Column: Video Player + Now Playing Info */}
          <div className="flex min-w-0 flex-col gap-4">
            <LivePlayer channel={selectedChannel} />

            {/* Currently Playing Info Card */}
            {selectedChannel && (
              <div className="glass-panel animate-fade-up rounded-2xl p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <ChannelAvatar
                      name={selectedChannel.name}
                      logoUrl={selectedChannel.logo_url}
                      accentColor={selectedChannel.accent_color}
                      size="lg"
                      active
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate font-display text-lg font-bold text-white sm:text-xl">
                          {selectedChannel.name}
                        </h2>
                        <LiveIndicator
                          variant={selectedIsLiveReady ? 'live' : 'standby'}
                          label={selectedIsLiveReady ? 'LIVE' : 'STANDBY'}
                          size="sm"
                        />
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Globe2 className="h-3.5 w-3.5 text-[#58b8ff]" />
                          {selectedChannel.country}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          •
                        </span>
                        <span className="inline-flex items-center gap-1.5 text-slate-300">
                          <Tv className="h-3.5 w-3.5 text-[#58b8ff]" />
                          {selectedChannel.category}
                        </span>
                        <span className="text-slate-600" aria-hidden="true">
                          •
                        </span>
                        <span>HLS Adaptive Stream</span>
                      </div>
                    </div>
                  </div>

                  {/* Quick Actions */}
                  <div className="flex shrink-0 items-center gap-2">
                    <button
                      type="button"
                      id="now-playing-favorite-btn"
                      onClick={() => handleToggleFavorite(selectedChannel.id)}
                      className={`inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold ring-1 sm:text-sm ${
                        isFavorite(selectedChannel.id)
                          ? 'bg-[#1d8eff] text-white ring-[#3ea3ff]/60 shadow-[0_6px_22px_rgba(29,142,255,0.38)]'
                          : 'bg-white/[0.05] text-slate-200 ring-white/12 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <Heart
                        className={`h-4 w-4 ${isFavorite(selectedChannel.id) ? 'fill-current' : ''}`}
                      />
                      <span>{isFavorite(selectedChannel.id) ? 'Favorited' : 'Favorite'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleShareChannel()}
                      aria-label="Share channel"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/[0.05] text-slate-200 ring-1 ring-white/12 hover:bg-white/10 hover:text-white"
                    >
                      <Share2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {selectedChannel.description && (
                  <p className="mt-3.5 border-t border-white/[0.07] pt-3.5 text-sm leading-relaxed text-slate-300">
                    {selectedChannel.description}
                  </p>
                )}
              </div>
            )}

            {/* Filters Bar */}
            <div className="glass-panel rounded-2xl px-4 py-3.5">
              <FilterBar
                categories={categories}
                countries={countries}
                selectedCategory={selectedCategory}
                selectedCountry={selectedCountry}
                onCategoryChange={setSelectedCategory}
                onCountryChange={setSelectedCountry}
                onReset={handleResetFilters}
                hasActiveFilters={hasActiveFilters}
              />
            </div>
          </div>

          {/* Right Column: Scrollable Channel List */}
          <div className="lg:sticky lg:top-20">
            <ChannelList
              title={section === 'favorites' ? 'Saved Channels' : 'Channel Guide'}
              channels={filteredChannels}
              selectedChannelId={selectedChannel?.id ?? null}
              isFavorite={isFavorite}
              onSelectChannel={(ch) => setSelectedChannelId(ch.id)}
              onToggleFavorite={handleToggleFavorite}
              loading={loading}
              emptyMessage={emptyMessage}
              onResetFilters={hasActiveFilters ? handleResetFilters : undefined}
            />
          </div>
        </section>

        {/* Browse Directory Grid below fold */}
        {section === 'home' && !hasActiveFilters && activeChannels.length > 0 && (
          <section className="mt-10 space-y-8" aria-label="Browse all channels by region">
            {[
              {
                title: 'Sri Lankan Networks',
                subtitle: 'Live news, entertainment, and national broadcasts',
                items: activeChannels.filter((c) => isSriLankanChannel(c.country, c.category)),
              },
              {
                title: 'International Newsrooms',
                subtitle: '24/7 global reporting and world affairs',
                items: activeChannels.filter((c) => !isSriLankanChannel(c.country, c.category)),
              },
            ].map(
              (group) =>
                group.items.length > 0 && (
                  <div key={group.title}>
                    <div className="mb-3.5 flex items-center justify-between">
                      <div>
                        <h2 className="font-display text-lg font-bold text-white">{group.title}</h2>
                        <p className="text-xs text-slate-400">{group.subtitle}</p>
                      </div>
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-[#63bcff]">
                        <Sparkles className="h-3.5 w-3.5" />
                        {group.items.length} channels
                      </span>
                    </div>

                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
                      {group.items.map((channel) => {
                        const active = selectedChannel?.id === channel.id
                        return (
                          <button
                            key={channel.id}
                            type="button"
                            onClick={() => {
                              setSelectedChannelId(channel.id)
                              window.scrollTo({ top: 0, behavior: 'smooth' })
                            }}
                            className={`glass-panel group flex flex-col items-center rounded-2xl p-4 text-center transition-all hover:-translate-y-0.5 ${
                              active
                                ? 'ring-1 ring-[#3ea3ff]/65 shadow-[0_12px_32px_rgba(29,142,255,0.22)]'
                                : 'hover:border-[#3ea3ff]/35'
                            }`}
                          >
                            <ChannelAvatar
                              name={channel.name}
                              logoUrl={channel.logo_url}
                              accentColor={channel.accent_color}
                              size="lg"
                              active={active}
                            />
                            <p className="mt-3 w-full truncate font-display text-sm font-semibold text-white">
                              {channel.name}
                            </p>
                            <p className="mt-0.5 text-[11px] text-slate-400">{channel.country}</p>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
            )}
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="border-t border-white/[0.07] bg-[#03060c]/85">
        <div className="mx-auto flex max-w-[1600px] flex-col items-center justify-between gap-4 px-4 py-6 text-xs text-slate-400 sm:flex-row sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <NexaLogo compact />
            <div>
              <p className="font-display text-sm font-bold tracking-wider text-white">NEXA TV</p>
              <p className="text-[11px] text-slate-500">
                Authorized live broadcast streaming platform
              </p>
            </div>
          </div>
          <p className="text-center text-[11px] text-slate-500 sm:text-right">
            All channel streams require authorized broadcast rights. © {CURRENT_YEAR} NEXA TV.
          </p>
        </div>
      </footer>
    </div>
  )
}
