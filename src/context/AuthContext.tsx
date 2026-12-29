import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import type { Session, User } from '@supabase/supabase-js'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { sanitizeEmail } from '../lib/validation'
import type { AppRole } from '../types'

interface AuthContextValue {
  session: Session | null
  user: User | null
  role: AppRole | null
  isAdmin: boolean
  loading: boolean
  configured: boolean
  signIn: (email: string, password: string) => Promise<{ error: string | null }>
  signOut: () => Promise<void>
  refreshRole: () => Promise<void>
}

const AuthContext = createContext<AuthContextValue | null>(null)

async function fetchUserRole(userId: string): Promise<AppRole | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (!error && data) {
    return data.role === 'admin' ? 'admin' : 'viewer'
  }

  const { data: isAdminRpc, error: rpcError } = await supabase.rpc('is_admin')
  if (!rpcError && isAdminRpc === true) {
    return 'admin'
  }

  return null
}


export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<AppRole | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  const syncRole = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setRole(null)
      return
    }
    const resolvedRole = await fetchUserRole(nextSession.user.id)
    setRole(resolvedRole)
  }, [])

  useEffect(() => {
    if (!supabase) {
      setLoading(false)
      return
    }

    let mounted = true

    supabase.auth
      .getSession()
      .then(async ({ data }) => {
        if (!mounted) return
        setSession(data.session)
        await syncRole(data.session)
      })
      .finally(() => {
        if (mounted) setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession)
      void syncRole(nextSession)
    })

    return () => {
      mounted = false
      listener.subscription.unsubscribe()
    }
  }, [syncRole])

  const signIn = useCallback(async (email: string, password: string) => {
    if (!supabase) {
      return {
        error:
          'Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
      }
    }

    const cleanEmail = sanitizeEmail(email)
    if (!cleanEmail || !password) {
      return { error: 'Please enter both your email address and password.' }
    }

    const { data, error } = await supabase.auth.signInWithPassword({
      email: cleanEmail,
      password,
    })

    if (error) {
      return { error: error.message }
    }

    const resolvedRole = data.user ? await fetchUserRole(data.user.id) : null
    if (resolvedRole !== 'admin') {
      await supabase.auth.signOut()
      setSession(null)
      setRole(null)
      return {
        error: 'Access denied. This account does not have administrator privileges.',
      }
    }

    setSession(data.session)
    setRole(resolvedRole)
    return { error: null }
  }, [])

  const signOut = useCallback(async () => {
    if (supabase) {
      await supabase.auth.signOut()
    }
    setSession(null)
    setRole(null)
  }, [])

  const refreshRole = useCallback(async () => {
    await syncRole(session)
  }, [session, syncRole])

  return (
    <AuthContext.Provider
      value={{
        session,
        user: session?.user ?? null,
        role,
        isAdmin: Boolean(session?.user && role === 'admin'),
        loading,
        configured: isSupabaseConfigured,
        signIn,
        signOut,
        refreshRole,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) {
    throw new Error('useAuth must be used within AuthProvider')
  }
  return ctx
}
