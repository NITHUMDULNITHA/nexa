import { Tv2, Loader2 } from 'lucide-react'
import type { Channel } from '../../types'
import { ChannelCard } from './ChannelCard'

interface ChannelListProps {
  title: string
  channels: Channel[]
  selectedChannelId: string | null
  isFavorite: (id: string) => boolean
  onSelectChannel: (channel: Channel) => void
  onToggleFavorite: (channelId: string) => void
  loading?: boolean
  emptyMessage?: string
  onResetFilters?: () => void
}

export function ChannelList({
  title,
  channels,
  selectedChannelId,
  isFavorite,
  onSelectChannel,
  onToggleFavorite,
  loading = false,
  emptyMessage = 'No channels match your current filters.',
  onResetFilters,
}: ChannelListProps) {
  return (
    <aside
      className="glass-panel flex h-full flex-col overflow-hidden rounded-2xl lg:max-h-[calc(100vh-8.5rem)]"
      aria-label="Live TV channel list"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-white/[0.08] px-4 py-3.5">
        <div>
          <h2 className="font-display text-sm font-bold tracking-wide text-white">{title}</h2>
          <p className="mt-0.5 text-[11px] text-slate-400">
            Select a station to tune in instantly
          </p>
        </div>
        <span className="rounded-full bg-[#1d8eff]/15 px-2.5 py-1 text-[11px] font-semibold text-[#63bcff] tabular-nums ring-1 ring-[#3ea3ff]/30">
          {channels.length}
        </span>
      </div>

      {/* Scrollable Items */}
      <div className="nexa-scroll flex-1 space-y-2 overflow-y-auto p-3">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-14 text-slate-400">
            <Loader2 className="h-5 w-5 animate-spin text-[#58b8ff]" />
            <p className="mt-2.5 text-xs">Loading channels...</p>
          </div>
        ) : channels.length === 0 ? (
          <div className="flex flex-col items-center justify-center rounded-xl bg-white/[0.02] px-4 py-12 text-center ring-1 ring-white/[0.06]">
            <Tv2 className="h-7 w-7 text-slate-500" />
            <p className="mt-3 text-sm font-medium text-slate-200">No channels found</p>
            <p className="mt-1 text-xs text-slate-400">{emptyMessage}</p>
            {onResetFilters && (
              <button
                type="button"
                onClick={onResetFilters}
                className="mt-4 rounded-full bg-[#1d8eff]/18 px-4 py-1.5 text-xs font-semibold text-[#63bcff] ring-1 ring-[#3ea3ff]/35 hover:bg-[#1d8eff]/28"
              >
                Reset filters
              </button>
            )}
          </div>
        ) : (
          channels.map((channel) => (
            <ChannelCard
              key={channel.id}
              channel={channel}
              isSelected={channel.id === selectedChannelId}
              isFavorite={isFavorite(channel.id)}
              onSelect={onSelectChannel}
              onToggleFavorite={onToggleFavorite}
            />
          ))
        )}
      </div>
    </aside>
  )
}
