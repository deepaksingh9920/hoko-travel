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
          err instanceof ApiError ? err.message : 'Failed to load report data',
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Reports</h1>
          <p className="text-xs text-slate-500">
            Business-scoped registers built from live `/invoices` and
            `/receipts` endpoints
          </p>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="no-print rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Print Report
        </button>
      </div>

      <div className="no-print rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
        <strong>Backend API Note:</strong> Dedicated server-side{' '}
        <code>/reports/*</code> and CSV/Excel export endpoints are not yet
        exposed by the V1 backend. Tables below reflect up to 100 latest
        business-scoped records from <code>/invoices</code> and{' '}
        <code>/receipts</code>.
      </div>

      {error && <ErrorBanner message={error} />}

      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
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
              className={`rounded-lg px-3 py-1.5 text-xs font-medium ${
                tab === key
                  ? 'bg-slate-900 text-white'
                  : 'bg-white text-slate-700 hover:bg-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap gap-2 text-xs">
          <input
            type="date"
            value={fromDate}
            onChange={(e) => setFromDate(e.target.value)}
            aria-label="From date"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
          <input
            type="date"
            value={toDate}
            onChange={(e) => setToDate(e.target.value)}
            aria-label="To date"
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search client or #..."
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5"
          />
        </div>
      </div>

      {loading ? (
        <LoadingSkeleton rows={5} />
      ) : tab === 'sales' ? (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Sales Register ({filteredInvoices.length})
          </h2>
          {filteredInvoices.length === 0 ? (
            <EmptyState
              title="No matching invoices"
              description="Adjust your date range or search query."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3">Date</th>
                    <th className="py-2 pr-3">Number</th>
                    <th className="py-2 pr-3">Type</th>
                    <th className="py-2 pr-3">Client</th>
                    <th className="py-2 pr-3 text-right">Total</th>
                    <th className="py-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredInvoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="py-2 pr-3">{formatDate(inv.invoiceDate)}</td>
                      <td className="py-2 pr-3 font-semibold">{inv.number}</td>
                      <td className="py-2 pr-3">{inv.docType}</td>
                      <td className="py-2 pr-3">{inv.client?.name}</td>
                      <td className="py-2 pr-3 text-right font-semibold">
                        {formatPaise(inv.total)}
                      </td>
                      <td className="py-2 text-right">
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
        <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="text-sm font-semibold text-slate-900">
            GST Summary (Active Tax Invoices: {activeTaxInvoices.length})
          </h2>
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <p className="text-slate-500">Taxable Value</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPaise(gstSummary.taxableSubtotal)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <p className="text-slate-500">CGST + SGST</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPaise(gstSummary.cgst + gstSummary.sgst)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <p className="text-slate-500">IGST</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPaise(gstSummary.igst)}
              </p>
            </div>
            <div className="rounded-lg bg-slate-50 p-3 text-xs">
              <p className="text-slate-500">Pass-Through / TCS</p>
              <p className="mt-1 text-base font-bold text-slate-900">
                {formatPaise(gstSummary.passThrough)} / {formatPaise(gstSummary.tcs)}
              </p>
            </div>
          </div>
        </section>
      ) : tab === 'receipts' ? (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Receipts Register ({filteredReceipts.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Date</th>
                  <th className="py-2 pr-3">Receipt #</th>
                  <th className="py-2 pr-3">Invoice</th>
                  <th className="py-2 pr-3">Client</th>
                  <th className="py-2 pr-3">Mode</th>
                  <th className="py-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredReceipts.map((r) => (
                  <tr key={r.id}>
                    <td className="py-2 pr-3">{formatDate(r.paymentDate)}</td>
                    <td className="py-2 pr-3 font-semibold">
                      {r.receiptNumber} {r.voidedAt ? '(VOID)' : ''}
                    </td>
                    <td className="py-2 pr-3">{r.invoice?.number}</td>
                    <td className="py-2 pr-3">{r.invoice?.client?.name}</td>
                    <td className="py-2 pr-3">{r.mode}</td>
                    <td className="py-2 text-right font-semibold">
                      {formatPaise(r.amount)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className="rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Outstanding Statement ({outstandingInvoices.length})
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 pr-3">Invoice #</th>
                  <th className="py-2 pr-3">Client</th>
                  <th className="py-2 pr-3">Next Due</th>
                  <th className="py-2 pr-3 text-right">Total</th>
                  <th className="py-2 pr-3 text-right">Paid</th>
                  <th className="py-2 text-right">Outstanding</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {outstandingInvoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-2 pr-3 font-semibold">{inv.number}</td>
                    <td className="py-2 pr-3">{inv.client?.name}</td>
                    <td className="py-2 pr-3">
                      {formatDate(inv.nextDueDate ?? inv.dueDate)}
                    </td>
                    <td className="py-2 pr-3 text-right">
                      {formatPaise(inv.total)}
                    </td>
                    <td className="py-2 pr-3 text-right">
                      {formatPaise(inv.paidAmount)}
                    </td>
                    <td className="py-2 text-right font-bold text-rose-700">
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
