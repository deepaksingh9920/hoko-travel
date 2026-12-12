import { useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from '../components/ui/FeedbackStates';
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
    Promise.all([
      api.getDashboardSummary(),
      api.listInvoices({ page: 1, limit: 6, sortOrder: 'desc' }),
    ])
      .then(([dash, inv]) => {
        if (!active) return;
        setSummary(dash);
        setRecentInvoices(inv.items);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load dashboard data',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [refreshKey]);

  const handleRefresh = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <LoadingSkeleton rows={1} />
          <LoadingSkeleton rows={1} />
          <LoadingSkeleton rows={1} />
          <LoadingSkeleton rows={1} />
        </div>
        <LoadingSkeleton rows={4} />
      </div>
    );
  }

  if (error) {
    return <ErrorBanner message={error} onRetry={handleRefresh} />;
  }

  if (!summary) {
    return (
      <EmptyState
        title="No dashboard data yet"
        description="Start by adding clients, bookings, and invoices."
      />
    );
  }

  const upcomingBalanceTotal = summary.upcomingDeparturesWithBalanceDue.reduce(
    (s, d) => s + d.balanceDue,
    0,
  );

  return (
    <div className="animate-enter space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs text-muted">
            Live business-scoped financial &amp; travel metrics in{' '}
            <span className="num font-semibold text-text-2">
              {summary.currency}
            </span>
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="hk-btn hk-btn-sm hk-btn-outline"
        >
          Refresh Data
        </button>
      </div>

      {/* KPI Metric Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="hk-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-primary-soft text-primary">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <path d="M6 3h12M6 8h12M6 13l8.5 8M6 13h3a4 4 0 0 0 0-8" />
              </svg>
            </div>
            <span className="text-[11.5px] font-bold text-muted">Receivable</span>
          </div>
          <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
            Total Outstanding
          </p>
          <p className="num mt-1.5 font-display text-[26px] leading-[1.05] font-bold tracking-[-0.03em] text-text">
            {formatPaise(summary.totalOutstandingAmount)}
          </p>
        </div>

        <div className="hk-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-success-soft text-success">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <polyline points="20 6 9 17 4 12" />
              </svg>
            </div>
            <span className="text-[11.5px] font-bold text-success">Collected</span>
          </div>
          <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
            Received This Month
          </p>
          <p className="num mt-1.5 font-display text-[26px] leading-[1.05] font-bold tracking-[-0.03em] text-success">
            {formatPaise(summary.amountReceivedThisMonth)}
          </p>
        </div>

        <div className="hk-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-danger-soft text-danger">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="12" cy="12" r="9" />
                <line x1="12" y1="8" x2="12" y2="12" />
                <line x1="12" y1="16" x2="12.01" y2="16" />
              </svg>
            </div>
            <span className="text-[11.5px] font-bold text-danger">Action Needed</span>
          </div>
          <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
            Overdue Invoices
          </p>
          <p className="num mt-1.5 font-display text-[26px] leading-[1.05] font-bold tracking-[-0.03em] text-danger">
            {formatIndianCount(summary.overdueInvoicesCount)}
          </p>
        </div>

        <div className="hk-card p-6">
          <div className="flex items-center justify-between">
            <div className="flex h-[38px] w-[38px] items-center justify-center rounded-[11px] bg-warning-soft text-warning">
              <svg className="h-[18px] w-[18px]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9">
                <circle cx="12" cy="12" r="9" />
                <polyline points="12 7 12 12 15 15" />
              </svg>
            </div>
            <span className="num text-[11.5px] font-bold text-warning">
              {formatIndianCount(summary.upcomingDeparturesWithBalanceDue.length)} trips
            </span>
          </div>
          <p className="mt-4 text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
            Upcoming Trip Balance
          </p>
          <p className="num mt-1.5 font-display text-[26px] leading-[1.05] font-bold tracking-[-0.03em] text-warning">
            {formatPaise(upcomingBalanceTotal)}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overdue Invoices */}
        <section className="hk-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-extrabold text-text">
                Overdue Invoices ({summary.overdueInvoices.length})
              </h2>
              <p className="text-[11.5px] text-muted">
                Unpaid or partially paid beyond schedule
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('invoices')}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              View all →
            </button>
          </div>
          <div className="p-4">
            {summary.overdueInvoices.length === 0 ? (
              <p className="py-3 text-xs text-muted">No overdue invoices.</p>
            ) : (
              <div className="space-y-2">
                {summary.overdueInvoices.map((inv) => (
                  <button
                    key={inv.id}
                    type="button"
                    onClick={() => navigateTo('invoices', inv.id)}
                    className="flex w-full items-center justify-between rounded-[var(--radius-ctrl)] border border-border bg-danger-soft/50 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-danger-soft"
                  >
                    <div>
                      <p className="font-semibold text-text">
                        <span className="num">{inv.number}</span> ·{' '}
                        {inv.client.name}
                      </p>
                      <p className="text-muted">
                        {inv.booking.title} · Due {formatDate(inv.nextDueDate)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="num font-bold text-danger">
                        {formatPaise(inv.outstandingAmount)}
                      </p>
                      <PaymentStatusBadge status={inv.paymentStatus} />
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Upcoming Departures */}
        <section className="hk-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-extrabold text-text">
                Upcoming Departures ({summary.upcomingDepartures.length})
              </h2>
              <p className="text-[11.5px] text-muted">
                Scheduled trips and remaining dues
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('bookings')}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              View bookings →
            </button>
          </div>
          <div className="p-4">
            {summary.upcomingDepartures.length === 0 ? (
              <p className="py-3 text-xs text-muted">No upcoming departures.</p>
            ) : (
              <div className="space-y-2">
                {summary.upcomingDepartures.map((dep) => (
                  <button
                    key={dep.id}
                    type="button"
                    onClick={() => navigateTo('bookings', dep.id)}
                    className="flex w-full items-center justify-between rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-surface-2"
                  >
                    <div>
                      <p className="font-semibold text-text">
                        {dep.title} · {dep.client.name}
                      </p>
                      <p className="text-muted">
                        {dep.destination || 'TBD'} · Departs{' '}
                        {formatDate(dep.travelStart)}
                      </p>
                    </div>
                    <span
                      className={`num font-bold ${
                        dep.balanceDue > 0 ? 'text-warning' : 'text-success'
                      }`}
                    >
                      {dep.balanceDue > 0
                        ? `${formatPaise(dep.balanceDue)} due`
                        : 'Settled'}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        {/* Recent Invoices */}
        <section className="hk-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-extrabold text-text">
                Recent Invoices
              </h2>
              <p className="text-[11.5px] text-muted">
                Latest proforma &amp; tax invoices
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('invoices')}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              All invoices →
            </button>
          </div>
          <div className="divide-y divide-border px-5">
            {recentInvoices.length === 0 ? (
              <p className="py-6 text-xs text-muted">
                No invoices created yet.
              </p>
            ) : (
              recentInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => navigateTo('invoices', inv.id)}
                  className="flex w-full items-center justify-between py-3 text-left text-xs transition-colors hover:bg-surface-2/50"
                >
                  <div>
                    <p className="font-semibold text-text">
                      <span className="num">{inv.number}</span> ·{' '}
                      {inv.client?.name}
                    </p>
                    <p className="text-muted">
                      {inv.docType} · {formatDate(inv.invoiceDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="num font-bold text-text">
                      {formatPaise(inv.total)}
                    </p>
                    <PaymentStatusBadge
                      status={inv.paymentStatus}
                      cancelled={Boolean(inv.cancelledAt)}
                    />
                  </div>
                </button>
              ))
            )}
          </div>
        </section>

        {/* Recent Payments */}
        <section className="hk-card">
          <div className="flex items-center justify-between border-b border-border px-5 py-3.5">
            <div>
              <h2 className="text-[14px] font-extrabold text-text">
                Recent Payments
              </h2>
              <p className="text-[11.5px] text-muted">
                Latest issued receipts
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('payments')}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              All payments →
            </button>
          </div>
          <div className="divide-y divide-border px-5">
            {summary.recentPayments.length === 0 ? (
              <p className="py-6 text-xs text-muted">
                No payments recorded yet.
              </p>
            ) : (
              summary.recentPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between py-3 text-xs"
                >
                  <div>
                    <p className="font-semibold text-text">
                      <span className="num">{pay.receiptNumber}</span> ·{' '}
                      {pay.mode}
                    </p>
                    <p className="text-muted">
                      <span className="num">{pay.invoice?.number}</span> ·{' '}
                      {pay.invoice?.client?.name} ·{' '}
                      {formatDate(pay.paymentDate)}
                    </p>
                  </div>
                  <span className="num font-bold text-success">
                    {formatPaise(pay.amount)}
                  </span>
                </div>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
