import { useEffect, useState } from 'react';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
} from '../components/ui/FeedbackStates';
import { PaymentStatusBadge } from '../components/ui/StatusBadge';
import { ApiError, api } from '../lib/api';
import { formatDate, formatPaise } from '../lib/format';
import type { Invoice, Payment } from '../lib/types';

type ReportTab = 'sales' | 'gst' | 'receipts' | 'outstanding';

export function ReportsPage() {
  const [tab, setTab] = useState<ReportTab>('sales');
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [receipts, setReceipts] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listInvoices({ page: 1, limit: 100 }),
      api.listReceipts({ page: 1, limit: 100 }),
    ])
      .then(([invRes, recRes]) => {
        if (!active) return;
        setInvoices(invRes.items);
        setReceipts(recRes.items);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load report data',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const inRange = (iso: string) => {
    const day = iso.slice(0, 10);
    if (fromDate && day < fromDate) return false;
    if (toDate && day > toDate) return false;
    return true;
  };

  const q = search.trim().toLowerCase();
  const filteredInvoices = invoices.filter((inv) => {
    if (!inRange(inv.invoiceDate)) return false;
    if (!q) return true;
    return (
      inv.number.toLowerCase().includes(q) ||
      (inv.client?.name.toLowerCase().includes(q) ?? false)
    );
  });

  const filteredReceipts = receipts.filter((rec) => {
    if (!inRange(rec.paymentDate)) return false;
    if (!q) return true;
    return (
      rec.receiptNumber.toLowerCase().includes(q) ||
      (rec.invoice?.number.toLowerCase().includes(q) ?? false) ||
      (rec.invoice?.client?.name.toLowerCase().includes(q) ?? false)
    );
  });

  const activeTaxInvoices = filteredInvoices.filter(
    (i) => !i.cancelledAt && i.docType === 'TAX_INVOICE',
  );
  const outstandingInvoices = filteredInvoices.filter(
    (i) => !i.cancelledAt && i.outstandingAmount > 0,
  );

  const gstSummary = activeTaxInvoices.reduce(
    (acc, inv) => ({
      taxableSubtotal: acc.taxableSubtotal + inv.subtotal - inv.discountTotal,
      passThrough: acc.passThrough + inv.passThroughTotal,
      cgst: acc.cgst + inv.cgst,
      sgst: acc.sgst + inv.sgst,
      igst: acc.igst + inv.igst,
      tcs: acc.tcs + inv.tcs,
      total: acc.total + inv.total,
    }),
    {
      taxableSubtotal: 0,
      passThrough: 0,
      cgst: 0,
      sgst: 0,
      igst: 0,
      tcs: 0,
      total: 0,
    },
  );

  return (
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker mb-1.5">Billing & reports</p>
            <h2 className="page-title">Reports</h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">Sales, GST, receipts, and outstanding registers from live invoice and receipt data.</p>
          </div>
          <button type="button" onClick={() => window.print()} className="no-print hk-btn hk-btn-sm hk-btn-outline">Print report</button>
        </div>
      </section>

      <div className="no-print rounded-[var(--radius-ctrl)] border border-border bg-warning-soft px-4 py-2.5 text-xs text-warning">
        <strong>Backend API Note:</strong> Dedicated server-side{' '}
        <code className="num">/reports/*</code> and CSV/Excel export endpoints
        are not yet exposed by the V1 backend. Tables below reflect up to 100
        latest business-scoped records from{' '}
        <code className="num">/invoices</code> and{' '}
        <code className="num">/receipts</code>.
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex flex-wrap gap-1 rounded-[var(--radius-card)] border border-border bg-surface p-1">
          {(
            [
              ['sales', 'Sales Register'],
              ['gst', 'GST Summary'],
              ['receipts', 'Receipts Register'],
              ['outstanding', 'Outstanding Statement'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`rounded-[9px] px-3 py-1.5 text-xs transition-colors ${
                tab === key
                  ? 'bg-primary-soft font-bold text-primary'
                  : 'font-semibold text-muted hover:text-text'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="hk-input-sm num"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="hk-input-sm num"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client or #..."
            className="hk-input-sm"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : tab === 'sales' ? (
        <section className="hk-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-extrabold text-text">
              Sales Register ({filteredInvoices.length})
            </h2>
          </div>
          {filteredInvoices.length === 0 ? (
            <div className="p-4">
              <EmptyState
                title="No matching invoices"
                description="Adjust your date range or search query."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-2/50">
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                      Date
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                      Number
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                      Type
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                      Client
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                      Total
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {filteredInvoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                        {formatDate(inv.invoiceDate)}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[13px] font-semibold text-text">
                        {inv.number}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                        {inv.docType}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                        {inv.client?.name}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-right text-[13px] font-bold text-text">
                        {formatPaise(inv.total)}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-right">
                        <PaymentStatusBadge
                          status={inv.paymentStatus}
                          cancelled={Boolean(inv.cancelledAt)}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      ) : tab === 'gst' ? (
        <section className="hk-card p-6">
          <h2 className="mb-4 text-[14px] font-extrabold text-text">
            GST Summary (Active Tax Invoices: {activeTaxInvoices.length})
          </h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
                Taxable Value
              </p>
              <p className="num mt-1.5 font-display text-xl font-bold text-text">
                {formatPaise(gstSummary.taxableSubtotal)}
              </p>
            </div>
            <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
                CGST + SGST
              </p>
              <p className="num mt-1.5 font-display text-xl font-bold text-text">
                {formatPaise(gstSummary.cgst + gstSummary.sgst)}
              </p>
            </div>
            <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
                IGST
              </p>
              <p className="num mt-1.5 font-display text-xl font-bold text-text">
                {formatPaise(gstSummary.igst)}
              </p>
            </div>
            <div className="rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-4">
              <p className="text-[11px] font-extrabold uppercase tracking-[0.1em] text-muted">
                Pass-Through / TCS
              </p>
              <p className="num mt-1.5 font-display text-xl font-bold text-text">
                {formatPaise(gstSummary.passThrough)} /{' '}
                {formatPaise(gstSummary.tcs)}
              </p>
            </div>
          </div>
        </section>
      ) : tab === 'receipts' ? (
        <section className="hk-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-extrabold text-text">
              Receipts Register ({filteredReceipts.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-2/50">
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Date
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Receipt #
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Invoice
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Client
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Mode
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Amount
                  </th>
                </tr>
              </thead>
              <tbody>
                {filteredReceipts.map((r) => (
                  <tr
                    key={r.id}
                    className="transition-colors hover:bg-surface-2"
                  >
                    <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                      {formatDate(r.paymentDate)}
                    </td>
                    <td className="num border-t border-border px-4 py-[15px] text-[13px] font-semibold text-text">
                      {r.receiptNumber} {r.voidedAt ? '(VOID)' : ''}
                    </td>
                    <td className="num border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                      {r.invoice?.number}
                    </td>
                    <td className="border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                      {r.invoice?.client?.name}
                    </td>
                    <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                      {r.mode}
                    </td>
                    <td className="num border-t border-border px-4 py-[15px] text-right text-[13px] font-bold text-text">
                      {formatPaise(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="hk-card">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="text-[14px] font-extrabold text-text">
              Outstanding Statement ({outstandingInvoices.length})
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="bg-surface-2/50">
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Invoice #
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Client
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Next Due
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Total
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Paid
                  </th>
                  <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                    Outstanding
                  </th>
                </tr>
              </thead>
              <tbody>
                {outstandingInvoices.map((inv) => (
                  <tr
                    key={inv.id}
                    className="transition-colors hover:bg-surface-2"
                  >
                    <td className="num border-t border-border px-4 py-[15px] text-[13px] font-semibold text-text">
                      {inv.number}
                    </td>
                    <td className="border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                      {inv.client?.name}
                    </td>
                    <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                      {formatDate(inv.nextDueDate ?? inv.dueDate)}
                    </td>
                    <td className="num border-t border-border px-4 py-[15px] text-right text-[13px]">
                      {formatPaise(inv.total)}
                    </td>
                    <td className="num border-t border-border px-4 py-[15px] text-right text-[13px]">
                      {formatPaise(inv.paidAmount)}
                    </td>
                    <td className="num border-t border-border px-4 py-[15px] text-right text-[13px] font-bold text-danger">
                      {formatPaise(inv.outstandingAmount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
