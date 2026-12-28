import { Heart, Radio } from 'lucide-react'
import type { Channel } from '../../types'
import { isPlaceholderStreamUrl } from '../../lib/streamUtils'
import { ChannelAvatar } from '../common/ChannelAvatar'

interface ChannelCardProps {
  channel: Channel
  isSelected: boolean
  isFavorite: boolean
  onSelect: (channel: Channel) => void
  onToggleFavorite: (channelId: string) => void
}

export function ChannelCard({
  channel,
  isSelected,
  isFavorite,
  onSelect,
  onToggleFavorite,
}: ChannelCardProps) {
  const configured = !isPlaceholderStreamUrl(channel.stream_url)

  return (
    <div
      className={`group relative flex items-center gap-3 rounded-xl p-2.5 transition-all duration-200 ${
        isSelected
          ? 'bg-gradient-to-r from-[#1d8eff]/22 via-[#112548]/85 to-[#0b182e]/80 ring-1 ring-[#3ea3ff]/55 shadow-[0_8px_28px_rgba(14,114,232,0.2)]'
          : 'bg-white/[0.025] ring-1 ring-white/[0.06] hover:bg-white/[0.06] hover:ring-white/[0.14]'
      }`}
    >
      {/* Active left accent bar */}
      {isSelected && (
        <span
          className="absolute top-2.5 bottom-2.5 left-0 w-1 rounded-r-full bg-[#3ea3ff] shadow-[0_0_12px_#3ea3ff]"
          aria-hidden="true"
        />
      )}

      <button
        type="button"
        onClick={() => onSelect(channel)}
        className="flex min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea3ff]"
        aria-pressed={isSelected}
      >
        <ChannelAvatar
          name={channel.name}
          logoUrl={channel.logo_url}
          accentColor={channel.accent_color}
          size="md"
          active={isSelected}
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <p
              className={`truncate text-[13.5px] font-semibold leading-tight ${
                isSelected ? 'text-white' : 'text-slate-100 group-hover:text-white'
              }`}
            >
              {channel.name}
            </p>
            {isSelected && (
              <Radio className="h-3 w-3 shrink-0 text-[#58b8ff]" aria-hidden="true" />
            )}
          </div>

          <div className="mt-1 flex items-center gap-1.5 text-[11px] leading-tight text-slate-400">
            <span className="min-w-0 truncate">{channel.country}</span>
            <span className="shrink-0 text-slate-600" aria-hidden="true">
              •
            </span>
            <span
              className={`inline-flex shrink-0 items-center gap-1 font-medium ${
                configured ? 'text-[#58b8ff]' : 'text-slate-400'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  configured ? 'bg-[#3ea3ff]' : 'bg-slate-500'
                }`}
              />
              {configured ? 'Live' : 'Standby'}
            </span>
          </div>
        </div>
      </button>

      <button
        type="button"
        onClick={() => onToggleFavorite(channel.id)}
        aria-label={
          isFavorite
            ? `Remove ${channel.name} from favorites`
            : `Add ${channel.name} to favorites`
        }
        aria-pressed={isFavorite}
        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-all ${
          isFavorite
            ? 'bg-[#1d8eff]/18 text-[#58b8ff] ring-1 ring-[#3ea3ff]/35 hover:bg-[#1d8eff]/28'
            : 'text-slate-500 hover:bg-white/[0.08] hover:text-slate-200'
        }`}
      >
        <Heart className={`h-3.5 w-3.5 ${isFavorite ? 'fill-current' : ''}`} />
      </button>
    </div>
  )
}
