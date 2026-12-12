import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PaginationBar,
} from '../components/ui/FeedbackStates';
import { PaymentStatusBadge } from '../components/ui/StatusBadge';
import { ApiError, api } from '../lib/api';
import {
  formatDate,
  formatPaise,
  INDIAN_STATES,
  parseRupeesToPaise,
} from '../lib/format';
import { navigateTo } from '../lib/router';
import type {
  Booking,
  GstTreatment,
  Invoice,
  InvoiceDocType,
  TaxRulesVersion,
} from '../lib/types';

interface LineDraft {
  serviceId: string;
  description: string;
  hsnSac: string;
  quantity: string;
  rateRupees: string;
  discountRupees: string;
  gstTreatment: GstTreatment;
  gstPercent: string;
}

interface ScheduleDraft {
  label: string;
  dueDate: string;
  amountRupees: string;
}

interface InvoicesPageProps {
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function InvoicesPage({ writeAllowed, onNotify }: InvoicesPageProps) {
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [taxRules, setTaxRules] = useState<TaxRulesVersion | null>(null);

  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [docTypeFilter, setDocTypeFilter] = useState<'' | InvoiceDocType>('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  // Builder state
  const [showBuilder, setShowBuilder] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);
  const [docType, setDocType] = useState<InvoiceDocType>('PROFORMA');
  const [placeOfSupply, setPlaceOfSupply] = useState('27');
  const [dueDate, setDueDate] = useState('');
  const [tcsPercent, setTcsPercent] = useState('0');
  const [notes, setNotes] = useState('');
  const [lines, setLines] = useState<LineDraft[]>([
    {
      serviceId: '',
      description: 'Tour / Travel Service Fee',
      hsnSac: '998552',
      quantity: '1',
      rateRupees: '10000',
      discountRupees: '0',
      gstTreatment: 'TAXABLE',
      gstPercent: '18',
    },
  ]);
  const [schedules, setSchedules] = useState<ScheduleDraft[]>([]);
  const [submitting, setSubmitting] = useState(false);

  const [confirmAction, setConfirmAction] = useState<{
    kind: 'convert' | 'cancel';
    invoice: Invoice;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listInvoices({
        page,
        limit: 15,
        search: appliedSearch,
        ...(docTypeFilter ? { docType: docTypeFilter } : {}),
      }),
      api.listBookings({ page: 1, limit: 100 }),
      api.getTaxRules(),
    ])
      .then(([invRes, bRes, rules]) => {
        if (!active) return;
        setInvoices(invRes.items);
        setTotalPages(invRes.meta.totalPages);
        setTotal(invRes.meta.total);
        setBookings(bRes.items);
        setTaxRules(rules);
        setBookingId((prev) => prev || bRes.items[0]?.id || '');
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load invoices',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedSearch, docTypeFilter, refreshTick]);

  useEffect(() => {
    if (!showBuilder || !bookingId) {
      return;
    }
    let active = true;
    api
      .getBooking(bookingId)
      .then((b) => {
        if (active) setSelectedBooking(b);
      })
      .catch(() => {
        if (active) setSelectedBooking(null);
      });
    return () => {
      active = false;
    };
  }, [showBuilder, bookingId]);

  const populateLinesFromServices = () => {
    if (!selectedBooking?.services || selectedBooking.services.length === 0) {
      onNotify('info', 'Selected booking has no services to import.');
      return;
    }
    const nextLines: LineDraft[] = selectedBooking.services.map((svc) => {
      const preset = taxRules?.servicePresets[svc.serviceType];
      return {
        serviceId: svc.id,
        description: svc.description,
        hsnSac: preset?.suggestedHsnSac ?? '998552',
        quantity: '1',
        rateRupees: '0',
        discountRupees: '0',
        gstTreatment: preset?.defaultTreatment ?? 'TAXABLE',
        gstPercent: String((preset?.configurableGstRateBps ?? 1800) / 100),
      };
    });
    setLines(nextLines);
  };

  const handleCreateInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedLines = [];
    for (let i = 0; i < lines.length; i++) {
      const l = lines[i];
      const qty = Number(l.quantity);
      const ratePaise = parseRupeesToPaise(l.rateRupees);
      const discountPaise = parseRupeesToPaise(l.discountRupees);
      const gstBps = Math.round(Number(l.gstPercent) * 100);
      if (
        !Number.isInteger(qty) ||
        qty < 1 ||
        Number.isNaN(ratePaise) ||
        Number.isNaN(discountPaise) ||
        Number.isNaN(gstBps)
      ) {
        setError(`Invalid numeric fields on line ${i + 1}.`);
        return;
      }

      parsedLines.push({
        ...(l.serviceId ? { serviceId: l.serviceId } : {}),
        position: i + 1,
        description: l.description.trim(),
        ...(l.hsnSac.trim() ? { hsnSac: l.hsnSac.trim() } : {}),
        quantity: qty,
        rate: ratePaise,
        discount: discountPaise,
        gstTreatment: l.gstTreatment,
        gstRate: l.gstTreatment === 'TAXABLE' ? gstBps : 0,
      });
    }

    const parsedSchedules = [];
    for (let i = 0; i < schedules.length; i++) {
      const s = schedules[i];
      const amtPaise = parseRupeesToPaise(s.amountRupees);
      if (!s.label.trim() || !s.dueDate || Number.isNaN(amtPaise) || amtPaise <= 0) {
        setError(`Invalid payment schedule row ${i + 1}.`);
        return;
      }
      parsedSchedules.push({
        label: s.label.trim(),
        dueDate: s.dueDate,
        amount: amtPaise,
      });
    }

    const tcsRateBps = Math.round(Number(tcsPercent || '0') * 100);
    if (Number.isNaN(tcsRateBps) || tcsRateBps < 0) {
      setError('Invalid TCS percentage.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await api.createInvoice(bookingId, {
        docType,
        ...(placeOfSupply ? { placeOfSupply } : {}),
        ...(dueDate ? { dueDate } : {}),
        ...(notes.trim() ? { notes: notes.trim() } : {}),
        ...(tcsRateBps > 0 ? { tcsRateBps } : {}),
        idempotencyKey: `hoko-inv-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        lines: parsedLines,
        ...(parsedSchedules.length > 0
          ? { paymentSchedules: parsedSchedules }
          : {}),
      });
      onNotify(
        'success',
        `Invoice ${created.number} created (server total: ${formatPaise(created.total)}).`,
      );
      setShowBuilder(false);
      setRefreshTick((t) => t + 1);
      navigateTo('invoices', created.id);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to create invoice';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSubmitting(false);
    }
  };

  const executeConfirmAction = async () => {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      if (confirmAction.kind === 'convert') {
        const converted = await api.convertInvoice(confirmAction.invoice.id);
        onNotify(
          'success',
          `Converted ${confirmAction.invoice.number} → ${converted.number}.`,
        );
      } else {
        await api.cancelInvoice(confirmAction.invoice.id);
        onNotify('success', `Invoice ${confirmAction.invoice.number} cancelled.`);
      }
      setConfirmAction(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Action failed',
      );
    } finally {
      setActionBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Invoices</h1>
          <p className="text-xs text-slate-500">
            Proforma & GST Tax Invoices with server-calculated CGST/SGST/IGST,
            TCS, and round-off
          </p>
        </div>
        <button
          type="button"
          disabled={!writeAllowed || bookings.length === 0}
          onClick={() => setShowBuilder((v) => !v)}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {showBuilder ? 'Hide Builder' : '+ Create Invoice'}
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {showBuilder && (
        <section className="rounded-xl border border-slate-300 bg-white p-5">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">
                Create Proforma or Tax Invoice
              </h2>
              <p className="text-[11px] text-slate-500">
                {taxRules?.disclaimer ??
                  'Server recalculates every amount in integer paise.'}
              </p>
            </div>
            {selectedBooking && (
              <button
                type="button"
                onClick={populateLinesFromServices}
                className="rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-medium text-indigo-800 hover:bg-indigo-100"
              >
                Import Services from Booking ({selectedBooking.services?.length ?? 0})
              </button>
            )}
          </div>

          <form onSubmit={handleCreateInvoice} className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Booking *
                </label>
                <select
                  required
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.client?.name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as InvoiceDocType)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="PROFORMA">PROFORMA (PI)</option>
                  <option value="TAX_INVOICE">TAX_INVOICE (INV)</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Place of Supply
                </label>
                <select
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs"
                >
                  <option value="">Auto from Client/Agency</option>
                  {INDIAN_STATES.map((s) => (
                    <option key={s.code} value={s.code}>
                      {s.code} — {s.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Invoice Lines */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Invoice Lines
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setLines((prev) => [
                      ...prev,
                      {
                        serviceId: '',
                        description: '',
                        hsnSac: '',
                        quantity: '1',
                        rateRupees: '0',
                        discountRupees: '0',
                        gstTreatment: 'TAXABLE',
                        gstPercent: '18',
                      },
                    ])
                  }
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  + Add Line
                </button>
              </div>

              {lines.map((line, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50 p-2.5 sm:grid-cols-8"
                >
                  <input
                    type="text"
                    required
                    value={line.description}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, description: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Description *"
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs sm:col-span-2"
                  />
                  <input
                    type="text"
                    value={line.hsnSac}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, hsnSac: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="HSN/SAC"
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min={1}
                    required
                    value={line.quantity}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, quantity: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Qty"
                    title="Quantity"
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={line.rateRupees}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx ? { ...row, rateRupees: e.target.value } : row,
                        ),
                      )
                    }
                    placeholder="Rate (INR)"
                    title="Unit Rate in INR"
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    value={line.discountRupees}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? { ...row, discountRupees: e.target.value }
                            : row,
                        ),
                      )
                    }
                    placeholder="Disc (INR)"
                    title="Discount in INR"
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  />
                  <select
                    value={line.gstTreatment}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? {
                                ...row,
                                gstTreatment: e.target.value as GstTreatment,
                              }
                            : row,
                        ),
                      )
                    }
                    className="rounded border border-slate-300 bg-white px-2 py-1.5 text-xs"
                  >
                    <option value="TAXABLE">TAXABLE</option>
                    <option value="PASS_THROUGH">PASS_THROUGH</option>
                  </select>
                  <div className="flex gap-1">
                    <input
                      type="text"
                      disabled={line.gstTreatment === 'PASS_THROUGH'}
                      value={
                        line.gstTreatment === 'PASS_THROUGH'
                          ? '0'
                          : line.gstPercent
                      }
                      onChange={(e) =>
                        setLines((prev) =>
                          prev.map((row, i) =>
                            i === idx
                              ? { ...row, gstPercent: e.target.value }
                              : row,
                          ),
                        )
                      }
                      placeholder="GST %"
                      title="GST Rate %"
                      className="min-w-0 flex-1 rounded border border-slate-300 bg-white px-2 py-1.5 text-xs disabled:bg-slate-100"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="rounded border border-rose-200 px-2 text-xs text-rose-700"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Optional Payment Schedule */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-600">
                  Payment Schedule (Optional)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setSchedules((prev) => [
                      ...prev,
                      {
                        label: prev.length === 0 ? 'Advance' : 'Balance',
                        dueDate: '',
                        amountRupees: '',
                      },
                    ])
                  }
                  className="rounded border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  + Add Schedule Row
                </button>
              </div>
              {schedules.map((sch, idx) => (
                <div key={idx} className="grid gap-2 sm:grid-cols-4">
                  <input
                    type="text"
                    required
                    value={sch.label}
                    onChange={(e) =>
                      setSchedules((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, label: e.target.value } : r,
                        ),
                      )
                    }
                    placeholder="Label (Advance / Balance)"
                    className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="date"
                    required
                    value={sch.dueDate}
                    onChange={(e) =>
                      setSchedules((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, dueDate: e.target.value } : r,
                        ),
                      )
                    }
                    className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="text"
                    required
                    value={sch.amountRupees}
                    onChange={(e) =>
                      setSchedules((prev) =>
                        prev.map((r, i) =>
                          i === idx ? { ...r, amountRupees: e.target.value } : r,
                        ),
                      )
                    }
                    placeholder="Amount (INR)"
                    className="rounded border border-slate-300 px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSchedules((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="rounded border border-rose-200 px-2.5 py-1.5 text-xs text-rose-700"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Due Date (optional)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  TCS % (configurable rule)
                </label>
                <input
                  type="text"
                  value={tcsPercent}
                  onChange={(e) => setTcsPercent(e.target.value)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-slate-700">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional invoice notes"
                  className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              {submitting
                ? 'Calculating & Saving on Server...'
                : `Generate ${docType === 'PROFORMA' ? 'Proforma' : 'Tax Invoice'}`}
            </button>
          </form>
        </section>
      )}

      {/* Invoice Listing */}
      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="mb-4 flex flex-wrap gap-2"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number or client..."
            className="min-w-[220px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <select
            value={docTypeFilter}
            onChange={(e) => {
              setDocTypeFilter(e.target.value as '' | InvoiceDocType);
              setPage(1);
            }}
            className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs"
          >
            <option value="">All Types</option>
            <option value="PROFORMA">Proforma</option>
            <option value="TAX_INVOICE">Tax Invoice</option>
          </select>
          <button
            type="submit"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Filter
          </button>
        </form>

        {loading ? (
          <LoadingSkeleton rows={5} />
        ) : invoices.length === 0 ? (
          <EmptyState
            title="No invoices found"
            description="Create a proforma or tax invoice for a booking."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Invoice #</th>
                    <th className="py-2 pr-3 font-semibold">Client / Booking</th>
                    <th className="py-2 pr-3 font-semibold">Dates</th>
                    <th className="py-2 pr-3 font-semibold">Total</th>
                    <th className="py-2 pr-3 font-semibold">Paid / Due</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoices.map((inv) => (
                    <tr key={inv.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3">
                        <button
                          type="button"
                          onClick={() => navigateTo('invoices', inv.id)}
                          className="font-semibold text-indigo-700 hover:underline"
                        >
                          {inv.number}
                        </button>
                        <p className="text-[10px] text-slate-500">
                          {inv.docType}
                          {inv.proformaNumber
                            ? ` (from ${inv.proformaNumber})`
                            : ''}
                        </p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <p className="font-medium text-slate-900">
                          {inv.client?.name}
                        </p>
                        <p className="text-slate-500">{inv.booking?.title}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        <p>Inv: {formatDate(inv.invoiceDate)}</p>
                        <p>Due: {formatDate(inv.dueDate)}</p>
                      </td>
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {formatPaise(inv.total)}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-700">
                        <p>Paid: {formatPaise(inv.paidAmount)}</p>
                        <p>Due: {formatPaise(inv.outstandingAmount)}</p>
                      </td>
                      <td className="py-2.5 pr-3">
                        <PaymentStatusBadge
                          status={inv.paymentStatus}
                          cancelled={Boolean(inv.cancelledAt)}
                        />
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => navigateTo('invoices', inv.id)}
                            className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700"
                          >
                            View
                          </button>
                          {!inv.cancelledAt && inv.docType === 'PROFORMA' && (
                            <button
                              type="button"
                              disabled={!writeAllowed}
                              onClick={() =>
                                setConfirmAction({ kind: 'convert', invoice: inv })
                              }
                              className="rounded border border-indigo-200 bg-indigo-50 px-2 py-1 text-[11px] font-medium text-indigo-700 disabled:opacity-40"
                            >
                              Convert
                            </button>
                          )}
                          {!inv.cancelledAt && inv.paidAmount === 0 && (
                            <button
                              type="button"
                              disabled={!writeAllowed}
                              onClick={() =>
                                setConfirmAction({ kind: 'cancel', invoice: inv })
                              }
                              className="rounded border border-rose-200 px-2 py-1 text-[11px] text-rose-700 disabled:opacity-40"
                            >
                              Cancel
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
        open={Boolean(confirmAction)}
        title={
          confirmAction?.kind === 'convert'
            ? 'Convert Proforma to Tax Invoice'
            : 'Cancel Invoice'
        }
        description={
          confirmAction?.kind === 'convert'
            ? `Convert proforma ${confirmAction.invoice.number} into a numbered Tax Invoice? This allocates a permanent INV document number on the same record.`
            : `Cancel invoice ${confirmAction?.invoice.number}? Cancelled document numbers are never reused.`
        }
        confirmLabel={
          confirmAction?.kind === 'convert' ? 'Convert Now' : 'Cancel Invoice'
        }
        tone={confirmAction?.kind === 'cancel' ? 'danger' : 'primary'}
        busy={actionBusy}
        onConfirm={() => void executeConfirmAction()}
        onCancel={() => setConfirmAction(null)}
      />
    </div>
  );
}
