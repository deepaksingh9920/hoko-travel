import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PaginationBar,
} from '../components/ui/FeedbackStates';
import { ApiError, api } from '../lib/api';
import {
  formatDate,
  formatPaise,
  paiseToRupeeInput,
  parseRupeesToPaise,
} from '../lib/format';
import { navigateTo } from '../lib/router';
import type {
  Invoice,
  Payment,
  PaymentMode,
  ReceiptDetail,
} from '../lib/types';

interface PaymentsPageProps {
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function PaymentsPage({ writeAllowed, onNotify }: PaymentsPageProps) {
  const [receipts, setReceipts] = useState<Payment[]>([]);
  const [openInvoices, setOpenInvoices] = useState<Invoice[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Record payment form
  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [paymentDate, setPaymentDate] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [recording, setRecording] = useState(false);

  // Receipt detail modal
  const [receiptDetail, setReceiptDetail] = useState<ReceiptDetail | null>(
    null,
  );
  const [voidTarget, setVoidTarget] = useState<Payment | null>(null);
  const [voiding, setVoiding] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listReceipts({ page, limit: 15, search: appliedSearch }),
      api.listInvoices({ page: 1, limit: 100 }),
    ])
      .then(([rRes, invRes]) => {
        if (!active) return;
        setReceipts(rRes.items);
        setTotalPages(rRes.meta.totalPages);
        setTotal(rRes.meta.total);
        const payable = invRes.items.filter(
          (i) => !i.cancelledAt && i.outstandingAmount > 0,
        );
        setOpenInvoices(payable);
        setSelectedInvoiceId((prev) => {
          const valid = payable.some((i) => i.id === prev);
          const nextId = valid ? prev : payable[0]?.id ?? '';
          const nextInv = payable.find((i) => i.id === nextId);
          if (nextInv) {
            setAmountRupees((cur) =>
              cur || paiseToRupeeInput(nextInv.outstandingAmount),
            );
          }
          return nextId;
        });
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load payments',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedSearch, refreshTick]);

  const selectedInvoice = openInvoices.find((i) => i.id === selectedInvoiceId);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInvoice) return;

    const amountPaise = parseRupeesToPaise(amountRupees);
    if (Number.isNaN(amountPaise) || amountPaise <= 0) {
      onNotify('error', 'Amount must be greater than zero.');
      return;
    }
    if (amountPaise > selectedInvoice.outstandingAmount) {
      onNotify(
        'error',
        `Overpayment blocked: outstanding balance is ${formatPaise(selectedInvoice.outstandingAmount)}.`,
      );
      return;
    }

    setRecording(true);
    try {
      const res = await api.recordPayment(selectedInvoice.id, {
        amount: amountPaise,
        mode,
        ...(paymentDate ? { paymentDate } : {}),
        ...(reference.trim() ? { reference: reference.trim() } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
        idempotencyKey: `hoko-pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setReference('');
      setNote('');
      setAmountRupees('');
      onNotify('success', `Receipt ${res.payment.receiptNumber} issued.`);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to record payment',
      );
    } finally {
      setRecording(false);
    }
  };

  const openReceipt = async (paymentId: string) => {
    try {
      const detail = await api.getReceipt(paymentId);
      setReceiptDetail(detail);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to load receipt',
      );
    }
  };

  const confirmVoid = async () => {
    if (!voidTarget) return;
    setVoiding(true);
    try {
      await api.voidPayment(voidTarget.id, 'Voided from Payments console');
      onNotify('success', `Payment ${voidTarget.receiptNumber} voided.`);
      setVoidTarget(null);
      setReceiptDetail(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to void payment',
      );
    } finally {
      setVoiding(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900">
          Payments & Receipts
        </h1>
        <p className="text-xs text-slate-500">
          Record advance, partial, or balance payments and view official
          numbered receipts (`RCP/...`)
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      {/* Record Payment Card */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 text-sm font-semibold text-slate-900">
          Record Payment
        </h2>
        {openInvoices.length === 0 ? (
          <p className="text-xs text-slate-500">
            No unpaid or partially paid invoices awaiting collection.
          </p>
        ) : (
          <form
            onSubmit={handleRecordPayment}
            className="grid gap-3 sm:grid-cols-6"
          >
            <div className="sm:col-span-2">
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Invoice *
              </label>
              <select
                required
                disabled={!writeAllowed}
                value={selectedInvoiceId}
                onChange={(e) => {
                  const id = e.target.value;
                  setSelectedInvoiceId(id);
                  const inv = openInvoices.find((i) => i.id === id);
                  if (inv) {
                    setAmountRupees(paiseToRupeeInput(inv.outstandingAmount));
                  }
                }}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                {openInvoices.map((inv) => (
                  <option key={inv.id} value={inv.id}>
                    {inv.number} · {inv.client?.name} (Due{' '}
                    {formatPaise(inv.outstandingAmount)})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Amount (INR) *
              </label>
              <input
                type="text"
                required
                disabled={!writeAllowed}
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Mode *
              </label>
              <select
                disabled={!writeAllowed}
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              >
                <option value="UPI">UPI</option>
                <option value="BANK">BANK</option>
                <option value="CASH">CASH</option>
                <option value="CARD">CARD</option>
                <option value="CHEQUE">CHEQUE</option>
                <option value="OTHER">OTHER</option>
              </select>
            </div>
            <div>
              <label className="mb-1 block text-[11px] font-medium text-slate-600">
                Payment Date
              </label>
              <input
                type="date"
                disabled={!writeAllowed}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-2.5 py-2 text-xs"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={recording || !writeAllowed}
                className="w-full rounded-lg bg-emerald-700 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {recording ? 'Saving...' : 'Issue Receipt'}
              </button>
            </div>
            <input
              type="text"
              disabled={!writeAllowed}
              value={reference}
              onChange={(e) => setReference(e.target.value)}
              placeholder="Transaction Reference / UTR"
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-3"
            />
            <input
              type="text"
              disabled={!writeAllowed}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (e.g. Balance settlement)"
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs sm:col-span-3"
            />
          </form>
        )}
      </section>

      {/* Receipt Printable Detail */}
      {receiptDetail && (
        <article className="print-container rounded-2xl border border-emerald-300 bg-white p-6 shadow-xs">
          <div className="mb-4 flex items-start justify-between border-b border-slate-200 pb-3">
            <div>
              <p className="text-xs font-semibold uppercase text-emerald-700">
                Payment Receipt
              </p>
              <h2 className="text-lg font-bold text-slate-900">
                {receiptDetail.receiptNumber}
              </h2>
              {receiptDetail.voidedAt && (
                <span className="mt-1 inline-block rounded bg-rose-100 px-2 py-0.5 text-xs font-semibold text-rose-800">
                  VOIDED ON {formatDate(receiptDetail.voidedAt)}
                </span>
              )}
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptDetail(null)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid gap-4 text-xs sm:grid-cols-3">
            <div>
              <p className="font-semibold text-slate-500">Issued By</p>
              <p className="font-bold text-slate-900">
                {receiptDetail.business.name}
              </p>
              <p className="text-slate-500">
                {receiptDetail.business.gstin || ''}
              </p>
              <p className="text-slate-500">
                {receiptDetail.business.address || ''}
              </p>
            </div>
            <div>
              <p className="font-semibold text-slate-500">Received From</p>
              <p className="font-bold text-slate-900">
                {receiptDetail.invoice.client.name}
              </p>
              <p className="text-slate-500">
                Invoice: {receiptDetail.invoice.number}
              </p>
              <p className="text-slate-500">
                Booking: {receiptDetail.invoice.booking.title}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-slate-500">Amount Received</p>
              <p className="text-xl font-bold text-emerald-700">
                {formatPaise(receiptDetail.amount)}
              </p>
              <p className="text-slate-600">
                {formatDate(receiptDetail.paymentDate)} · {receiptDetail.mode}
              </p>
              {receiptDetail.reference && (
                <p className="text-slate-500">Ref: {receiptDetail.reference}</p>
              )}
            </div>
          </div>
        </article>
      )}

      {/* Receipts Table */}
      <section className="no-print rounded-xl border border-slate-200 bg-white p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="mb-4 flex gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt number or invoice number..."
            className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
          >
            Search
          </button>
        </form>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : receipts.length === 0 ? (
          <EmptyState
            title="No receipts yet"
            description="Record a payment against any invoice to generate a numbered receipt."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Receipt #</th>
                    <th className="py-2 pr-3 font-semibold">Invoice / Client</th>
                    <th className="py-2 pr-3 font-semibold">Date & Mode</th>
                    <th className="py-2 pr-3 font-semibold">Amount</th>
                    <th className="py-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receipts.map((r) => (
                    <tr key={r.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {r.receiptNumber}{' '}
                        {r.voidedAt && (
                          <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] text-rose-800">
                            VOIDED
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() =>
                            r.invoice?.id &&
                            navigateTo('invoices', r.invoice.id)
                          }
                          className="font-medium text-indigo-700 hover:underline"
                        >
                          {r.invoice?.number}
                        </button>
                        <p className="text-slate-500">
                          {r.invoice?.client?.name}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {formatDate(r.paymentDate)} · {r.mode}
                        {r.reference ? ` (${r.reference})` : ''}
                      </td>
                      <td
                        className={`py-2.5 pr-3 font-semibold ${
                          r.voidedAt
                            ? 'text-slate-400 line-through'
                            : 'text-emerald-700'
                        }`}
                      >
                        {formatPaise(r.amount)}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openReceipt(r.id)}
                            className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700"
                          >
                            View Receipt
                          </button>
                          {!r.voidedAt && (
                            <button
                              type="button"
                              disabled={!writeAllowed}
                              onClick={() => setVoidTarget(r)}
                              className="rounded border border-rose-200 px-2 py-1 text-[11px] text-rose-700 disabled:opacity-40"
                            >
                              Void
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <PaginationBar
              page={page}
              totalPages={totalPages}
              total={total}
              onPageChange={setPage}
            />
          </>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(voidTarget)}
        title="Void Payment"
        description={`Void payment receipt ${voidTarget?.receiptNumber} (${voidTarget ? formatPaise(voidTarget.amount) : ''})? Voided payments are excluded from paid totals and receipt numbers are never reused.`}
        confirmLabel="Void Payment"
        tone="danger"
        busy={voiding}
        onConfirm={() => void confirmVoid()}
        onCancel={() => setVoidTarget(null)}
      />
    </div>
  );
}
