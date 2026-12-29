import { useEffect, useRef } from 'react'
import { Link, Outlet, useSearchParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { ApiError, api } from '@/lib/api'
import { queryKeys } from '@/lib/query-keys'
import { useSession } from '@/lib/session/session'
import { BottomBar } from './BottomBar'
import { Rail } from './Rail'
import { TopBar } from './TopBar'

const bannerCls =
  'flex items-start justify-between gap-3 rounded-2xl border px-4 py-3 text-sm font-medium'

export function AppShell() {
  const {
    activeBusiness,
    subscription,
    subscriptionLoading,
    subscriptionError,
    writeAllowed,
    role,
    notice,
    clearNotice,
    refreshMe,
    refreshSubscription,
  } = useSession()
  const [searchParams, setSearchParams] = useSearchParams()
  const verifyHandled = useRef(false)

  useEffect(() => {
    const token = searchParams.get('verifyToken')
    if (!token || verifyHandled.current) return
    verifyHandled.current = true
    const next = new URLSearchParams(searchParams)
    next.delete('verifyToken')
    setSearchParams(next, { replace: true })
    api
      .confirmEmailVerification(token)
      .then(async () => {
        await refreshMe()
        toast.success('Email address verified.')
      })
      .catch((err: unknown) => {
        toast.error(err instanceof ApiError ? err.message : 'Email verification failed.')
      })
  }, [searchParams, setSearchParams, refreshMe])

  const { data: summary } = useQuery({
    queryKey: queryKeys.dashboard,
    queryFn: ({ signal }) => api.getDashboardSummary({ signal }),
    enabled: !!activeBusiness,
  })
  const badges = {
    bookings: summary?.upcomingDeparturesWithBalanceDue?.length ?? 0,
    invoices: summary?.overdueInvoicesCount ?? 0,
  }

  const showReadonly = !!subscription && !writeAllowed && !subscriptionLoading && !subscriptionError

  return (
    <div className="flex min-h-dvh bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-primary-foreground"
      >
        Skip to content
      </a>
      <Rail badges={badges} />
      <div className="flex min-w-0 flex-1 flex-col">
        <TopBar />

        {(notice || subscriptionError || showReadonly) && (
          <div className="no-print space-y-3 px-4 pt-3 min-[821px]:px-6">
            {notice && (
              <div
                role="alert"
                className={`${bannerCls} border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300`}
              >
                <span>{notice}</span>
                <button
                  type="button"
                  aria-label="Dismiss notice"
                  onClick={clearNotice}
                  className="shrink-0 font-bold"
                >
                  ×
                </button>
              </div>
            )}
            {subscriptionError && (
              <div
                role="alert"
                className={`${bannerCls} border-destructive/30 bg-destructive/10 text-destructive`}
              >
                <span>Subscription status couldn’t load — this workspace is read-only for now.</span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => void refreshSubscription()}
                  className="shrink-0 rounded-xl"
                >
                  Retry
                </Button>
              </div>
            )}
            {showReadonly && (
              <div
                role="alert"
                className={`${bannerCls} border-amber-600/30 bg-amber-500/10 text-amber-800 dark:text-amber-300`}
              >
                <span>
                  Read-only workspace — this subscription is not active.{' '}
                  {role === 'OWNER' ? (
                    <Link to="/subscription" className="font-bold underline underline-offset-2">
                      View subscription
                    </Link>
                  ) : (
                    'Ask your owner to renew.'
                  )}
                </span>
              </div>
            )}
          </div>
        )}

        <main id="main-content" tabIndex={-1} className="w-full flex-1 px-4 pb-28 pt-4 focus:outline-none min-[821px]:px-6 min-[821px]:pb-6 min-[821px]:pt-5">
          <Outlet />
        </main>
      </div>
      <BottomBar badges={badges} />
    </div>
  )
}
