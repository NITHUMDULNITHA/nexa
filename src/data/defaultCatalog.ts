import type { CategoryItem, Channel, CountryItem } from '../types'

const CATALOG_TIMESTAMP = '2026-01-01T00:00:00.000Z'

export const DEFAULT_COUNTRIES: CountryItem[] = [
  { id: 'country-lk', name: 'Sri Lanka', code: 'LK', created_at: CATALOG_TIMESTAMP },
  { id: 'country-uk', name: 'United Kingdom', code: 'GB', created_at: CATALOG_TIMESTAMP },
  { id: 'country-us', name: 'United States', code: 'US', created_at: CATALOG_TIMESTAMP },
  { id: 'country-qa', name: 'Qatar', code: 'QA', created_at: CATALOG_TIMESTAMP },
  { id: 'country-de', name: 'Germany', code: 'DE', created_at: CATALOG_TIMESTAMP },
  { id: 'country-fr', name: 'France', code: 'FR', created_at: CATALOG_TIMESTAMP },
]

export const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'cat-sri-lankan', name: 'Sri Lankan', slug: 'sri-lankan', created_at: CATALOG_TIMESTAMP },
  { id: 'cat-international', name: 'International', slug: 'international', created_at: CATALOG_TIMESTAMP },
]

/**
 * Official NEXA TV starter catalog.
 *
 * IMPORTANT: Stream URLs intentionally use RFC 2606 `.invalid` placeholder URLs
 * until authorized broadcast `.m3u8` URLs are configured via the Admin Dashboard
 * or Supabase database. No fabricated live streams are included.
 */
export const DEFAULT_CHANNELS: Channel[] = [
  // Sri Lankan Channels
  {
    id: 'ch-sirasa-tv',
    name: 'Sirasa TV',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/sirasa-tv/live.m3u8',
    country: 'Sri Lanka',
    category: 'Sri Lankan',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Flagship Sri Lankan entertainment, news, reality programming, and live events.',
    accent_color: '#1d8eff',
  },
  {
    id: 'ch-hiru-tv',
    name: 'Hiru TV',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/hiru-tv/live.m3u8',
    country: 'Sri Lanka',
    category: 'Sri Lankan',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Contemporary Sri Lankan television featuring prime-time drama, music, and breaking news.',
    accent_color: '#0ea5ff',
  },
  {
    id: 'ch-tv-derana',
    name: 'TV Derana',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/tv-derana/live.m3u8',
    country: 'Sri Lanka',
    category: 'Sri Lankan',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Leading national broadcaster delivering live news bulletins, current affairs, and culture.',
    accent_color: '#2563eb',
  },
  {
    id: 'ch-swarnavahini',
    name: 'Swarnavahini',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/swarnavahini/live.m3u8',
    country: 'Sri Lanka',
    category: 'Sri Lankan',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Family entertainment, live discussions, cinema, and daily Sri Lankan news coverage.',
    accent_color: '#3b82f6',
  },
  {
    id: 'ch-rupavahini',
    name: 'Rupavahini',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/rupavahini/live.m3u8',
    country: 'Sri Lanka',
    category: 'Sri Lankan',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'National public television network covering education, heritage, sports, and official broadcasts.',
    accent_color: '#0284c7',
  },
  {
    id: 'ch-itn',
    name: 'ITN',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/itn/live.m3u8',
    country: 'Sri Lanka',
    category: 'Sri Lankan',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Independent Television Network bringing live national news, drama, and public programming.',
    accent_color: '#38bdf8',
  },

  // International Channels
  {
    id: 'ch-bbc-news',
    name: 'BBC News',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/bbc-news/live.m3u8',
    country: 'United Kingdom',
    category: 'International',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: '24-hour global newsroom covering world affairs, business, science, and live reports.',
    accent_color: '#1d4ed8',
  },
  {
    id: 'ch-cnn',
    name: 'CNN',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/cnn/live.m3u8',
    country: 'United States',
    category: 'International',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'International breaking news, live correspondent coverage, and in-depth global analysis.',
    accent_color: '#0369a1',
  },
  {
    id: 'ch-al-jazeera',
    name: 'Al Jazeera',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/al-jazeera/live.m3u8',
    country: 'Qatar',
    category: 'International',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Round-the-clock international journalism, documentaries, and global investigative reporting.',
    accent_color: '#0284c7',
  },
  {
    id: 'ch-dw',
    name: 'DW',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/dw/live.m3u8',
    country: 'Germany',
    category: 'International',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'Deutsche Welle English service featuring European perspectives, technology, and global news.',
    accent_color: '#1d8eff',
  },
  {
    id: 'ch-france-24',
    name: 'France 24',
    logo_url: '',
    stream_url: 'https://placeholder.invalid/france-24/live.m3u8',
    country: 'France',
    category: 'International',
    is_active: true,
    created_at: CATALOG_TIMESTAMP,
    description: 'International news network delivering live coverage, debates, culture, and world economics.',
    accent_color: '#0ea5e9',
  },
]
