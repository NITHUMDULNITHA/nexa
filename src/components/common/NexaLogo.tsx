interface NexaLogoProps {
  compact?: boolean
  subtitle?: string
}

export function NexaLogo({ compact = false, subtitle }: NexaLogoProps) {
  return (
    <div className="flex items-center gap-3 select-none">
      <div className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#0e1f3e] to-[#050b16] ring-1 ring-[#3ea3ff]/35 shadow-[0_0_24px_rgba(29,142,255,0.22)]">
        <svg viewBox="0 0 36 36" className="h-5 w-5" fill="none" aria-hidden="true">
          <defs>
            <linearGradient id="nexaMarkGrad" x1="6" y1="6" x2="30" y2="30" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#7cc4ff" />
              <stop offset="100%" stopColor="#1473ff" />
            </linearGradient>
          </defs>
          <path
            d="M8 28V8h5.2L22.8 21.4V8H28v20h-5L13.2 14.3V28H8Z"
            fill="url(#nexaMarkGrad)"
          />
          <circle cx="29.5" cy="7.5" r="2.6" fill="#7cc4ff" />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <div className="flex items-baseline gap-1.5 font-display">
            <span className="text-lg font-extrabold tracking-[0.06em] text-white">NEXA</span>
            <span className="rounded bg-[#1d8eff]/18 px-1.5 py-0.5 text-[11px] font-bold tracking-[0.14em] text-[#5db8ff] ring-1 ring-[#1d8eff]/30">
              TV
            </span>
          </div>
          {subtitle && (
            <span className="mt-1 text-[10px] font-medium tracking-[0.12em] text-slate-400 uppercase">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  )
}
