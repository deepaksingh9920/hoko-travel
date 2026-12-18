import { useQuery } from '@tanstack/react-query'
import { Skeleton } from '@/components/ui/skeleton'
import { Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { api } from '@/lib/api'
import { formatDate, formatIndianCount, formatPaiseWhole } from '@/lib/format'
import { queryKeys } from '@/lib/query-keys'
import type { SubscriptionStatus } from '@/lib/types/common'

const STATUS_LABELS: Record<SubscriptionStatus, string> = {
  TRIALING: 'Trial', ACTIVE: 'Active', GRACE: 'Grace period', TRIAL_EXPIRED: 'Trial expired', READ_ONLY: 'Read-only',
}
const PLAN_LABELS: Record<string, string> = { TRIAL_15D: 'Trial', CLOUD_MONTHLY: 'Cloud Monthly', CLOUD_ANNUAL: 'Cloud Annual' }
const KIND_LABELS: Record<string, string> = { LICENCE: 'Licence', CLOUD_PLAN: 'Cloud plan', RENEWAL: 'Renewal' }
const card = 'rounded-2xl border border-border bg-card px-6 py-6 max-[640px]:px-4 max-[640px]:py-4'

function planLabel(code: string): string {
  return PLAN_LABELS[code] ?? code.toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()).replaceAll('_', ' ')
}

export function SubscriptionPage() {
  const subscriptionQuery = useQuery({ queryKey: queryKeys.subscription.current(), queryFn: ({ signal }) => api.getSubscription({ signal }) })
  const purchasesQuery = useQuery({ queryKey: queryKeys.subscription.purchases(), queryFn: ({ signal }) => api.listPurchases({ signal }) })

  if (subscriptionQuery.isPending || purchasesQuery.isPending) {
    return (
      <div aria-busy="true" className="grid gap-3">
        <span className="sr-only">Loading subscription…</span>
        <Skeleton className="h-40 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" />
      </div>
    )
  }

  if (subscriptionQuery.error || purchasesQuery.error || !subscriptionQuery.data) {
    return (
      <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm font-medium text-destructive">
        <span>Couldn’t load your subscription. Please try again.</span>
        <Button type="button" variant="outline" size="sm" className="shrink-0 rounded-xl" onClick={() => { void subscriptionQuery.refetch(); void purchasesQuery.refetch() }}>Retry</Button>
      </div>
    )
  }

  const subscription = subscriptionQuery.data
  const purchases = purchasesQuery.data ?? []

  return (
    <div className="grid gap-3 [&>*]:min-w-0 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
      <section aria-label="Current plan" className={card}>
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Subscription</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">
              {subscription.planCode ? planLabel(subscription.planCode) : STATUS_LABELS[subscription.effectiveStatus]}
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Status {STATUS_LABELS[subscription.effectiveStatus]}
              {subscription.effectiveStatus === 'TRIALING' && ` · ${formatIndianCount(subscription.trialDaysRemaining)} days remaining`}
            </p>
          </div>
          <p className={`font-mono text-[11px] font-medium ${subscription.writeAllowed ? 'text-[var(--success)]' : 'text-destructive'}`}>
            {subscription.writeAllowed ? 'Writes enabled' : 'Read-only'}
          </p>
        </div>
        <p className="mt-5 text-sm text-muted-foreground">
          {subscription.writeAllowed
            ? 'You can create invoices and record payments on this workspace.'
            : 'This workspace is read-only until the subscription is renewed.'}
        </p>
        <p className="mt-3 text-sm text-muted-foreground">
          Renewals are activated by Hoko after payment confirmation. Contact Hoko support and quote your business name.
        </p>
      </section>

      <section aria-label="Plans" className={card}>
        <div className="border-b border-border pb-4">
          <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">Plans</p>
          <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Available plans</h2>
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          {subscription.plansCatalog.map((plan) => (
            <div key={plan.code} className="rounded-2xl border border-border p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-display text-lg font-bold tracking-tight">{planLabel(plan.code)}</p>
                {plan.billingCycleMonths >= 12 && <span className="shrink-0 rounded-xl bg-primary/10 px-2 py-0.5 font-mono text-[11px] font-bold uppercase text-primary">Best value</span>}
              </div>
              <p className="mt-1 font-mono text-2xl font-bold">
                {formatPaiseWhole(plan.pricePaise)}
                <span className="text-sm font-medium text-muted-foreground"> / {plan.billingCycleMonths === 1 ? 'month' : `${formatIndianCount(plan.billingCycleMonths)} months`}</span>
              </p>
              <ul className="mt-3 grid gap-1.5 text-sm text-muted-foreground">
                {plan.features.map((feature) => (
                  <li key={feature} className="flex items-center gap-2">
                    <Check aria-hidden="true" className="size-4 shrink-0 text-[var(--success)]" />
                    {feature}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section aria-label="Purchase history" className={`${card} xl:col-span-2`}>
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-border pb-4">
          <div>
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted-foreground">History</p>
            <h2 className="mt-2 font-display text-xl font-bold tracking-tight">Purchase history</h2>
          </div>
          <p className="font-mono text-[11px] text-muted-foreground">{formatIndianCount(purchases.length)} total</p>
        </div>
        {purchases.length === 0 ? (
          <p className="py-8 text-center text-sm text-muted-foreground">No purchases yet.</p>
        ) : (
          <ul className="mt-2 divide-y divide-border">
            {purchases.map((purchase) => (
              <li key={purchase.id} className="flex min-w-0 flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0">
                <span className="min-w-0 flex-1">
                  <span className="block font-mono font-bold">{purchase.ourInvoiceNumber ?? '—'}</span>
                  <span className="block text-xs text-muted-foreground">{KIND_LABELS[purchase.kind] ?? purchase.kind} · Paid {formatDate(purchase.paidAt)}</span>
                </span>
                <span className="font-mono font-semibold">{formatPaiseWhole(purchase.amount + purchase.gst)}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
