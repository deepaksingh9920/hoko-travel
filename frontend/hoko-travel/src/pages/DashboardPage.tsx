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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Dashboard</h1>
          <p className="text-xs text-slate-500">
            Live business-scoped financial & travel metrics in INR
          </p>
        </div>
        <button
          type="button"
          onClick={handleRefresh}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Refresh Data
        </button>
      </div>

      {/* Financial Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Total Outstanding
          </p>
          <p className="mt-1 text-2xl font-bold text-slate-900">
            {formatPaise(summary.totalOutstandingAmount)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Received This Month
          </p>
          <p className="mt-1 text-2xl font-bold text-emerald-700">
            {formatPaise(summary.amountReceivedThisMonth)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">Overdue Invoices</p>
          <p className="mt-1 text-2xl font-bold text-rose-700">
            {formatIndianCount(summary.overdueInvoicesCount)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <p className="text-xs font-medium text-slate-500">
            Upcoming Departures Balance
          </p>
          <p className="mt-1 text-2xl font-bold text-amber-700">
            {formatPaise(upcomingBalanceTotal)}
          </p>
          <p className="mt-0.5 text-[11px] text-slate-500">
            Across {formatIndianCount(summary.upcomingDeparturesWithBalanceDue.length)}{' '}
            departures
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Overdue Invoices */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Overdue Invoices ({summary.overdueInvoices.length})
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('invoices')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View all →
            </button>
          </div>
          {summary.overdueInvoices.length === 0 ? (
            <p className="text-xs text-slate-500">No overdue invoices.</p>
          ) : (
            <div className="space-y-2">
              {summary.overdueInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => navigateTo('invoices', inv.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-rose-100 bg-rose-50/40 px-3 py-2 text-left text-xs hover:bg-rose-50"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {inv.number} · {inv.client.name}
                    </p>
                    <p className="text-slate-600">
                      {inv.booking.title} · Due {formatDate(inv.nextDueDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-rose-700">
                      {formatPaise(inv.outstandingAmount)}
                    </p>
                    <PaymentStatusBadge status={inv.paymentStatus} />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Upcoming Departures */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Upcoming Departures ({summary.upcomingDepartures.length})
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('bookings')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              View bookings →
            </button>
          </div>
          {summary.upcomingDepartures.length === 0 ? (
            <p className="text-xs text-slate-500">No upcoming departures.</p>
          ) : (
            <div className="space-y-2">
              {summary.upcomingDepartures.map((dep) => (
                <button
                  key={dep.id}
                  type="button"
                  onClick={() => navigateTo('bookings', dep.id)}
                  className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {dep.title} · {dep.client.name}
                    </p>
                    <p className="text-slate-500">
                      {dep.destination || 'TBD'} · Departs{' '}
                      {formatDate(dep.travelStart)}
                    </p>
                  </div>
                  <span
                    className={`font-semibold ${
                      dep.balanceDue > 0 ? 'text-amber-700' : 'text-emerald-700'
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
        </section>

        {/* Recent Invoices */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Invoices
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('invoices')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              All invoices →
            </button>
          </div>
          {recentInvoices.length === 0 ? (
            <p className="text-xs text-slate-500">No invoices created yet.</p>
          ) : (
            <div className="space-y-2">
              {recentInvoices.map((inv) => (
                <button
                  key={inv.id}
                  type="button"
                  onClick={() => navigateTo('invoices', inv.id)}
                  className="flex w-full items-center justify-between border-b border-slate-100 pb-2 text-left text-xs last:border-0"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {inv.number} · {inv.client?.name}
                    </p>
                    <p className="text-slate-500">
                      {inv.docType} · {formatDate(inv.invoiceDate)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-slate-900">
                      {formatPaise(inv.total)}
                    </p>
                    <PaymentStatusBadge
                      status={inv.paymentStatus}
                      cancelled={Boolean(inv.cancelledAt)}
                    />
                  </div>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Recent Payments */}
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent Payments
            </h2>
            <button
              type="button"
              onClick={() => navigateTo('payments')}
              className="text-xs font-medium text-slate-600 hover:text-slate-900"
            >
              All payments →
            </button>
          </div>
          {summary.recentPayments.length === 0 ? (
            <p className="text-xs text-slate-500">No payments recorded yet.</p>
          ) : (
            <div className="space-y-2">
              {summary.recentPayments.map((pay) => (
                <div
                  key={pay.id}
                  className="flex items-center justify-between border-b border-slate-100 pb-2 text-xs last:border-0"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {pay.receiptNumber} · {pay.mode}
                    </p>
                    <p className="text-slate-500">
                      {pay.invoice?.number} · {pay.invoice?.client?.name} ·{' '}
                      {formatDate(pay.paymentDate)}
                    </p>
                  </div>
                  <span className="font-semibold text-emerald-700">
                    {formatPaise(pay.amount)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
