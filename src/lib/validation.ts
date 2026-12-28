import type { ChannelFormValues } from '../types'

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024 // 2 MB
const ALLOWED_LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/svg+xml']

/**
 * Normalizes and strips control characters from user-supplied text.
 * React handles HTML escaping on render; this prevents dirty payloads and overly long fields.
 */
export function sanitizeText(value: string, maxLength = 120): string {
  return value
    // eslint-disable-next-line no-control-regex
    .replace(/[\u0000-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLength)
}

export function toSlug(value: string): string {
  return sanitizeText(value, 80)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

/**
 * Strictly validates that a URL uses http:// or https:// and rejects javascript:/data:/vbscript:.
 */
export function isValidHttpUrl(rawUrl: string): boolean {
  const trimmed = rawUrl.trim()
  if (!trimmed) return false
  try {
    const parsed = new URL(trimmed)
    return parsed.protocol === 'https:' || parsed.protocol === 'http:'
  } catch {
    return false
  }
}

export function validateChannelForm(
  values: ChannelFormValues
): { valid: boolean; errors: Partial<Record<keyof ChannelFormValues, string>> } {
  const errors: Partial<Record<keyof ChannelFormValues, string>> = {}

  const name = sanitizeText(values.name, 80)
  if (name.length < 2) {
    errors.name = 'Channel name must be at least 2 characters.'
  }

  const streamUrl = values.stream_url.trim()
  if (!streamUrl) {
    errors.stream_url = 'Provide an authorized .m3u8 stream URL or a placeholder URL.'
  } else if (!isValidHttpUrl(streamUrl)) {
    errors.stream_url = 'Stream URL must start with https:// or http://.'
  }

  const logoUrl = values.logo_url.trim()
  if (logoUrl && !isValidHttpUrl(logoUrl)) {
    errors.logo_url = 'Logo URL must be a valid https:// or http:// URL.'
  }

  if (!sanitizeText(values.country, 60)) {
    errors.country = 'Please select or enter a country.'
  }

  if (!sanitizeText(values.category, 60)) {
    errors.category = 'Please select or enter a category.'
  }

  if (values.description && values.description.trim().length > 280) {
    errors.description = 'Description must be 280 characters or fewer.'
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  }
}

export function validateLogoFile(file: File): string | null {
  if (!ALLOWED_LOGO_TYPES.includes(file.type)) {
    return 'Only PNG, JPG, WebP, or SVG logo images are allowed.'
  }
  if (file.size > MAX_LOGO_SIZE_BYTES) {
    return 'Logo image must be 2 MB or smaller.'
  }
  return null
}

export function sanitizeEmail(email: string): string {
  return email.trim().toLowerCase().slice(0, 160)
}
