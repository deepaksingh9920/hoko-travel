import { Navigate, Outlet } from 'react-router-dom'
import { useSession } from '@/lib/session/session'

function BootScreen() {
  return (
    <div
      aria-busy="true"
      className="flex min-h-dvh items-center justify-center bg-background text-foreground"
    >
      <p className="text-sm text-muted-foreground">Loading Hoko Travel…</p>
    </div>
  )
}

/** Client-side route guards are UX navigation only; the server authorizes APIs. */
export function RequireAuth() {
  const { booting, user } = useSession()
  if (booting) return <BootScreen />
  if (!user) return <Navigate to="/login" replace />
  return <Outlet />
}

export function RequireBusiness() {
  const { booting, activeBusiness } = useSession()
  if (booting) return <BootScreen />
  if (!activeBusiness) return <Navigate to="/onboarding" replace />
  return <Outlet />
}

export function RequireOwner() {
  const { booting, role } = useSession()
  if (booting) return <BootScreen />
  if (role !== 'OWNER') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
