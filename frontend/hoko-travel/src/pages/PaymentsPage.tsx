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

  const [selectedInvoiceId, setSelectedInvoiceId] = useState('');
  const [amountRupees, setAmountRupees] = useState('');
  const [mode, setMode] = useState<PaymentMode>('UPI');
  const [paymentDate, setPaymentDate] = useState('');
  const [reference, setReference] = useState('');
  const [note, setNote] = useState('');
  const [recording, setRecording] = useState(false);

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
            setAmountRupees(
              (cur) => cur || paiseToRupeeInput(nextInv.outstandingAmount),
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
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10">
          <p className="section-kicker mb-1.5">Billing</p>
          <h2 className="page-title">Payments & receipts</h2>
          <p className="mt-2 text-[13px] leading-6 text-muted">Record advance, partial, or balance payments and issue numbered receipts (<span className="num">RCP/...</span>).</p>
        </div>
      </section>

      {error && <ErrorBanner message={error} />}

      {/* Record Payment Card */}
      <section className="no-print hk-card p-6">
        <h2 className="mb-3 text-[14px] font-extrabold text-text">
          Record Payment
        </h2>
        {openInvoices.length === 0 ? (
          <p className="text-xs text-muted">
            No unpaid or partially paid invoices awaiting collection.
          </p>
        ) : (
          <form
            onSubmit={handleRecordPayment}
            className="grid gap-3 sm:grid-cols-6"
          >
            <div className="sm:col-span-2">
              <label className="field-label">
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
                className="hk-input-sm w-full"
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
              <label className="field-label">
                Amount (INR) *
              </label>
              <input
                type="text"
                required
                disabled={!writeAllowed}
                value={amountRupees}
                onChange={(e) => setAmountRupees(e.target.value)}
                className="hk-input-sm num w-full"
              />
            </div>
            <div>
              <label className="field-label">
                Mode *
              </label>
              <select
                disabled={!writeAllowed}
                value={mode}
                onChange={(e) => setMode(e.target.value as PaymentMode)}
                className="hk-input-sm w-full"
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
              <label className="field-label">
                Payment Date
              </label>
              <input
                type="date"
                disabled={!writeAllowed}
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                className="hk-input-sm num w-full"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={recording || !writeAllowed}
                className="hk-btn hk-btn-sm hk-btn-primary h-[36px] w-full"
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
              className="hk-input-sm sm:col-span-3"
            />
            <input
              type="text"
              disabled={!writeAllowed}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Note (e.g. Balance settlement)"
              className="hk-input-sm sm:col-span-3"
            />
          </form>
        )}
      </section>

      {/* Receipt Printable Detail */}
      {receiptDetail && (
        <article className="animate-enter print-container hk-card border-primary-border p-6">
          <div className="mb-4 flex items-start justify-between border-b border-border pb-3">
            <div>
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-success">
                Payment Receipt
              </p>
              <h2 className="num font-display text-lg font-bold text-text">
                {receiptDetail.receiptNumber}
              </h2>
              {receiptDetail.voidedAt && (
                <span className="mt-1 inline-block rounded-full bg-danger-soft px-2.5 py-0.5 text-xs font-extrabold text-danger">
                  VOIDED ON {formatDate(receiptDetail.voidedAt)}
                </span>
              )}
            </div>
            <div className="no-print flex gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="hk-btn hk-btn-sm hk-btn-outline"
              >
                Print Receipt
              </button>
              <button
                type="button"
                onClick={() => setReceiptDetail(null)}
                className="hk-btn hk-btn-sm hk-btn-ghost"
              >
                Close
              </button>
            </div>
          </div>

          <div className="grid gap-4 text-xs sm:grid-cols-3">
            <div>
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-faint">
                Issued By
              </p>
              <p className="mt-1 font-bold text-text">
                {receiptDetail.business.name}
              </p>
              <p className="num text-muted">
                {receiptDetail.business.gstin || ''}
              </p>
              <p className="text-muted">
                {receiptDetail.business.address || ''}
              </p>
            </div>
            <div>
              <p className="text-[10.5px] font-extrabold uppercase tracking-[0.1em] text-faint">
                Received From
              </p>
              <p className="mt-1 font-bold text-text">
                {receiptDetail.invoice.client.name}
              </p>
              <p className="text-muted">
                Invoice:{' '}
                <span className="num">{receiptDetail.invoice.number}</span>
              </p>
              <p className="text-muted">
                Booking: {receiptDetail.invoice.booking.title}
              </p>
            </div>
            <div className="sm:text-right">
              <p className="text-muted">Amount Received</p>
              <p className="num font-display text-xl font-bold text-success">
                {formatPaise(receiptDetail.amount)}
              </p>
              <p className="text-text-2">
                {formatDate(receiptDetail.paymentDate)} · {receiptDetail.mode}
              </p>
              {receiptDetail.reference && (
                <p className="num text-muted">Ref: {receiptDetail.reference}</p>
              )}
            </div>
          </div>
        </article>
      )}

      {/* Receipts Table */}
      <section className="no-print hk-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="flex gap-2 border-b border-border px-4 py-3.5"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search receipt number or invoice number..."
            className="hk-input-sm flex-1"
          />
          <button type="submit" className="hk-btn hk-btn-sm hk-btn-outline">
            Search
          </button>
        </form>

        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        ) : receipts.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No receipts yet"
              description="Record a payment against any invoice to generate a numbered receipt."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-2/50">
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Receipt #
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Invoice / Client
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Date &amp; Mode
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Amount
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {receipts.map((r) => (
                    <tr
                      key={r.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="num border-t border-border px-4 py-[15px] text-[13px] font-semibold text-text">
                        {r.receiptNumber}{' '}
                        {r.voidedAt && (
                          <span className="ml-1 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-extrabold text-danger">
                            VOIDED
                          </span>
                        )}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px]">
                        <button
                          type="button"
                          onClick={() =>
                            r.invoice?.id &&
                            navigateTo('invoices', r.invoice.id)
                          }
                          className="num font-bold text-primary hover:underline"
                        >
                          {r.invoice?.number}
                        </button>
                        <p className="text-muted">{r.invoice?.client?.name}</p>
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                        {formatDate(r.paymentDate)} · {r.mode}
                        {r.reference ? ` (${r.reference})` : ''}
                      </td>
                      <td
                        className={`num border-t border-border px-4 py-[15px] text-[13px] font-bold ${
                          r.voidedAt
                            ? 'text-faint line-through'
                            : 'text-success'
                        }`}
                      >
                        {formatPaise(r.amount)}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => void openReceipt(r.id)}
                            className="hk-btn hk-btn-sm hk-btn-outline h-7 px-2.5 text-[11px]"
                          >
                            View Receipt
                          </button>
                          {!r.voidedAt && (
                            <button
                              type="button"
                              disabled={!writeAllowed}
                              onClick={() => setVoidTarget(r)}
                              className="hk-btn hk-btn-sm hk-btn-danger h-7 px-2.5 text-[11px]"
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
