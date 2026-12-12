import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/FeedbackStates';
import { PaymentStatusBadge } from '../components/ui/StatusBadge';
import { ApiError, api } from '../lib/api';
import {
  formatDate,
  formatPaise,
  paiseToRupeeInput,
  parseRupeesToPaise,
} from '../lib/format';
import { navigateTo } from '../lib/router';
import type {
  BusinessDetails,
  Invoice,
  Payment,
  PaymentMode,
} from '../lib/types';

interface InvoiceDetailPageProps {
  invoiceId: string;
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function InvoiceDetailPage({
  invoiceId,
  writeAllowed,
  onNotify,
}: InvoiceDetailPageProps) {
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [business, setBusiness] = useState<BusinessDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [payAmountRupees, setPayAmountRupees] = useState('');
  const [payMode, setPayMode] = useState<PaymentMode>('UPI');
  const [payDate, setPayDate] = useState('');
  const [payRef, setPayRef] = useState('');
  const [payNote, setPayNote] = useState('');
  const [paying, setPaying] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    kind: 'convert' | 'cancel' | 'void';
    payment?: Payment;
  } | null>(null);
  const [busyAction, setBusyAction] = useState(false);
  const [renderedAtMs] = useState(() => Date.now());

  useEffect(() => {
    let active = true;
    Promise.all([api.getInvoice(invoiceId), api.getCurrentBusiness()])
      .then(([inv, biz]) => {
        if (!active) return;
        setInvoice(inv);
        setBusiness(biz);
        setPayAmountRupees(
          inv.outstandingAmount > 0
            ? paiseToRupeeInput(inv.outstandingAmount)
            : '',
        );
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load invoice',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [invoiceId, refreshTick]);

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoice) return;
    const amountPaise = parseRupeesToPaise(payAmountRupees);
    if (Number.isNaN(amountPaise) || amountPaise <= 0) {
      onNotify('error', 'Enter a positive payment amount.');
      return;
    }
    if (amountPaise > invoice.outstandingAmount) {
      onNotify(
        'error',
        `Amount exceeds outstanding balance (${formatPaise(invoice.outstandingAmount)}).`,
      );
      return;
    }

    setPaying(true);
    try {
      await api.recordPayment(invoice.id, {
        amount: amountPaise,
        mode: payMode,
        ...(payDate ? { paymentDate: payDate } : {}),
        ...(payRef.trim() ? { reference: payRef.trim() } : {}),
        ...(payNote.trim() ? { note: payNote.trim() } : {}),
        idempotencyKey: `hoko-pay-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      });
      setPayRef('');
      setPayNote('');
      onNotify('success', 'Payment recorded and receipt issued.');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Payment failed',
      );
    } finally {
      setPaying(false);
    }
  };

  const executeConfirm = async () => {
    if (!invoice || !confirmAction) return;
    setBusyAction(true);
    try {
      if (confirmAction.kind === 'convert') {
        const converted = await api.convertInvoice(invoice.id);
        onNotify('success', `Converted to ${converted.number}.`);
      } else if (confirmAction.kind === 'cancel') {
        await api.cancelInvoice(invoice.id);
        onNotify('success', 'Invoice cancelled.');
      } else if (confirmAction.kind === 'void' && confirmAction.payment) {
        await api.voidPayment(
          confirmAction.payment.id,
          'Voided from Invoice Detail',
        );
        onNotify(
          'success',
          `Receipt ${confirmAction.payment.receiptNumber} voided.`,
        );
      }
      setConfirmAction(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Operation failed',
      );
    } finally {
      setBusyAction(false);
    }
  };

  if (loading) {
    return <LoadingSkeleton rows={6} />;
  }

  if (error || !invoice) {
    return (
      <div className="space-y-4">
        <ErrorBanner message={error || 'Invoice not found'} />
        <button
          type="button"
          onClick={() => navigateTo('invoices')}
          className="hk-btn hk-btn-sm hk-btn-outline"
        >
          ← Back to Invoices
        </button>
      </div>
    );
  }

  const scheduleRows = (invoice.paymentSchedules ?? []).reduce<
    Array<{
      id: string;
      label: string;
      dueDate: string;
      amount: number;
      covered: boolean;
      partial: boolean;
      overdue: boolean;
    }>
  >((acc, row) => {
    const prevCum = acc.reduce((s, r) => s + r.amount, 0);
    const nextCum = prevCum + row.amount;
    const covered = invoice.paidAmount >= nextCum;
    const partial = !covered && invoice.paidAmount > prevCum;
    const overdue = !covered && new Date(row.dueDate).getTime() < renderedAtMs;
    acc.push({
      id: row.id,
      label: row.label,
      dueDate: row.dueDate,
      amount: row.amount,
      covered,
      partial,
      overdue,
    });
    return acc;
  }, []);

  return (
    <div className="animate-enter space-y-6">
      {/* Action Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo('invoices')}
          className="hk-btn hk-btn-sm hk-btn-outline"
        >
          ← All Invoices
        </button>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="hk-btn hk-btn-sm hk-btn-outline"
          >
            Print Invoice
          </button>
          <span
            title="Server-side PDF download is not exposed by V1 backend"
            className="rounded-[9px] border border-border bg-surface-2 px-3 py-1.5 text-xs text-muted"
          >
            PDF Export: Use Print → Save as PDF
          </span>
          {!invoice.cancelledAt && invoice.docType === 'PROFORMA' && (
            <button
              type="button"
              disabled={!writeAllowed}
              onClick={() => setConfirmAction({ kind: 'convert' })}
              className="hk-btn hk-btn-sm hk-btn-primary"
            >
              Convert to Tax Invoice
            </button>
          )}
          {!invoice.cancelledAt && invoice.paidAmount === 0 && (
            <button
              type="button"
              disabled={!writeAllowed}
              onClick={() => setConfirmAction({ kind: 'cancel' })}
              className="hk-btn hk-btn-sm hk-btn-danger"
            >
              Cancel Invoice
            </button>
          )}
        </div>
      </div>

      {/* Printable Invoice Sheet */}
      <article className="print-container hk-card p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-border pb-5">
          <div>
            <h1 className="font-display text-xl font-bold tracking-[-0.02em] text-text">
              {business?.name || 'Hoko Travel Agency'}
            </h1>
            {business?.gstin && (
              <p className="num mt-0.5 text-xs text-text-2">
                GSTIN: {business.gstin}
              </p>
            )}
            {business?.address && (
              <p className="text-xs text-muted">{business.address}</p>
            )}
            <p className="text-xs text-muted">
              {business?.phone || ''}{' '}
              {business?.email ? `· ${business.email}` : ''}
            </p>
          </div>

          <div className="text-right">
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.14em] text-faint">
              {invoice.docType === 'PROFORMA'
                ? 'Proforma Invoice'
                : 'Tax Invoice'}
            </p>
            <p className="num mt-0.5 font-display text-lg font-bold text-text">
              {invoice.number}
            </p>
            {invoice.proformaNumber && (
              <p className="num text-[11px] text-muted">
                Converted from {invoice.proformaNumber}
              </p>
            )}
            <div className="mt-2">
              <PaymentStatusBadge
                status={invoice.paymentStatus}
                cancelled={Boolean(invoice.cancelledAt)}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 border-b border-border py-5 text-xs sm:grid-cols-3">
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
              Bill To
            </p>
            <p className="mt-1 font-bold text-text">{invoice.client?.name}</p>
            {invoice.client?.gstin && (
              <p className="num text-text-2">GSTIN: {invoice.client.gstin}</p>
            )}
            {invoice.client?.address && (
              <p className="text-muted">{invoice.client.address}</p>
            )}
            <p className="text-muted">
              {invoice.client?.phone || ''} {invoice.client?.email || ''}
            </p>
          </div>
          <div>
            <p className="text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
              Trip / Booking
            </p>
            <p className="mt-1 font-semibold text-text">
              {invoice.booking?.title}
            </p>
            <p className="text-muted">
              {invoice.booking?.destination || '—'} · Travel:{' '}
              {formatDate(invoice.booking?.travelStart)}
            </p>
          </div>
          <div className="space-y-1 sm:text-right">
            <p className="text-muted">
              Invoice Date:{' '}
              <strong className="text-text">
                {formatDate(invoice.invoiceDate)}
              </strong>
            </p>
            <p className="text-muted">
              Due Date:{' '}
              <strong className="text-text">
                {formatDate(invoice.dueDate)}
              </strong>
            </p>
            <p className="text-muted">
              Place of Supply:{' '}
              <strong className="num text-text">
                {invoice.placeOfSupply || '—'}
              </strong>
            </p>
          </div>
        </div>

        {/* Lines */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="bg-surface-2/50">
                <th className="px-3 py-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  #
                </th>
                <th className="px-3 py-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Description
                </th>
                <th className="px-3 py-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  HSN/SAC
                </th>
                <th className="px-3 py-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Treatment
                </th>
                <th className="px-3 py-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Qty
                </th>
                <th className="px-3 py-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Rate
                </th>
                <th className="px-3 py-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Disc
                </th>
                <th className="px-3 py-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  GST %
                </th>
                <th className="px-3 py-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Tax Amt
                </th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines?.map((line, i) => (
                <tr key={line.id}>
                  <td className="num border-t border-border px-3 py-3 text-[12.5px] text-muted">
                    {i + 1}
                  </td>
                  <td className="border-t border-border px-3 py-3 text-[13px] font-medium text-text">
                    {line.description}
                  </td>
                  <td className="num border-t border-border px-3 py-3 text-[12.5px] text-muted">
                    {line.hsnSac || '—'}
                  </td>
                  <td className="border-t border-border px-3 py-3 text-[12px] text-muted">
                    {line.gstTreatment}
                  </td>
                  <td className="num border-t border-border px-3 py-3 text-right text-[13px]">
                    {line.quantity}
                  </td>
                  <td className="num border-t border-border px-3 py-3 text-right text-[13px]">
                    {formatPaise(line.rate)}
                  </td>
                  <td className="num border-t border-border px-3 py-3 text-right text-[13px]">
                    {formatPaise(line.discount)}
                  </td>
                  <td className="num border-t border-border px-3 py-3 text-right text-[13px]">
                    {(line.gstRate / 100).toFixed(2)}%
                  </td>
                  <td className="num border-t border-border px-3 py-3 text-right text-[13px] font-semibold text-text">
                    {formatPaise(line.taxAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="mt-6 grid gap-6 border-t border-border pt-5 sm:grid-cols-2">
          <div className="space-y-2 text-xs text-muted">
            {business?.upiId && (
              <p>
                UPI ID: <strong className="text-text">{business.upiId}</strong>
              </p>
            )}
            {business?.bankName && (
              <p>
                Bank: <strong className="text-text">{business.bankName}</strong>{' '}
                · A/C <span className="num">{business.bankAccountNo}</span> ·
                IFSC <span className="num">{business.bankIfsc}</span>
              </p>
            )}
            {invoice.notes && (
              <p>
                Notes: <span className="text-text-2">{invoice.notes}</span>
              </p>
            )}
            {business?.terms && (
              <p className="text-[11px] text-faint">Terms: {business.terms}</p>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Taxable Subtotal</span>
              <span className="num">{formatPaise(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Discounts</span>
              <span className="num">-{formatPaise(invoice.discountTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Pass-Through Fees</span>
              <span className="num">
                {formatPaise(invoice.passThroughTotal)}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">CGST</span>
              <span className="num">{formatPaise(invoice.cgst)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">SGST</span>
              <span className="num">{formatPaise(invoice.sgst)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">IGST</span>
              <span className="num">{formatPaise(invoice.igst)}</span>
            </div>
            {invoice.tcs > 0 && (
              <div className="flex justify-between">
                <span className="text-muted">TCS</span>
                <span className="num">{formatPaise(invoice.tcs)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-muted">Round-off</span>
              <span className="num">{formatPaise(invoice.roundOff)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-2.5 font-display text-base font-bold text-text">
              <span>Invoice Total</span>
              <span className="num">{formatPaise(invoice.total)}</span>
            </div>
            <div className="flex justify-between font-semibold text-success">
              <span>Paid</span>
              <span className="num">{formatPaise(invoice.paidAmount)}</span>
            </div>
            <div className="flex justify-between font-bold text-danger">
              <span>Outstanding Balance</span>
              <span className="num">
                {formatPaise(invoice.outstandingAmount)}
              </span>
            </div>
          </div>
        </div>
      </article>

      {/* Payment Schedule */}
      {invoice.paymentSchedules && invoice.paymentSchedules.length > 0 && (
        <section className="hk-card p-6">
          <h2 className="mb-3 text-[14px] font-extrabold text-text">
            Payment Schedule
          </h2>
          <div className="divide-y divide-border text-xs">
            {scheduleRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between py-2.5"
              >
                <div>
                  <span className="font-semibold text-text">{row.label}</span> ·
                  Due {formatDate(row.dueDate)}
                  {row.overdue && (
                    <span className="ml-2 rounded-full bg-danger-soft px-2 py-0.5 text-[10px] font-extrabold text-danger">
                      OVERDUE
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="num font-bold text-text">
                    {formatPaise(row.amount)}
                  </span>
                  <span className="text-muted">
                    {row.covered
                      ? 'Paid'
                      : row.partial
                        ? 'Partial'
                        : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Record Payment + Payment History */}
      <section className="no-print grid gap-6 lg:grid-cols-2">
        <div className="hk-card p-6">
          <h2 className="mb-3 text-[14px] font-extrabold text-text">
            Record Payment
          </h2>
          {invoice.cancelledAt ? (
            <p className="text-xs text-muted">
              Cancelled invoices cannot receive payments.
            </p>
          ) : invoice.outstandingAmount <= 0 ? (
            <p className="text-xs font-semibold text-success">
              Invoice is fully PAID.
            </p>
          ) : (
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div className="grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-2">
                    Amount (INR, max {formatPaise(invoice.outstandingAmount)}) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!writeAllowed}
                    value={payAmountRupees}
                    onChange={(e) => setPayAmountRupees(e.target.value)}
                    className="hk-input-sm num w-full"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-text-2">
                    Mode *
                  </label>
                  <select
                    disabled={!writeAllowed}
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                    className="hk-input-sm w-full"
                  >
                    <option value="UPI">UPI</option>
                    <option value="BANK">Bank Transfer</option>
                    <option value="CASH">Cash</option>
                    <option value="CARD">Card</option>
                    <option value="CHEQUE">Cheque</option>
                    <option value="OTHER">Other</option>
                  </select>
                </div>
              </div>
              <div className="grid gap-2.5 sm:grid-cols-2">
                <input
                  type="date"
                  disabled={!writeAllowed}
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="hk-input-sm num"
                />
                <input
                  type="text"
                  disabled={!writeAllowed}
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="UTR / Reference"
                  className="hk-input-sm"
                />
              </div>
              <input
                type="text"
                disabled={!writeAllowed}
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Note (e.g. Advance payment)"
                className="hk-input-sm w-full"
              />
              <button
                type="submit"
                disabled={paying || !writeAllowed}
                className="hk-btn hk-btn-md hk-btn-primary"
              >
                {paying ? 'Recording...' : 'Record Payment & Issue Receipt'}
              </button>
            </form>
          )}
        </div>

        <div className="hk-card p-6">
          <h2 className="mb-3 text-[14px] font-extrabold text-text">
            Payment History ({invoice.payments?.length ?? 0})
          </h2>
          {!invoice.payments || invoice.payments.length === 0 ? (
            <p className="text-xs text-muted">No payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-border">
              {invoice.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-text">
                      <span className="num">{p.receiptNumber}</span> · {p.mode}{' '}
                      {p.voidedAt && (
                        <span className="text-danger">(VOIDED)</span>
                      )}
                    </p>
                    <p className="text-muted">
                      {formatDate(p.paymentDate)} · Ref: {p.reference || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`num font-bold ${
                        p.voidedAt
                          ? 'text-faint line-through'
                          : 'text-success'
                      }`}
                    >
                      {formatPaise(p.amount)}
                    </span>
                    {!p.voidedAt && (
                      <button
                        type="button"
                        disabled={!writeAllowed}
                        onClick={() =>
                          setConfirmAction({ kind: 'void', payment: p })
                        }
                        className="hk-btn hk-btn-sm hk-btn-danger h-7 px-2.5 text-[11px]"
                      >
                        Void
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <ConfirmDialog
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'convert'
            ? 'Convert Proforma to Tax Invoice'
            : confirmAction?.kind === 'cancel'
              ? 'Cancel Invoice'
              : 'Void Payment Receipt'
        }
        description={
          confirmAction?.kind === 'convert'
            ? `Convert ${invoice.number} into a Tax Invoice?`
            : confirmAction?.kind === 'cancel'
              ? `Cancel ${invoice.number}? This cannot be undone.`
              : `Void payment ${confirmAction?.payment?.receiptNumber}? Voided payments do not contribute to paid totals.`
        }
        confirmLabel="Confirm"
        tone={confirmAction?.kind === 'convert' ? 'primary' : 'danger'}
        busy={busyAction}
        onConfirm={() => void executeConfirm()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
