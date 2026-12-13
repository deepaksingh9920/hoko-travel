import { useEffect, useState } from 'react';
import { EmptyState, ErrorBanner, LoadingSkeleton } from '../components/ui/FeedbackStates';
import { PaymentStatusBadge } from '../components/ui/StatusBadge';
import { ApiError, api } from '../lib/api';
import { formatDate, formatIndianCount, formatPaise } from '../lib/format';
import { navigateTo } from '../lib/router';
import type { DashboardSummary, Invoice } from '../lib/types';

export function DashboardPage() {
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    Promise.all([api.getDashboardSummary(), api.listInvoices({ page: 1, limit: 6, sortOrder: 'desc' })])
      .then(([dash, inv]) => { if (!active) return; setSummary(dash); setRecentInvoices(inv.items); setError(null); })
      .catch((err: unknown) => { if (!active) return; setError(err instanceof ApiError ? err.message : 'Failed to load dashboard data'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [refreshKey]);

  const handleRefresh = () => { setLoading(true); setError(null); setRefreshKey((k) => k + 1); };

  if (loading) return (
    <div className="space-y-5">
      <div className="hk-card p-6"><div className="skeleton-shimmer h-8 w-64 rounded-lg" /><div className="mt-3 skeleton-shimmer h-4 w-96 max-w-full rounded-lg" /></div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[0,1,2,3].map(i => <div key={i} className="hk-card p-5"><div className="skeleton-shimmer h-10 w-10 rounded-xl" /><div className="mt-4 skeleton-shimmer h-3 w-28 rounded" /><div className="mt-3 skeleton-shimmer h-8 w-36 rounded" /></div>)}</div>
      <LoadingSkeleton rows={4} />
    </div>
  );
  if (error) return <ErrorBanner message={error} onRetry={handleRefresh} />;
  if (!summary) return <EmptyState title="No dashboard data yet" description="Start by adding clients, bookings, and invoices." />;

  const upcomingBalanceTotal = summary.upcomingDeparturesWithBalanceDue.reduce((s, d) => s + d.balanceDue, 0);
  const collected = summary.amountReceivedThisMonth;
  const outstanding = summary.totalOutstandingAmount;
  const totalFlow = collected + outstanding;
  const collectedPct = totalFlow > 0 ? Math.max(6, Math.round((collected / totalFlow) * 100)) : 50;
  const today = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  return (
    <div className="animate-enter space-y-6">
      <section className="page-hero p-6 sm:p-7">
        <div className="relative z-10 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="section-kicker mb-2">Agency overview</p>
            <h2 className="page-title">Your business at a glance</h2>
            <p className="mt-2 max-w-2xl text-[13px] leading-6 text-muted">Track collections, overdue invoices, and upcoming departures. All figures in <span className="num font-semibold text-text-2">{summary.currency}</span>.</p>
            <p className="mt-3 text-[11px] font-semibold text-faint">{today}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => navigateTo('invoices')} className="hk-btn hk-btn-sm hk-btn-primary">View invoices</button>
            <button type="button" onClick={handleRefresh} className="hk-btn hk-btn-sm hk-btn-outline">Refresh</button>
          </div>
        </div>
      </section>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          { label:'Total outstanding', value:formatPaise(summary.totalOutstandingAmount), note:'Across all unpaid invoices', tone:'text-text', iconBg:'bg-primary-soft text-primary', badge:'Receivable', badgeTone:'bg-surface-2 text-muted', to:'invoices' as const, icon:<path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a4 4 0 0 0 0-8" /> },
          { label:'Received this month', value:formatPaise(summary.amountReceivedThisMonth), note:'Payments recorded this month', tone:'text-success', iconBg:'bg-success-soft text-success', badge:'This month', badgeTone:'bg-success-soft text-success', to:'payments' as const, icon:<polyline points="20 6 9 17 4 12" /> },
          { label:'Overdue invoices', value:formatIndianCount(summary.overdueInvoicesCount), note:'Past due date, still unpaid', tone:'text-danger', iconBg:'bg-danger-soft text-danger', badge:'Action needed', badgeTone:'bg-danger-soft text-danger', to:'invoices' as const, icon:<><circle cx="12" cy="12" r="9" /><line x1="12" y1="8" x2="12" y2="12" /><line x1="12" y1="16" x2="12.01" y2="16" /></> },
          { label:'Upcoming trip balance', value:formatPaise(upcomingBalanceTotal), note:'Due on trips departing soon', tone:'text-warning', iconBg:'bg-warning-soft text-warning', badge:`${formatIndianCount(summary.upcomingDeparturesWithBalanceDue.length)} trips`, badgeTone:'bg-warning-soft text-warning', to:'bookings' as const, icon:<><circle cx="12" cy="12" r="9" /><polyline points="12 7 12 12 15 15" /></> },
        ].map((card) => (
          <button key={card.label} type="button" onClick={() => navigateTo(card.to)} className="stat-card p-5 text-left">
            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconBg}`}><svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">{card.icon}</svg></div>
              <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${card.badgeTone}`}>{card.badge}</span>
            </div>
            <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">{card.label}</p>
            <p className={`num mt-1.5 font-display text-[28px] leading-none font-extrabold tracking-[-0.03em] ${card.tone}`}>{card.value}</p>
            <p className="mt-2 text-[11px] text-faint">{card.note}</p>
          </button>
        ))}
      </div>

      <section className="hk-card p-5 sm:p-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><p className="section-kicker mb-1.5">Collections snapshot</p><h3 className="font-display text-[16px] font-bold tracking-[-0.01em] text-text">Received vs outstanding</h3></div>
          <p className="text-[11px] text-muted">Based on this month's receipts and current outstanding</p>
        </div>
        <div className="mt-4 flex h-3 w-full overflow-hidden rounded-full bg-surface-3">
          <div className="h-full rounded-full bg-success" style={{ width: `${collectedPct}%` }} />
          <div className="h-full bg-primary/70" style={{ width: `${100 - collectedPct}%` }} />
        </div>
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-2 text-[11.5px]">
          <span className="inline-flex items-center gap-2 text-muted"><span className="h-2.5 w-2.5 rounded-full bg-success" />Received <span className="num font-semibold text-text">{formatPaise(collected)}</span></span>
          <span className="inline-flex items-center gap-2 text-muted"><span className="h-2.5 w-2.5 rounded-full bg-primary/70" />Outstanding <span className="num font-semibold text-text">{formatPaise(outstanding)}</span></span>
        </div>
      </section>

      <div className="grid gap-6 xl:grid-cols-2">
        <section className="hk-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div><p className="section-kicker mb-1">Needs attention</p><h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-text">Overdue invoices <span className="text-muted">({summary.overdueInvoices.length})</span></h2></div>
            <button type="button" onClick={() => navigateTo('invoices')} className="hk-btn hk-btn-sm hk-btn-ghost">View all</button>
          </div>
          <div className="p-4">
            {summary.overdueInvoices.length === 0 ? (
              <div className="rounded-[var(--radius-ctrl)] border border-dashed border-border bg-surface-2/50 px-4 py-8 text-center"><p className="text-sm font-semibold text-text">No overdue invoices</p><p className="mt-1 text-xs text-muted">Collections are on track.</p></div>
            ) : (
              <div className="space-y-2.5">
                {summary.overdueInvoices.map((inv) => (
                  <button key={inv.id} type="button" onClick={() => navigateTo('invoices', inv.id)} className="group flex w-full items-center justify-between gap-3 rounded-[14px] border border-danger/10 bg-danger-soft/40 px-4 py-3 text-left transition-all hover:border-danger/20 hover:bg-danger-soft/70">
                    <div className="min-w-0"><p className="truncate text-[13px] font-semibold text-text"><span className="num">{inv.number}</span> <span className="text-faint">·</span> {inv.client.name}</p><p className="mt-0.5 truncate text-[11px] text-muted">{inv.booking.title} · Due {formatDate(inv.nextDueDate)}</p></div>
                    <div className="shrink-0 text-right"><p className="num text-[13px] font-extrabold text-danger">{formatPaise(inv.outstandingAmount)}</p><div className="mt-1 flex justify-end"><PaymentStatusBadge status={inv.paymentStatus} /></div></div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <section className="hk-card">
          <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div><p className="section-kicker mb-1">Upcoming</p><h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-text">Departures with balance <span className="text-muted">({summary.upcomingDeparturesWithBalanceDue.length})</span></h2></div>
            <button type="button" onClick={() => navigateTo('bookings')} className="hk-btn hk-btn-sm hk-btn-ghost">View bookings</button>
          </div>
          <div className="p-4">
            {summary.upcomingDeparturesWithBalanceDue.length === 0 ? (
              <div className="rounded-[var(--radius-ctrl)] border border-dashed border-border bg-surface-2/50 px-4 py-8 text-center"><p className="text-sm font-semibold text-text">No upcoming balances</p><p className="mt-1 text-xs text-muted">Upcoming trips are fully collected.</p></div>
            ) : (
              <div className="space-y-2.5">
                {summary.upcomingDeparturesWithBalanceDue.map((d) => (
                  <button key={d.id} type="button" onClick={() => navigateTo('bookings', d.id)} className="group flex w-full items-center justify-between gap-3 rounded-[14px] border border-border bg-surface-2/40 px-4 py-3 text-left transition-all hover:border-border-strong hover:bg-surface-2">
                    <div className="min-w-0"><p className="truncate text-[13px] font-semibold text-text">{d.title} <span className="text-faint">·</span> {d.client.name}</p><p className="mt-0.5 truncate text-[11px] text-muted">{d.destination || 'Destination TBD'} · {formatDate(d.travelStart)}</p></div>
                    <div className="shrink-0 text-right"><p className="num text-[13px] font-extrabold text-warning">{formatPaise(d.balanceDue)}</p><p className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.06em] text-muted">balance due</p></div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      </div>

      <section className="hk-card">
        <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
          <div><p className="section-kicker mb-1">Recent activity</p><h2 className="text-[15px] font-extrabold tracking-[-0.01em] text-text">Latest invoices</h2></div>
          <button type="button" onClick={() => navigateTo('invoices')} className="hk-btn hk-btn-sm hk-btn-ghost">Open invoices</button>
        </div>
        {recentInvoices.length === 0 ? (
          <div className="p-6"><EmptyState title="No invoices yet" description="Create your first invoice to start tracking collections." action={<button type="button" onClick={() => navigateTo('invoices')} className="hk-btn hk-btn-sm hk-btn-primary">Go to invoices</button>} /></div>
        ) : (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Invoice</th><th>Client</th><th>Date</th><th>Total</th><th>Outstanding</th><th>Status</th></tr></thead>
              <tbody>
                {recentInvoices.map((inv) => (
                  <tr key={inv.id} className="cursor-pointer" onClick={() => navigateTo('invoices', inv.id)}>
                    <td className="num font-semibold text-text">{inv.number}</td>
                    <td className="text-text">{inv.client?.name ?? '—'}</td>
                    <td className="num">{formatDate(inv.invoiceDate)}</td>
                    <td className="num font-medium text-text">{formatPaise(inv.total)}</td>
                    <td className={`num font-semibold ${inv.outstandingAmount > 0 ? 'text-warning' : 'text-success'}`}>{formatPaise(inv.outstandingAmount)}</td>
                    <td><PaymentStatusBadge status={inv.paymentStatus} cancelled={Boolean(inv.cancelledAt)} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
