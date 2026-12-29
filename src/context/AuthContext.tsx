import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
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

interface RoleCheckResult {
  role: AppRole | null
  error: string | null
}

const AuthContext = createContext<AuthContextValue | null>(null)

function formatRoleLookupError(code?: string, message?: string): string {
  if (code === '42P01' || code === 'PGRST205') {
    return 'Admin role table (public.user_roles) was not found. Run supabase/migrations/001_initial_schema.sql and 002_fix_admin_rbac.sql in your Supabase SQL Editor.'
  }
  if (code === 'PGRST202') {
    return 'Server-side role check function (public.is_admin) is missing. Run supabase/migrations/002_fix_admin_rbac.sql in your Supabase SQL Editor.'
  }
  if (code === '42P17') {
    return 'Row Level Security policy recursion detected on public.user_roles. Run supabase/migrations/002_fix_admin_rbac.sql to fix the policy safely without disabling RLS.'
  }
  if (code === '42501') {
    return 'Permission denied while verifying administrator role. Ensure supabase/migrations/002_fix_admin_rbac.sql has been executed in your Supabase SQL Editor.'
  }
  return message
    ? `Unable to verify administrator privileges: ${message}`
    : 'Unable to verify administrator privileges due to a Supabase configuration error.'
}

/**
 * Verifies the signed-in user's role securely on the server side via Supabase.
 *
 * Primary check: calls the SECURITY DEFINER RPC `public.is_admin()` which
 * evaluates `public.user_roles` using `auth.uid()` (matching every RLS policy).
 * Fallback check: queries the user's own row in `public.user_roles` when needed
 * to distinguish a missing admin role from a schema/RLS setup error.
 */
async function fetchUserRole(userId: string): Promise<RoleCheckResult> {
  if (!supabase) {
    return {
      role: null,
      error:
        'Supabase authentication is not configured yet. Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to your environment.',
    }
  }

  // 1. Primary server-side check matching database RLS policies
  const { data: isAdminRpc, error: rpcError } = await supabase.rpc('is_admin')
  if (!rpcError && isAdminRpc === true) {
    return { role: 'admin', error: null }
  }

  // 2. Query own role row to inspect viewer role or diagnose missing migration/RLS errors
  const { data: roleRow, error: tableError } = await supabase
    .from('user_roles')
    .select('role')
    .eq('user_id', userId)
    .maybeSingle()

  if (!tableError && roleRow) {
    return {
      role: roleRow.role === 'admin' ? 'admin' : 'viewer',
      error: null,
    }
  }

  // Surface actual schema/RLS/permission errors instead of misreporting them as unauthorized
  if (tableError) {
    return {
      role: null,
      error: formatRoleLookupError(tableError.code, tableError.message),
    }
  }

  if (rpcError && rpcError.code !== 'PGRST202') {
    return {
      role: null,
      error: formatRoleLookupError(rpcError.code, rpcError.message),
    }
  }

  return { role: null, error: null }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [role, setRole] = useState<AppRole | null>(null)
  const [loading, setLoading] = useState<boolean>(isSupabaseConfigured)

  // Prevents onAuthStateChange from racing with explicit signIn() verification
  const signInInProgressRef = useRef(false)
  const roleSyncTimerRef = useRef<number | null>(null)

  const syncRole = useCallback(async (nextSession: Session | null) => {
    if (!nextSession?.user) {
      setRole(null)
      return
    }
    const { role: resolvedRole } = await fetchUserRole(nextSession.user.id)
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

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!mounted) return

      // signIn() performs explicit role verification before establishing state
      if (signInInProgressRef.current) {
        return
      }

      if (roleSyncTimerRef.current !== null) {
        window.clearTimeout(roleSyncTimerRef.current)
      }

      if (!nextSession) {
        setSession(null)
        setRole(null)
        setLoading(false)
        return
      }

      setSession(nextSession)

      if (event === 'SIGNED_IN' || event === 'TOKEN_REFRESHED' || event === 'USER_UPDATED') {
        // Defer Supabase DB queries outside the auth callback to avoid lock contention
        setLoading(true)
        roleSyncTimerRef.current = window.setTimeout(() => {
          void syncRole(nextSession).finally(() => {
            if (mounted) setLoading(false)
          })
        }, 0)
      }
    })

    return () => {
      mounted = false
      if (roleSyncTimerRef.current !== null) {
        window.clearTimeout(roleSyncTimerRef.current)
      }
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

    signInInProgressRef.current = true
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail,
        password,
      })

      if (error) {
        return { error: error.message }
      }

      if (!data.user || !data.session) {
        return { error: 'Sign-in succeeded without a valid session. Please try again.' }
      }

      const { role: resolvedRole, error: roleError } = await fetchUserRole(data.user.id)

      if (roleError) {
        await supabase.auth.signOut()
        setSession(null)
        setRole(null)
        return { error: roleError }
      }

      if (resolvedRole !== 'admin') {
        await supabase.auth.signOut()
        setSession(null)
        setRole(null)
        return {
          error:
            'Access denied. This account does not have administrator privileges. Assign role = "admin" to this user in public.user_roles (see supabase/assign_admin.sql).',
        }
      }

      setSession(data.session)
      setRole('admin')
      return { error: null }
    } finally {
      signInInProgressRef.current = false
      setLoading(false)
    }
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
