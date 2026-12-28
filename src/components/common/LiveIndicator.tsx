interface LiveIndicatorProps {
  label?: string
  variant?: 'live' | 'standby' | 'offline'
  size?: 'sm' | 'md'
}

export function LiveIndicator({
  label,
  variant = 'live',
  size = 'md',
}: LiveIndicatorProps) {
  const displayLabel =
    label ?? (variant === 'live' ? 'LIVE' : variant === 'standby' ? 'STANDBY' : 'OFFLINE')

  const styles =
    variant === 'live'
      ? 'bg-[#1d8eff]/18 text-[#63bcff] ring-[#3ea3ff]/45 shadow-[0_0_16px_rgba(29,142,255,0.18)]'
      : variant === 'standby'
        ? 'bg-slate-800/80 text-slate-300 ring-slate-500/35'
        : 'bg-rose-950/60 text-rose-300 ring-rose-500/30'

  const dotStyles =
    variant === 'live'
      ? 'bg-[#3ea3ff] shadow-[0_0_8px_#3ea3ff] animate-live-dot'
      : variant === 'standby'
        ? 'bg-slate-400'
        : 'bg-rose-400'

  const sizing = size === 'sm' ? 'px-2 py-0.5 text-[10px] gap-1.5' : 'px-2.5 py-1 text-[11px] gap-1.5'

  return (
    <span
      className={`inline-flex items-center rounded-full font-semibold tracking-[0.12em] uppercase ring-1 ${styles} ${sizing}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotStyles}`} aria-hidden="true" />
      <span>{displayLabel}</span>
    </span>
  )
}
