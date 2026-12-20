import { useQuery } from '@tanstack/react-query'
import { Skeleton } from '@/components/ui/skeleton'
import { Button } from '@/components/ui/button'
import { getDashboardView } from '@/features/dashboard/data/data'
import { queryKeys } from '@/lib/query-keys'
import { useSession } from '@/lib/session/session'
import { ActivityPanel } from '../components/ActivityPanel'
import { AgingPanel } from '../components/AgingPanel'
import { CollectPanel } from '../components/CollectPanel'
import { DeparturesPanel } from '../components/DeparturesPanel'
import { MoneyStrip } from '../components/MoneyStrip'
import { QuickActions } from '../components/QuickActions'
import { RadarPanel } from '../components/RadarPanel'
import { ReceivedPanel } from '../components/ReceivedPanel'

function DashboardSkeleton() {
  return (
    <div aria-busy="true" className="grid gap-5">
      <span className="sr-only">Loading counter…</span>
      <Skeleton className="h-36 rounded-2xl" />
      <div className="grid items-start gap-5 min-[981px]:grid-cols-[1.7fr_1fr]">
        <div className="grid gap-5">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-52 rounded-2xl" />
        </div>
        <div className="grid gap-5">
          <Skeleton className="h-56 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
      <Skeleton className="h-40 rounded-2xl" />
    </div>
  )
}

export function DashboardPage() {
  const { activeBusiness } = useSession()
  const { data: view, isPending, error, refetch } = useQuery({
    queryKey: queryKeys.dashboardView,
    queryFn: ({ signal }) => getDashboardView(signal),
    enabled: !!activeBusiness,
  })

  if (!activeBusiness) {
    return (
      <div className="grid gap-5">
        <section className="rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4">
          <h2 className="font-display text-xl font-bold tracking-tight">Your travel workspace is ready to set up</h2>
          <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
            Set up your agency before using bookings, clients, invoices, or payments.
          </p>
        </section>
      </div>
    )
  }

  if (isPending) return <DashboardSkeleton />

  if (error || !view) {
    return (
      <div
        role="alert"
        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive"
      >
        <span>Couldn’t load the counter. Please try again.</span>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => void refetch()}
          className="shrink-0 rounded-xl"
        >
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="dash-in grid gap-5">
      <MoneyStrip kpis={view.kpis} />
      <div className="grid items-start gap-5 min-[981px]:grid-cols-[1.7fr_1fr]">
        <div className="grid gap-5">
          <CollectPanel
            rows={view.collect}
            overdueCount={view.kpis.overdueCount}
            nextDue={(() => {
              const item = view.radar.find((r) => r.title.startsWith('Balance due'))
              return item ? { detailLabel: item.detail, bookingId: item.bookingId } : null
            })()}
          />
          <DeparturesPanel departures={view.departures} />
          <AgingPanel buckets={view.aging} />
          <ActivityPanel items={view.activity} />
        </div>
        <div className="grid gap-5">
          <QuickActions />
          <ReceivedPanel
            monthLabel={view.monthLabel}
            receivedMonthPaise={view.receivedMonthPaise}
            receivedCount={view.receivedCount}
            receivedRangeLabel={view.receivedRangeLabel}
            series={view.series}
            todayLabel={view.todayReceivedLabel}
            yesterdayLabel={view.yesterdayReceivedLabel}
            outstandingPaise={view.kpis.outstandingPaise}
          />
          <RadarPanel items={view.radar} />
        </div>
      </div>
    </div>
  )
}
