import type { StreamTestResult } from '../types'
import { isPlaceholderStreamUrl } from './streamUtils'
import { isValidHttpUrl } from './validation'

const TEST_TIMEOUT_MS = 10000
const MAX_MANIFEST_BYTES = 512 * 1024 // Read at most 512 KB of manifest text

function nowIso(): string {
  return new Date().toISOString()
}

function isMixedContentUrl(url: string): boolean {
  if (typeof window === 'undefined') return false
  return window.location.protocol === 'https:' && url.trim().toLowerCase().startsWith('http://')
}

async function readResponsePrefix(response: Response, maxBytes: number): Promise<string> {
  if (!response.body || typeof response.body.getReader !== 'function') {
    const text = await response.text()
    return text.slice(0, maxBytes)
  }

  const reader = response.body.getReader()
  const decoder = new TextDecoder('utf-8')
  let received = 0
  let output = ''

  try {
    while (received < maxBytes) {
      const { value, done } = await reader.read()
      if (done) break
      received += value.byteLength
      output += decoder.decode(value, { stream: true })
    }
    output += decoder.decode()
  } finally {
    try {
      await reader.cancel()
    } catch {
      // Ignore stream cancel errors
    }
  }

  return output
}

function validateHlsManifest(rawText: string): {
  valid: boolean
  isMaster: boolean
  variantCount: number
  isLivePlaylist: boolean
  detail: string
} {
  const text = rawText.replace(/^\uFEFF/, '').trim()
  if (!text.startsWith('#EXTM3U')) {
    return {
      valid: false,
      isMaster: false,
      variantCount: 0,
      isLivePlaylist: false,
      detail: 'URL responded, but content is not a valid HLS (.m3u8) manifest (missing #EXTM3U header).',
    }
  }

  const lines = text.split(/\r?\n/).map((line) => line.trim())
  const variantCount = lines.filter((line) => line.startsWith('#EXT-X-STREAM-INF')).length
  const hasMediaSegments = lines.some(
    (line) => line.startsWith('#EXTINF:') || line.startsWith('#EXT-X-TARGETDURATION:')
  )
  const hasEndList = lines.some((line) => line === '#EXT-X-ENDLIST')
  const isVod = lines.some((line) => /^#EXT-X-PLAYLIST-TYPE:\s*VOD/i.test(line)) || hasEndList

  if (variantCount > 0) {
    return {
      valid: true,
      isMaster: true,
      variantCount,
      isLivePlaylist: true,
      detail: `Valid HLS master playlist (${variantCount} quality ${variantCount === 1 ? 'variant' : 'variants'}).`,
    }
  }

  if (hasMediaSegments) {
    return {
      valid: true,
      isMaster: false,
      variantCount: 0,
      isLivePlaylist: !isVod,
      detail: isVod
        ? 'Valid HLS media playlist (VOD / recorded stream).'
        : 'Valid live HLS media playlist.',
    }
  }

  return {
    valid: false,
    isMaster: false,
    variantCount: 0,
    isLivePlaylist: false,
    detail: 'Manifest starts with #EXTM3U but contains no stream variants or media segments.',
  }
}

/**
 * Admin-only browser check that verifies whether a stream URL is a valid, reachable
 * HLS (.m3u8) manifest. Never invents or alters stream URLs.
 */
export async function testHlsStreamUrl(
  rawUrl: string,
  externalSignal?: AbortSignal
): Promise<StreamTestResult> {
  const url = (rawUrl ?? '').trim()

  if (!url) {
    return {
      status: 'invalid',
      label: 'Invalid URL',
      detail: 'Enter an authorized .m3u8 stream URL before testing.',
      testedAt: nowIso(),
    }
  }

  if (!isValidHttpUrl(url)) {
    return {
      status: 'invalid',
      label: 'Invalid URL',
      detail: 'Stream URL must be a valid URL starting with https:// or http://.',
      testedAt: nowIso(),
    }
  }

  if (isPlaceholderStreamUrl(url)) {
    return {
      status: 'invalid',
      label: 'Invalid URL',
      detail: 'This is a reserved placeholder URL. Replace it with an authorized .m3u8 broadcast URL.',
      testedAt: nowIso(),
    }
  }

  if (isMixedContentUrl(url)) {
    return {
      status: 'invalid',
      label: 'Invalid URL',
      detail:
        'Insecure http:// stream URLs are blocked on HTTPS sites (mixed content). Use an https:// .m3u8 URL.',
      testedAt: nowIso(),
    }
  }

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), TEST_TIMEOUT_MS)
  const onExternalAbort = () => controller.abort()
  externalSignal?.addEventListener('abort', onExternalAbort, { once: true })

  const startedAt = performance.now()

  try {
    const response = await fetch(url, {
      method: 'GET',
      mode: 'cors',
      cache: 'no-store',
      signal: controller.signal,
    })

    const latencyMs = Math.round(performance.now() - startedAt)

    if (!response.ok) {
      return {
        status: 'offline',
        label: 'Offline',
        httpStatus: response.status,
        latencyMs,
        detail: `Broadcast server responded with HTTP ${response.status}${
          response.statusText ? ` (${response.statusText})` : ''
        }.`,
        testedAt: nowIso(),
      }
    }

    const manifestText = await readResponsePrefix(response, MAX_MANIFEST_BYTES)
    const validation = validateHlsManifest(manifestText)

    if (!validation.valid) {
      return {
        status: 'invalid',
        label: 'Invalid URL',
        httpStatus: response.status,
        latencyMs,
        detail: validation.detail,
        testedAt: nowIso(),
      }
    }

    return {
      status: 'online',
      label: 'Online',
      httpStatus: response.status,
      latencyMs,
      variantCount: validation.variantCount,
      isLivePlaylist: validation.isLivePlaylist,
      detail: `${validation.detail} (${latencyMs} ms)`,
      testedAt: nowIso(),
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      return {
        status: 'offline',
        label: 'Offline',
        detail: externalSignal?.aborted
          ? 'Stream test cancelled.'
          : `Connection timed out after ${TEST_TIMEOUT_MS / 1000} seconds.`,
        testedAt: nowIso(),
      }
    }

    return {
      status: 'offline',
      label: 'Offline',
      detail:
        'Stream is unreachable from the browser. It may be offline, geo-restricted, or missing CORS (Access-Control-Allow-Origin) headers.',
      testedAt: nowIso(),
    }
  } finally {
    window.clearTimeout(timeoutId)
    externalSignal?.removeEventListener('abort', onExternalAbort)
  }
}
