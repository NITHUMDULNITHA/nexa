/**
 * Determines whether a channel stream URL is unconfigured or a reserved placeholder.
 * Prevents browsers from making doomed DNS requests against placeholder hosts while
 * still allowing any legitimate authorized HLS (.m3u8) URL to play through HLS.js.
 */
export function isPlaceholderStreamUrl(rawUrl: string | null | undefined): boolean {
  const url = (rawUrl ?? '').trim()
  if (!url) return true

  try {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return true
    }
    const host = parsed.hostname.toLowerCase()
    if (
      host === 'placeholder.invalid' ||
      host.endsWith('.invalid') ||
      host === 'example' ||
      host.endsWith('.example') ||
      host === 'example.com' ||
      host.endsWith('.example.com') ||
      host === 'example.org' ||
      host.endsWith('.example.org') ||
      host === 'example.net' ||
      host.endsWith('.example.net')
    ) {
      return true
    }
    return false
  } catch {
    return true
  }
}

export function isHlsStreamUrl(rawUrl: string | null | undefined): boolean {
  const url = (rawUrl ?? '').trim().toLowerCase()
  if (!url) return false
  return url.includes('.m3u8')
}

export function formatStreamHost(rawUrl: string | null | undefined): string {
  if (isPlaceholderStreamUrl(rawUrl)) return 'Awaiting authorized feed'
  try {
    return new URL((rawUrl ?? '').trim()).hostname
  } catch {
    return 'Invalid URL'
  }
}

export function getChannelMonogram(name: string): string {
  const clean = name.trim()
  if (!clean) return 'TV'
  const words = clean.split(/\s+/).filter(Boolean)
  if (words.length === 1) {
    return words[0].slice(0, 3).toUpperCase()
  }
  if (words[0].length <= 3 && words[1]) {
    return `${words[0][0]}${words[1][0]}`.toUpperCase()
  }
  return words
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase()
}

export function isSriLankanChannel(country: string, category: string): boolean {
  const c = country.toLowerCase()
  const cat = category.toLowerCase()
  return c === 'sri lanka' || cat.includes('sri lanka')
}
