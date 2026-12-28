import type { CategoryItem, Channel, ChannelFormValues, CountryItem } from '../types'
import { supabase } from '../lib/supabase'
import { sanitizeText, toSlug, validateChannelForm, validateLogoFile } from '../lib/validation'

const LOGO_BUCKET = 'channel-logos'

function assertClient() {
  if (!supabase) {
    throw new Error('Supabase is not configured. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your .env file.')
  }
  return supabase
}

export async function fetchChannels(options?: { includeInactive?: boolean }): Promise<Channel[]> {
  const client = assertClient()
  let query = client
    .from('channels')
    .select('id, name, logo_url, stream_url, country, category, is_active, created_at, description, accent_color')
    .order('created_at', { ascending: true })

  if (!options?.includeInactive) {
    query = query.eq('is_active', true)
  }

  const { data, error } = await query
  if (error) throw new Error(error.message)
  return (data ?? []) as Channel[]
}

export async function fetchCategories(): Promise<CategoryItem[]> {
  const client = assertClient()
  const { data, error } = await client
    .from('categories')
    .select('id, name, slug, created_at')
    .order('name', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as CategoryItem[]
}

export async function fetchCountries(): Promise<CountryItem[]> {
  const client = assertClient()
  const { data, error } = await client
    .from('countries')
    .select('id, name, code, created_at')
    .order('name', { ascending: true })
  if (error) throw new Error(error.message)
  return (data ?? []) as CountryItem[]
}

export async function createChannel(values: ChannelFormValues): Promise<Channel> {
  const client = assertClient()
  const validation = validateChannelForm(values)
  if (!validation.valid) {
    const firstMsg = Object.values(validation.errors)[0] ?? 'Invalid channel details.'
    throw new Error(firstMsg)
  }

  const payload = {
    name: sanitizeText(values.name, 80),
    logo_url: values.logo_url.trim(),
    stream_url: values.stream_url.trim(),
    country: sanitizeText(values.country, 60),
    category: sanitizeText(values.category, 60),
    is_active: Boolean(values.is_active),
    description: values.description ? sanitizeText(values.description, 280) : null,
  }

  const { data, error } = await client
    .from('channels')
    .insert(payload)
    .select('id, name, logo_url, stream_url, country, category, is_active, created_at, description, accent_color')
    .single()

  if (error) throw new Error(error.message)
  return data as Channel
}

export async function updateChannel(id: string, values: Partial<ChannelFormValues>): Promise<Channel> {
  const client = assertClient()
  const payload: Record<string, string | boolean | null> = {}

  if (values.name !== undefined) payload.name = sanitizeText(values.name, 80)
  if (values.logo_url !== undefined) payload.logo_url = values.logo_url.trim()
  if (values.stream_url !== undefined) payload.stream_url = values.stream_url.trim()
  if (values.country !== undefined) payload.country = sanitizeText(values.country, 60)
  if (values.category !== undefined) payload.category = sanitizeText(values.category, 60)
  if (values.is_active !== undefined) payload.is_active = Boolean(values.is_active)
  if (values.description !== undefined) {
    payload.description = values.description ? sanitizeText(values.description, 280) : null
  }

  const { data, error } = await client
    .from('channels')
    .update(payload)
    .eq('id', id)
    .select('id, name, logo_url, stream_url, country, category, is_active, created_at, description, accent_color')
    .single()

  if (error) throw new Error(error.message)
  return data as Channel
}

export async function toggleChannelActive(id: string, isActive: boolean): Promise<Channel> {
  return updateChannel(id, { is_active: isActive })
}

export async function deleteChannel(id: string): Promise<void> {
  const client = assertClient()
  const { error } = await client.from('channels').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function uploadChannelLogo(file: File, channelName: string): Promise<string> {
  const client = assertClient()
  const fileError = validateLogoFile(file)
  if (fileError) throw new Error(fileError)

  const ext = file.name.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'png'
  const safeName = toSlug(channelName || 'channel') || 'channel'
  const filePath = `${safeName}-${Date.now()}.${ext}`

  const { error: uploadError } = await client.storage.from(LOGO_BUCKET).upload(filePath, file, {
    cacheControl: '3600',
    upsert: false,
    contentType: file.type,
  })

  if (uploadError) throw new Error(uploadError.message)

  const { data } = client.storage.from(LOGO_BUCKET).getPublicUrl(filePath)
  return data.publicUrl
}

export async function createCategory(name: string): Promise<CategoryItem> {
  const client = assertClient()
  const cleanName = sanitizeText(name, 60)
  if (cleanName.length < 2) throw new Error('Category name must be at least 2 characters.')
  const slug = toSlug(cleanName)

  const { data, error } = await client
    .from('categories')
    .insert({ name: cleanName, slug })
    .select('id, name, slug, created_at')
    .single()
  if (error) throw new Error(error.message)
  return data as CategoryItem
}

export async function updateCategory(id: string, name: string): Promise<CategoryItem> {
  const client = assertClient()
  const cleanName = sanitizeText(name, 60)
  if (cleanName.length < 2) throw new Error('Category name must be at least 2 characters.')
  const slug = toSlug(cleanName)

  const { data, error } = await client
    .from('categories')
    .update({ name: cleanName, slug })
    .eq('id', id)
    .select('id, name, slug, created_at')
    .single()
  if (error) throw new Error(error.message)
  return data as CategoryItem
}

export async function deleteCategory(id: string): Promise<void> {
  const client = assertClient()
  const { error } = await client.from('categories').delete().eq('id', id)
  if (error) throw new Error(error.message)
}

export async function createCountry(name: string, code: string): Promise<CountryItem> {
  const client = assertClient()
  const cleanName = sanitizeText(name, 60)
  const cleanCode = sanitizeText(code, 4).toUpperCase()
  if (cleanName.length < 2) throw new Error('Country name must be at least 2 characters.')
  if (cleanCode.length < 2) throw new Error('Country code must be 2–3 letters (e.g. LK, GB).')

  const { data, error } = await client
    .from('countries')
    .insert({ name: cleanName, code: cleanCode })
    .select('id, name, code, created_at')
    .single()
  if (error) throw new Error(error.message)
  return data as CountryItem
}

export async function updateCountry(id: string, name: string, code: string): Promise<CountryItem> {
  const client = assertClient()
  const cleanName = sanitizeText(name, 60)
  const cleanCode = sanitizeText(code, 4).toUpperCase()
  if (cleanName.length < 2) throw new Error('Country name must be at least 2 characters.')
  if (cleanCode.length < 2) throw new Error('Country code must be 2–3 letters (e.g. LK, GB).')

  const { data, error } = await client
    .from('countries')
    .update({ name: cleanName, code: cleanCode })
    .eq('id', id)
    .select('id, name, code, created_at')
    .single()
  if (error) throw new Error(error.message)
  return data as CountryItem
}

export async function deleteCountry(id: string): Promise<void> {
  const client = assertClient()
  const { error } = await client.from('countries').delete().eq('id', id)
  if (error) throw new Error(error.message)
}
