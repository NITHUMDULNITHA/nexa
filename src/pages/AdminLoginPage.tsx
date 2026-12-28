import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowLeft, Database, Eye, EyeOff, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { NexaLogo } from '../components/common/NexaLogo'

export function AdminLoginPage() {
  const { signIn, user, isAdmin, configured, loading } = useAuth()
  const navigate = useNavigate()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!loading && user && isAdmin) {
      navigate('/admin', { replace: true })
    }
  }, [loading, user, isAdmin, navigate])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setSubmitting(true)
    const { error: signInError } = await signIn(email, password)
    setSubmitting(false)

    if (signInError) {
      setError(signInError)
      return
    }
    navigate('/admin', { replace: true })
  }

  return (
    <div className="nexa-canvas-bg flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-2 text-xs font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to NEXA TV</span>
        </Link>

        <div className="glass-panel-strong animate-fade-up rounded-3xl p-7 sm:p-8">
          <div className="flex flex-col items-center text-center">
            <NexaLogo subtitle="Admin Console" />
            <h1 className="mt-6 font-display text-2xl font-bold text-white">
              Administrator Sign In
            </h1>
            <p className="mt-1.5 text-sm text-slate-400">
              Authenticated with Supabase Auth and role-based access control.
            </p>
          </div>

          {!configured && (
            <div className="mt-6 rounded-2xl border border-[#3ea3ff]/30 bg-[#1d8eff]/10 p-4 text-left">
              <div className="flex items-start gap-3">
                <Database className="mt-0.5 h-4 w-4 shrink-0 text-[#63bcff]" />
                <div className="text-xs leading-relaxed text-slate-200">
                  <p className="font-semibold text-white">Supabase Configuration Required</p>
                  <p className="mt-1 text-slate-300">
                    Real admin login is enforced — no mock authentication is enabled. Copy{' '}
                    <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11px] text-[#7cc4ff]">
                      .env.example
                    </code>{' '}
                    to{' '}
                    <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11px] text-[#7cc4ff]">
                      .env
                    </code>
                    , add your Supabase project URL and anon key, run{' '}
                    <code className="rounded bg-black/35 px-1.5 py-0.5 font-mono text-[11px] text-[#7cc4ff]">
                      supabase/migrations/001_initial_schema.sql
                    </code>
                    , and assign the <code className="font-mono text-[#7cc4ff]">admin</code> role in{' '}
                    <code className="font-mono text-[#7cc4ff]">public.user_roles</code>.
                  </p>
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="mt-6 space-y-4">
            <div>
              <label
                htmlFor="admin-email"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Admin Email
              </label>
              <div className="relative">
                <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="admin-email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  disabled={!configured || submitting}
                  placeholder="admin@nexatv.com"
                  className="glass-input h-11 w-full rounded-xl pr-4 pl-10 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  required
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-xs font-medium text-slate-300"
              >
                Password
              </label>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500" />
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={!configured || submitting}
                  placeholder="Enter your password"
                  className="glass-input h-11 w-full rounded-xl pr-11 pl-10 text-sm disabled:cursor-not-allowed disabled:opacity-50"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  disabled={!configured || submitting}
                  className="absolute top-1/2 right-3 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              id="admin-login-submit"
              disabled={!configured || submitting}
              className="mt-2 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1d8eff] text-sm font-semibold text-white shadow-[0_10px_28px_rgba(29,142,255,0.38)] hover:bg-[#3ea3ff] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {submitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <ShieldCheck className="h-4 w-4" />
              )}
              <span>{submitting ? 'Signing in...' : 'Sign In Securely'}</span>
            </button>
          </form>

          <div className="mt-6 border-t border-white/[0.08] pt-4 text-center text-[11px] text-slate-500">
            Protected by Supabase Row Level Security. Unauthorized access is denied server-side.
          </div>
        </div>
      </div>
    </div>
  )
}
