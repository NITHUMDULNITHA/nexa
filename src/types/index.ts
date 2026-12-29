export type NavSection = 'home' | 'sri-lanka' | 'international' | 'favorites'

export type ChannelCategory = string
export type ChannelCountry = string

export interface Channel {
  id: string
  name: string
  logo_url: string
  stream_url: string
  country: ChannelCountry
  category: ChannelCategory
  is_active: boolean
  created_at: string
  description?: string | null
  accent_color?: string | null
}

export interface CategoryItem {
  id: string
  name: string
  slug: string
  created_at: string
}

export interface CountryItem {
  id: string
  name: string
  code: string
  created_at: string
}

export type PlayerStatus =
  | 'idle'
  | 'loading'
  | 'playing'
  | 'paused'
  | 'unavailable'
  | 'error'

export interface ChannelFormValues {
  name: string
  logo_url: string
  stream_url: string
  country: string
  category: string
  is_active: boolean
  description?: string
}

export type AppRole = 'admin' | 'viewer'

export interface ToastMessage {
  id: string
  type: 'success' | 'error' | 'info'
  message: string
}

export type StreamTestStatus = 'online' | 'offline' | 'invalid'

export interface StreamTestResult {
  status: StreamTestStatus
  label: 'Online' | 'Offline' | 'Invalid URL'
  detail: string
  httpStatus?: number
  latencyMs?: number
  variantCount?: number
  isLivePlaylist?: boolean
  testedAt: string
}
