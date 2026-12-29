import { useEffect, useRef, useState } from 'react'
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  Link2,
  Loader2,
  Upload,
  WifiOff,
  X,
} from 'lucide-react'
import type {
  CategoryItem,
  Channel,
  ChannelFormValues,
  CountryItem,
  StreamTestResult,
} from '../../types'
import { validateChannelForm, validateLogoFile } from '../../lib/validation'
import { testHlsStreamUrl } from '../../lib/streamTester'
import { uploadChannelLogo } from '../../services/channelService'
import { ChannelAvatar } from '../common/ChannelAvatar'

interface ChannelFormModalProps {
  open: boolean
  mode: 'create' | 'edit'
  initialChannel?: Channel | null
  categories: CategoryItem[]
  countries: CountryItem[]
  onSubmit: (values: ChannelFormValues) => Promise<void>
  onClose: () => void
}

export function ChannelFormModal({
  open,
  mode,
  initialChannel,
  categories,
  countries,
  onSubmit,
  onClose,
}: ChannelFormModalProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const testAbortRef = useRef<AbortController | null>(null)

  const [values, setValues] = useState<ChannelFormValues>({
    name: '',
    logo_url: '',
    stream_url: '',
    country: countries[0]?.name ?? 'Sri Lanka',
    category: categories[0]?.name ?? 'Sri Lankan',
    is_active: true,
    description: '',
  })
  const [errors, setErrors] = useState<Partial<Record<keyof ChannelFormValues, string>>>({})
  const [submitting, setSubmitting] = useState(false)
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const [uploadError, setUploadError] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [testingStream, setTestingStream] = useState(false)
  const [streamTestResult, setStreamTestResult] = useState<StreamTestResult | null>(null)

  useEffect(() => {
    if (!open) {
      testAbortRef.current?.abort()
      return
    }
    if (mode === 'edit' && initialChannel) {
      setValues({
        name: initialChannel.name,
        logo_url: initialChannel.logo_url ?? '',
        stream_url: initialChannel.stream_url ?? '',
        country: initialChannel.country,
        category: initialChannel.category,
        is_active: initialChannel.is_active,
        description: initialChannel.description ?? '',
      })
    } else {
      setValues({
        name: '',
        logo_url: '',
        stream_url: '',
        country: countries[0]?.name ?? 'Sri Lanka',
        category: categories[0]?.name ?? 'Sri Lankan',
        is_active: true,
        description: '',
      })
    }
    setErrors({})
    setUploadError(null)
    setSubmitError(null)
    setStreamTestResult(null)
    setTestingStream(false)
  }, [open, mode, initialChannel, categories, countries])

  useEffect(() => {
    return () => {
      testAbortRef.current?.abort()
    }
  }, [])

  if (!open) return null

  const updateField = <K extends keyof ChannelFormValues>(key: K, val: ChannelFormValues[K]) => {
    setValues((prev) => ({ ...prev, [key]: val }))
    if (errors[key]) {
      setErrors((prev) => ({ ...prev, [key]: undefined }))
    }
    if (key === 'stream_url') {
      testAbortRef.current?.abort()
      setTestingStream(false)
      setStreamTestResult(null)
    }
  }

  const handleTestStream = async () => {
    testAbortRef.current?.abort()
    const controller = new AbortController()
    testAbortRef.current = controller

    setTestingStream(true)
    setStreamTestResult(null)
    try {
      const result = await testHlsStreamUrl(values.stream_url, controller.signal)
      if (!controller.signal.aborted) {
        setStreamTestResult(result)
      }
    } finally {
      if (testAbortRef.current === controller) {
        setTestingStream(false)
      }
    }
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const fileValidationError = validateLogoFile(file)
    if (fileValidationError) {
      setUploadError(fileValidationError)
      return
    }

    setUploadError(null)
    setUploadingLogo(true)
    try {
      const publicUrl = await uploadChannelLogo(file, values.name || 'channel')
      updateField('logo_url', publicUrl)
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Logo upload failed.')
    } finally {
      setUploadingLogo(false)
    }
  }

  const handleFormSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setSubmitError(null)

    const result = validateChannelForm(values)
    if (!result.valid) {
      setErrors(result.errors)
      return
    }

    setSubmitting(true)
    try {
      await onSubmit(values)
      onClose()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Could not save channel.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-black/72 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="channel-modal-title"
    >
      <div className="glass-panel-strong animate-scale-in my-6 w-full max-w-2xl rounded-2xl p-5 sm:p-6">
        <div className="flex items-start justify-between gap-4 border-b border-white/[0.08] pb-4">
          <div>
            <h2 id="channel-modal-title" className="font-display text-xl font-bold text-white">
              {mode === 'create' ? 'Add New Channel' : `Edit ${initialChannel?.name ?? 'Channel'}`}
            </h2>
            <p className="mt-0.5 text-xs text-slate-400">
              Changes sync immediately to the live customer website via Supabase.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>

        <form onSubmit={handleFormSubmit} className="mt-5 space-y-4">
          {/* Logo Preview & Upload */}
          <div className="flex flex-col gap-4 rounded-xl bg-white/[0.025] p-4 ring-1 ring-white/[0.08] sm:flex-row sm:items-center">
            <ChannelAvatar name={values.name || 'TV'} logoUrl={values.logo_url} size="lg" active />
            <div className="min-w-0 flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploadingLogo}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#1d8eff]/18 px-3 py-1.5 text-xs font-semibold text-[#7cc4ff] ring-1 ring-[#3ea3ff]/35 hover:bg-[#1d8eff]/28 disabled:opacity-50"
                >
                  {uploadingLogo ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{uploadingLogo ? 'Uploading...' : 'Upload Logo'}</span>
                </button>
                <span className="text-[11px] text-slate-400">PNG, JPG, WebP, or SVG (max 2 MB)</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/svg+xml"
                  className="hidden"
                  onChange={(e) => void handleFileChange(e)}
                />
              </div>

              <div className="relative">
                <Link2 className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-500" />
                <input
                  type="url"
                  value={values.logo_url}
                  onChange={(e) => updateField('logo_url', e.target.value)}
                  placeholder="Or paste logo image URL (https://...)"
                  className="glass-input h-9 w-full rounded-lg pr-3 pl-8.5 text-xs"
                />
              </div>
              {uploadError && <p className="text-xs text-rose-300">{uploadError}</p>}
              {errors.logo_url && <p className="text-xs text-rose-300">{errors.logo_url}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Channel Name */}
            <div className="sm:col-span-2">
              <label htmlFor="ch-name" className="mb-1.5 block text-xs font-medium text-slate-300">
                Channel Name *
              </label>
              <input
                id="ch-name"
                type="text"
                value={values.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="e.g. Sirasa TV"
                className="glass-input h-10 w-full rounded-xl px-3.5 text-sm"
                required
              />
              {errors.name && <p className="mt-1 text-xs text-rose-300">{errors.name}</p>}
            </div>

            {/* Category */}
            <div>
              <label
                htmlFor="ch-category"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Category *
              </label>
              <select
                id="ch-category"
                value={values.category}
                onChange={(e) => updateField('category', e.target.value)}
                className="glass-input h-10 w-full rounded-xl px-3 text-sm"
              >
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.name} className="bg-[#091224]">
                    {cat.name}
                  </option>
                ))}
              </select>
              {errors.category && <p className="mt-1 text-xs text-rose-300">{errors.category}</p>}
            </div>

            {/* Country */}
            <div>
              <label
                htmlFor="ch-country"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Country *
              </label>
              <select
                id="ch-country"
                value={values.country}
                onChange={(e) => updateField('country', e.target.value)}
                className="glass-input h-10 w-full rounded-xl px-3 text-sm"
              >
                {countries.map((country) => (
                  <option key={country.id} value={country.name} className="bg-[#091224]">
                    {country.name}
                  </option>
                ))}
              </select>
              {errors.country && <p className="mt-1 text-xs text-rose-300">{errors.country}</p>}
            </div>

            {/* Stream URL + Admin Stream Tester */}
            <div className="sm:col-span-2">
              <label
                htmlFor="ch-stream-url"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                HLS Stream URL (.m3u8) *
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <input
                  id="ch-stream-url"
                  type="url"
                  value={values.stream_url}
                  onChange={(e) => updateField('stream_url', e.target.value)}
                  placeholder="https://authorized-cdn.example/live/channel.m3u8"
                  className="glass-input h-10 flex-1 rounded-xl px-3.5 font-mono text-xs"
                  required
                />
                <button
                  type="button"
                  id="test-stream-btn"
                  onClick={() => void handleTestStream()}
                  disabled={testingStream || submitting}
                  className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#1d8eff]/18 px-4 text-xs font-semibold text-[#7cc4ff] ring-1 ring-[#3ea3ff]/35 hover:bg-[#1d8eff]/28 disabled:opacity-50"
                >
                  {testingStream ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Activity className="h-3.5 w-3.5" />
                  )}
                  <span>{testingStream ? 'Testing...' : 'Test Stream'}</span>
                </button>
              </div>
              <p className="mt-1 text-[11px] text-slate-400">
                Only use authorized streaming URLs. Use a `.invalid` placeholder if not ready yet.
              </p>
              {errors.stream_url && (
                <p className="mt-1 text-xs text-rose-300">{errors.stream_url}</p>
              )}

              {streamTestResult && (
                <div
                  id="stream-test-result"
                  role="status"
                  className={`mt-2.5 flex items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs ${
                    streamTestResult.status === 'online'
                      ? 'border-emerald-400/35 bg-emerald-950/35 text-emerald-100'
                      : streamTestResult.status === 'offline'
                        ? 'border-rose-400/35 bg-rose-950/35 text-rose-100'
                        : 'border-amber-400/35 bg-amber-950/35 text-amber-100'
                  }`}
                >
                  {streamTestResult.status === 'online' ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
                  ) : streamTestResult.status === 'offline' ? (
                    <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-rose-300" />
                  ) : (
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-bold tracking-wider uppercase ring-1 ${
                          streamTestResult.status === 'online'
                            ? 'bg-emerald-500/20 text-emerald-200 ring-emerald-400/40'
                            : streamTestResult.status === 'offline'
                              ? 'bg-rose-500/20 text-rose-200 ring-rose-400/40'
                              : 'bg-amber-500/20 text-amber-200 ring-amber-400/40'
                        }`}
                      >
                        {streamTestResult.label}
                      </span>
                      {streamTestResult.httpStatus !== undefined && (
                        <span className="font-mono text-[10px] opacity-80">
                          HTTP {streamTestResult.httpStatus}
                        </span>
                      )}
                      {streamTestResult.latencyMs !== undefined && (
                        <span className="font-mono text-[10px] opacity-80">
                          {streamTestResult.latencyMs} ms
                        </span>
                      )}
                    </div>
                    <p className="mt-1 leading-relaxed opacity-90">{streamTestResult.detail}</p>
                  </div>
                </div>
              )}
            </div>

            {/* Description */}
            <div className="sm:col-span-2">
              <label
                htmlFor="ch-description"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Description <span className="text-slate-500">(optional)</span>
              </label>
              <textarea
                id="ch-description"
                rows={2}
                maxLength={280}
                value={values.description ?? ''}
                onChange={(e) => updateField('description', e.target.value)}
                placeholder="Short summary displayed below the live player..."
                className="glass-input w-full resize-none rounded-xl px-3.5 py-2.5 text-sm"
              />
              {errors.description && (
                <p className="mt-1 text-xs text-rose-300">{errors.description}</p>
              )}
            </div>
          </div>

          {/* Active Toggle */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl bg-white/[0.03] px-4 py-3 ring-1 ring-white/[0.08]">
            <div>
              <p className="text-sm font-medium text-white">Channel Active</p>
              <p className="text-xs text-slate-400">
                Only active channels are visible to public viewers.
              </p>
            </div>
            <input
              type="checkbox"
              checked={values.is_active}
              onChange={(e) => updateField('is_active', e.target.checked)}
              className="peer sr-only"
            />
            <span className="relative h-6 w-11 rounded-full bg-slate-700 transition-colors peer-checked:bg-[#1d8eff]">
              <span
                className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
                  values.is_active ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </span>
          </label>

          {submitError && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {submitError}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 border-t border-white/[0.08] pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-xl bg-white/[0.05] px-4 py-2 text-sm font-medium text-slate-200 ring-1 ring-white/10 hover:bg-white/10"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploadingLogo}
              className="inline-flex items-center gap-2 rounded-xl bg-[#1d8eff] px-5 py-2 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(29,142,255,0.35)] hover:bg-[#3ea3ff] disabled:opacity-60"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <CheckCircle2 className="h-4 w-4" />
              )}
              <span>{mode === 'create' ? 'Add Channel' : 'Save Changes'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
