import { useCallback, useEffect, useState } from 'react'
import { Navigate, Outlet, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { OnboardingPage } from '@/features/auth/pages/OnboardingPage'
import { remindCompleteProfile } from '@/lib/profile-completion'
import { useSession } from '@/lib/session/session'

const CREATE_EVENTS: Record<string, string> = {
  clients: 'hoko:new-client',
  bookings: 'hoko:new-booking',
  invoices: 'hoko:new-invoice',
  payments: 'hoko:record-payment',
}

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
  const { search } = useLocation()
  if (booting) return <BootScreen />
  if (!user) {
    const params = new URLSearchParams(search)
    const carry = params.get('verifyToken') || params.get('resetToken') ? search : ''
    return <Navigate to={`/login${carry}`} replace />
  }
  return <Outlet />
}

export function RequireBusiness() {
  const { booting, activeBusiness, role } = useSession()
  const location = useLocation()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const segment = location.pathname.split('/')[1] ?? ''
  const createEvent = CREATE_EVENTS[segment]
  const remind = useCallback(
    () => remindCompleteProfile(activeBusiness, role, navigate),
    [activeBusiness, role, navigate],
  )
  const state = location.state as { openNew?: string } | null
  const initialCreateEvent = createEvent && state?.openNew === createEvent ? state.openNew : null
  const [pendingCreate, setPendingCreate] = useState<string | null>(() =>
    initialCreateEvent ?? (searchParams.get('new') === '1' ? createEvent ?? null : null),
  )
  const [setupOpen, setSetupOpen] = useState(
    () => searchParams.get('new') === '1' || initialCreateEvent !== null,
  )

  const hasCreateIntent = searchParams.get('new') === '1' || initialCreateEvent !== null

  useEffect(() => {
    if (!createEvent) return
    const openSetup = () => {
      remind()
      setPendingCreate(createEvent)
      setSetupOpen(true)
    }
    window.addEventListener(createEvent, openSetup)
    return () => window.removeEventListener(createEvent, openSetup)
  }, [createEvent, remind])

  // Fires once when a create navigation lands, including after session boot.
  useEffect(() => {
    if (createEvent && hasCreateIntent && activeBusiness) remind()
  }, [createEvent, hasCreateIntent, activeBusiness?.id, remind, location.key])

  const completeSetup = () => {
    const event = pendingCreate
    setSetupOpen(false)
    setPendingCreate(null)
    if (event && !searchParams.get('new')) {
      navigate(`${location.pathname}${location.search}`, {
        replace: true,
        state: { openNew: event },
      })
    }
  }

  if (booting) return <BootScreen />
  if (!activeBusiness) {
    return (
      <>
        <section className="rounded-2xl border border-dashed border-border p-8">
          <h1 className="text-xl font-semibold">Set up your travel workspace</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Create an agency workspace before using this page.
          </p>
          <Button type="button" className="mt-4 rounded-xl" onClick={() => setSetupOpen(true)}>
            Set up agency
          </Button>
        </section>
        <OnboardingPage
          open={setupOpen}
          onOpenChange={setSetupOpen}
          onComplete={completeSetup}
        />
      </>
    )
  }
  return <Outlet />
}

export function RequireOwner() {
  const { booting, role } = useSession()
  if (booting) return <BootScreen />
  if (role !== 'OWNER') return <Navigate to="/dashboard" replace />
  return <Outlet />
}
