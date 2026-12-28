import { useEffect, useState } from 'react'
import { getChannelMonogram } from '../../lib/streamUtils'

interface ChannelAvatarProps {
  name: string
  logoUrl?: string | null
  accentColor?: string | null
  size?: 'sm' | 'md' | 'lg'
  active?: boolean
}

const sizeClasses: Record<NonNullable<ChannelAvatarProps['size']>, string> = {
  sm: 'h-9 w-9 text-[11px] rounded-lg',
  md: 'h-11 w-11 text-xs rounded-xl',
  lg: 'h-14 w-14 text-sm rounded-2xl',
}

export function ChannelAvatar({
  name,
  logoUrl,
  accentColor,
  size = 'md',
  active = false,
}: ChannelAvatarProps) {
  const [imgError, setImgError] = useState(false)

  useEffect(() => {
    setImgError(false)
  }, [logoUrl])

  const hasValidLogo = Boolean(logoUrl && logoUrl.trim() && !imgError)
  const monogram = getChannelMonogram(name)
  const baseAccent = accentColor || '#1d8eff'

  if (hasValidLogo) {
    return (
      <div
        className={`relative shrink-0 overflow-hidden bg-[#0b1629] ring-1 ${
          active ? 'ring-[#3ea3ff]/65 shadow-[0_0_16px_rgba(29,142,255,0.28)]' : 'ring-white/10'
        } ${sizeClasses[size]}`}
      >
        <img
          src={logoUrl!}
          alt={`${name} logo`}
          className="h-full w-full object-contain p-1.5"
          loading="lazy"
          onError={() => setImgError(true)}
        />
      </div>
    )
  }

  return (
    <div
      className={`relative flex shrink-0 items-center justify-center font-display font-bold tracking-wider text-white ring-1 ${
        active ? 'ring-[#58b8ff]/70 shadow-[0_0_18px_rgba(29,142,255,0.3)]' : 'ring-white/12'
      } ${sizeClasses[size]}`}
      style={{
        background: `linear-gradient(145deg, ${baseAccent}38 0%, rgba(10, 20, 38, 0.96) 80%)`,
      }}
      aria-hidden="true"
    >
      <span className="drop-shadow-sm">{monogram}</span>
    </div>
  )
}
