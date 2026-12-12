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
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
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
    <div className="space-y-6">
      {/* Action Toolbar */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={() => navigateTo('invoices')}
          className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          ← All Invoices
        </button>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.print()}
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Print Invoice
          </button>
          <span
            title="Server-side PDF download is not exposed by V1 backend"
            className="rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs text-slate-500"
          >
            PDF Export: Use Print → Save as PDF
          </span>
          {!invoice.cancelledAt && invoice.docType === 'PROFORMA' && (
            <button
              type="button"
              disabled={!writeAllowed}
              onClick={() => setConfirmAction({ kind: 'convert' })}
              className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-800 disabled:opacity-40"
            >
              Convert to Tax Invoice
            </button>
          )}
          {!invoice.cancelledAt && invoice.paidAmount === 0 && (
            <button
              type="button"
              disabled={!writeAllowed}
              onClick={() => setConfirmAction({ kind: 'cancel' })}
              className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-40"
            >
              Cancel Invoice
            </button>
          )}
        </div>
      </div>

      {/* Printable Invoice Sheet */}
      <article className="print-container rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {business?.name || 'Hoko Travel Agency'}
            </h1>
            {business?.gstin && (
              <p className="text-xs text-slate-600">GSTIN: {business.gstin}</p>
            )}
            {business?.address && (
              <p className="text-xs text-slate-500">{business.address}</p>
            )}
            <p className="text-xs text-slate-500">
              {business?.phone || ''} {business?.email ? `· ${business.email}` : ''}
            </p>
          </div>

          <div className="text-right">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
              {invoice.docType === 'PROFORMA' ? 'Proforma Invoice' : 'Tax Invoice'}
            </p>
            <p className="text-lg font-bold text-slate-900">{invoice.number}</p>
            {invoice.proformaNumber && (
              <p className="text-[11px] text-slate-500">
                Converted from {invoice.proformaNumber}
              </p>
            )}
            <div className="mt-1">
              <PaymentStatusBadge
                status={invoice.paymentStatus}
                cancelled={Boolean(invoice.cancelledAt)}
              />
            </div>
          </div>
        </div>

        <div className="grid gap-4 border-b border-slate-200 py-4 text-xs sm:grid-cols-3">
          <div>
            <p className="font-semibold uppercase text-slate-500">Bill To</p>
            <p className="mt-1 font-bold text-slate-900">
              {invoice.client?.name}
            </p>
            {invoice.client?.gstin && (
              <p className="text-slate-600">GSTIN: {invoice.client.gstin}</p>
            )}
            {invoice.client?.address && (
              <p className="text-slate-500">{invoice.client.address}</p>
            )}
            <p className="text-slate-500">
              {invoice.client?.phone || ''} {invoice.client?.email || ''}
            </p>
          </div>
          <div>
            <p className="font-semibold uppercase text-slate-500">Trip / Booking</p>
            <p className="mt-1 font-semibold text-slate-900">
              {invoice.booking?.title}
            </p>
            <p className="text-slate-500">
              {invoice.booking?.destination || '—'} · Travel:{' '}
              {formatDate(invoice.booking?.travelStart)}
            </p>
          </div>
          <div className="sm:text-right">
            <p>
              Invoice Date: <strong>{formatDate(invoice.invoiceDate)}</strong>
            </p>
            <p>
              Due Date: <strong>{formatDate(invoice.dueDate)}</strong>
            </p>
            <p>
              Place of Supply:{' '}
              <strong>{invoice.placeOfSupply || '—'}</strong>
            </p>
          </div>
        </div>

        {/* Lines */}
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-3 font-semibold">#</th>
                <th className="py-2 pr-3 font-semibold">Description</th>
                <th className="py-2 pr-3 font-semibold">HSN/SAC</th>
                <th className="py-2 pr-3 font-semibold">Treatment</th>
                <th className="py-2 pr-3 text-right font-semibold">Qty</th>
                <th className="py-2 pr-3 text-right font-semibold">Rate</th>
                <th className="py-2 pr-3 text-right font-semibold">Disc</th>
                <th className="py-2 pr-3 text-right font-semibold">GST %</th>
                <th className="py-2 text-right font-semibold">Tax Amt</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {invoice.lines?.map((line, i) => (
                <tr key={line.id}>
                  <td className="py-2 pr-3 text-slate-500">{i + 1}</td>
                  <td className="py-2 pr-3 font-medium text-slate-900">
                    {line.description}
                  </td>
                  <td className="py-2 pr-3 text-slate-600">
                    {line.hsnSac || '—'}
                  </td>
                  <td className="py-2 pr-3 text-slate-600">
                    {line.gstTreatment}
                  </td>
                  <td className="py-2 pr-3 text-right">{line.quantity}</td>
                  <td className="py-2 pr-3 text-right">
                    {formatPaise(line.rate)}
                  </td>
                  <td className="py-2 pr-3 text-right">
                    {formatPaise(line.discount)}
                  </td>
                  <td className="py-2 pr-3 text-right">
                    {(line.gstRate / 100).toFixed(2)}%
                  </td>
                  <td className="py-2 text-right font-medium">
                    {formatPaise(line.taxAmount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Totals */}
        <div className="mt-6 grid gap-6 border-t border-slate-200 pt-4 sm:grid-cols-2">
          <div className="space-y-2 text-xs text-slate-600">
            {business?.upiId && (
              <p>
                UPI ID: <strong>{business.upiId}</strong>
              </p>
            )}
            {business?.bankName && (
              <p>
                Bank: <strong>{business.bankName}</strong> · A/C{' '}
                {business.bankAccountNo} · IFSC {business.bankIfsc}
              </p>
            )}
            {invoice.notes && (
              <p>
                Notes: <span className="text-slate-700">{invoice.notes}</span>
              </p>
            )}
            {business?.terms && (
              <p className="text-[11px] text-slate-500">
                Terms: {business.terms}
              </p>
            )}
          </div>

          <div className="space-y-1.5 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-600">Taxable Subtotal</span>
              <span>{formatPaise(invoice.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Discounts</span>
              <span>-{formatPaise(invoice.discountTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">Pass-Through Fees</span>
              <span>{formatPaise(invoice.passThroughTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">CGST</span>
              <span>{formatPaise(invoice.cgst)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">SGST</span>
              <span>{formatPaise(invoice.sgst)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-600">IGST</span>
              <span>{formatPaise(invoice.igst)}</span>
            </div>
            {invoice.tcs > 0 && (
              <div className="flex justify-between">
                <span className="text-slate-600">TCS</span>
                <span>{formatPaise(invoice.tcs)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-slate-600">Round-off</span>
              <span>{formatPaise(invoice.roundOff)}</span>
            </div>
            <div className="flex justify-between border-t border-slate-200 pt-2 text-sm font-bold text-slate-900">
              <span>Invoice Total</span>
              <span>{formatPaise(invoice.total)}</span>
            </div>
            <div className="flex justify-between text-emerald-700">
              <span>Paid</span>
              <span>{formatPaise(invoice.paidAmount)}</span>
            </div>
            <div className="flex justify-between font-semibold text-rose-700">
              <span>Outstanding Balance</span>
              <span>{formatPaise(invoice.outstandingAmount)}</span>
            </div>
          </div>
        </div>
      </article>

      {/* Payment Schedule */}
      {invoice.paymentSchedules && invoice.paymentSchedules.length > 0 && (
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Payment Schedule
          </h2>
          <div className="divide-y divide-slate-100 text-xs">
            {scheduleRows.map((row) => (
              <div
                key={row.id}
                className="flex items-center justify-between py-2"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {row.label}
                  </span>{' '}
                  · Due {formatDate(row.dueDate)}
                  {row.overdue && (
                    <span className="ml-2 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-800">
                      OVERDUE
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-semibold">
                    {formatPaise(row.amount)}
                  </span>
                  <span className="text-slate-500">
                    {row.covered ? 'Paid' : row.partial ? 'Partial' : 'Pending'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Record Payment + Payment History */}
      <section className="no-print grid gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-2 text-sm font-semibold text-slate-900">
            Record Payment
          </h2>
          {invoice.cancelledAt ? (
            <p className="text-xs text-slate-500">
              Cancelled invoices cannot receive payments.
            </p>
          ) : invoice.outstandingAmount <= 0 ? (
            <p className="text-xs text-emerald-700">
              Invoice is fully PAID.
            </p>
          ) : (
            <form onSubmit={handleRecordPayment} className="space-y-3">
              <div className="grid gap-2 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Amount (INR, max {formatPaise(invoice.outstandingAmount)}) *
                  </label>
                  <input
                    type="text"
                    required
                    disabled={!writeAllowed}
                    value={payAmountRupees}
                    onChange={(e) => setPayAmountRupees(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-slate-700">
                    Mode *
                  </label>
                  <select
                    disabled={!writeAllowed}
                    value={payMode}
                    onChange={(e) => setPayMode(e.target.value as PaymentMode)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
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
              <div className="grid gap-2 sm:grid-cols-2">
                <input
                  type="date"
                  disabled={!writeAllowed}
                  value={payDate}
                  onChange={(e) => setPayDate(e.target.value)}
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
                <input
                  type="text"
                  disabled={!writeAllowed}
                  value={payRef}
                  onChange={(e) => setPayRef(e.target.value)}
                  placeholder="UTR / Reference"
                  className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <input
                type="text"
                disabled={!writeAllowed}
                value={payNote}
                onChange={(e) => setPayNote(e.target.value)}
                placeholder="Note (e.g. Advance payment)"
                className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
              />
              <button
                type="submit"
                disabled={paying || !writeAllowed}
                className="rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-50"
              >
                {paying ? 'Recording...' : 'Record Payment & Issue Receipt'}
              </button>
            </form>
          )}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <h2 className="mb-3 text-sm font-semibold text-slate-900">
            Payment History ({invoice.payments?.length ?? 0})
          </h2>
          {!invoice.payments || invoice.payments.length === 0 ? (
            <p className="text-xs text-slate-500">No payments recorded yet.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {invoice.payments.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between py-2 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {p.receiptNumber} · {p.mode}{' '}
                      {p.voidedAt && (
                        <span className="text-rose-600">(VOIDED)</span>
                      )}
                    </p>
                    <p className="text-slate-500">
                      {formatDate(p.paymentDate)} · Ref: {p.reference || '—'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-semibold ${
                        p.voidedAt
                          ? 'text-slate-400 line-through'
                          : 'text-emerald-700'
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
                        className="rounded border border-rose-200 px-2 py-0.5 text-[11px] text-rose-700 disabled:opacity-40"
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
