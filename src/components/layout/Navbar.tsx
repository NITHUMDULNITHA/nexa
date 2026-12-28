import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Heart, Home, Globe2, MapPin, Menu, Search, Shield, X } from 'lucide-react'
import { NexaLogo } from '../common/NexaLogo'

interface NavbarProps {
  searchQuery: string
  onSearchChange: (value: string) => void
  favoritesCount: number
}

const NAV_ITEMS = [
  { label: 'Home', to: '/', icon: Home, match: (p: string) => p === '/' },
  {
    label: 'Sri Lanka',
    to: '/sri-lanka',
    icon: MapPin,
    match: (p: string) => p === '/sri-lanka',
  },
  {
    label: 'International',
    to: '/international',
    icon: Globe2,
    match: (p: string) => p === '/international',
  },
  {
    label: 'Favorites',
    to: '/favorites',
    icon: Heart,
    match: (p: string) => p === '/favorites',
  },
]

export function Navbar({ searchQuery, onSearchChange, favoritesCount }: NavbarProps) {
  const location = useLocation()
  const [mobileOpen, setMobileOpen] = useState(false)

  useEffect(() => {
    setMobileOpen(false)
  }, [location.pathname])

  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#040812]/82 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1600px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Brand */}
        <Link
          to="/"
          className="shrink-0 rounded-xl focus:outline-none focus-visible:ring-2 focus-visible:ring-[#3ea3ff]"
          aria-label="NEXA TV Home"
        >
          <NexaLogo subtitle="Live Broadcast" />
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 rounded-full bg-[#091224]/75 p-1 ring-1 ring-white/[0.08] lg:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map(({ label, to, icon: Icon, match }) => {
            const active = match(location.pathname)
            return (
              <Link
                key={to}
                to={to}
                className={`relative flex items-center gap-2 rounded-full px-4 py-1.5 text-sm font-medium ${
                  active
                    ? 'bg-[#1d8eff] text-white shadow-[0_4px_18px_rgba(29,142,255,0.38)]'
                    : 'text-slate-300 hover:bg-white/[0.06] hover:text-white'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
                {label === 'Favorites' && favoritesCount > 0 && (
                  <span
                    className={`ml-0.5 rounded-full px-1.5 py-0.2 text-[10px] font-bold tabular-nums ${
                      active ? 'bg-white/20 text-white' : 'bg-[#1d8eff]/20 text-[#63bcff]'
                    }`}
                  >
                    {favoritesCount}
                  </span>
                )}
              </Link>
            )
          })}
        </nav>

        {/* Search + Admin */}
        <div className="flex flex-1 items-center justify-end gap-2.5 sm:gap-3 lg:flex-initial">
          <div className="relative hidden w-full max-w-[270px] sm:block lg:w-64">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="channel-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search channels..."
              aria-label="Search TV channels"
              className="glass-input h-9 w-full rounded-full pr-8 pl-10 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <Link
            to="/admin"
            id="nav-admin-link"
            className="hidden items-center gap-1.5 rounded-full bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-slate-300 ring-1 ring-white/[0.1] hover:bg-[#1d8eff]/15 hover:text-white hover:ring-[#3ea3ff]/40 sm:inline-flex"
          >
            <Shield className="h-3.5 w-3.5 text-[#58b8ff]" />
            <span>Admin</span>
          </Link>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/[0.05] text-slate-200 ring-1 ring-white/10 hover:bg-white/10 lg:hidden"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-4.5 w-4.5" /> : <Menu className="h-4.5 w-4.5" />}
          </button>
        </div>
      </div>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="animate-fade-up border-t border-white/[0.08] bg-[#050b16]/96 px-4 pt-3 pb-4 backdrop-blur-2xl lg:hidden">
          <div className="relative mb-3 sm:hidden">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search channels..."
              aria-label="Search TV channels"
              className="glass-input h-10 w-full rounded-xl pr-9 pl-10 text-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:text-white"
                aria-label="Clear search"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <nav className="grid grid-cols-2 gap-2" aria-label="Mobile navigation">
            {NAV_ITEMS.map(({ label, to, icon: Icon, match }) => {
              const active = match(location.pathname)
              return (
                <Link
                  key={to}
                  to={to}
                  className={`flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium ring-1 ${
                    active
                      ? 'bg-[#1d8eff] text-white ring-[#3ea3ff]/60'
                      : 'bg-white/[0.03] text-slate-200 ring-white/[0.08] hover:bg-white/[0.07]'
                  }`}
                >
                  <span className="flex items-center gap-2">
                    <Icon className="h-4 w-4" />
                    {label}
                  </span>
                  {label === 'Favorites' && favoritesCount > 0 && (
                    <span className="rounded-full bg-white/15 px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {favoritesCount}
                    </span>
                  )}
                </Link>
              )
            })}
          </nav>

          <Link
            to="/admin"
            className="mt-2.5 flex items-center justify-center gap-2 rounded-xl bg-white/[0.04] px-3.5 py-2.5 text-sm font-medium text-slate-200 ring-1 ring-white/[0.1] hover:bg-[#1d8eff]/15"
          >
            <Shield className="h-4 w-4 text-[#58b8ff]" />
            <span>Admin Console</span>
          </Link>
        </div>
      )}
    </header>
  )
}
