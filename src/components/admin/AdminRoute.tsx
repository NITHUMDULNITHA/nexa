import { Navigate, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import type { ReactNode } from 'react'

export function AdminRoute({ children }: { children: ReactNode }) {
  const { user, isAdmin, loading, configured } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="nexa-canvas-bg flex min-h-screen flex-col items-center justify-center gap-3 text-slate-300">
        <Loader2 className="h-6 w-6 animate-spin text-[#58b8ff]" />
        <p className="text-sm">Verifying administrator session...</p>
      </div>
    )
  }

  // Strictly require a real authenticated Supabase session with admin role.
  if (!configured || !user || !isAdmin) {
    return <Navigate to="/admin/login" state={{ from: location.pathname }} replace />
  }

  return <>{children}</>
}
