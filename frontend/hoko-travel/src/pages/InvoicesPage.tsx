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
      if (
        !s.label.trim() ||
        !s.dueDate ||
        Number.isNaN(amtPaise) ||
        amtPaise <= 0
      ) {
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
        onNotify(
          'success',
          `Invoice ${confirmAction.invoice.number} cancelled.`,
        );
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
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker mb-1.5">Billing</p>
            <h2 className="page-title">Invoices</h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">Create proforma and tax invoices, track dues, and convert to final bills.</p>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Proforma &amp; GST Tax Invoices with server-calculated CGST/SGST/IGST,
          TCS, and round-off
        </p>
        <button
          type="button"
          disabled={!writeAllowed || bookings.length === 0}
          onClick={() => setShowBuilder((v) => !v)}
          className="hk-btn hk-btn-md hk-btn-primary"
        >
          {showBuilder ? 'Hide Builder' : '+ Create Invoice'}
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {showBuilder && (
        <section className="animate-enter hk-card">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-6 py-4">
            <div>
              <h2 className="text-[14px] font-extrabold text-text">
                Create Proforma or Tax Invoice
              </h2>
              <p className="text-[11.5px] text-muted">
                {taxRules?.disclaimer ??
                  'Server recalculates every amount in integer paise.'}
              </p>
            </div>
            {selectedBooking && (
              <button
                type="button"
                onClick={populateLinesFromServices}
                className="hk-btn hk-btn-sm hk-btn-outline"
              >
                Import Services from Booking (
                {selectedBooking.services?.length ?? 0})
              </button>
            )}
          </div>

          <form onSubmit={handleCreateInvoice} className="space-y-5 p-6">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="sm:col-span-2">
                <label className="field-label">
                  Booking *
                </label>
                <select
                  required
                  value={bookingId}
                  onChange={(e) => setBookingId(e.target.value)}
                  className="hk-input-sm w-full"
                >
                  {bookings.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.title} ({b.client?.name})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="field-label">
                  Document Type
                </label>
                <select
                  value={docType}
                  onChange={(e) => setDocType(e.target.value as InvoiceDocType)}
                  className="hk-input-sm w-full"
                >
                  <option value="PROFORMA">PROFORMA (PI)</option>
                  <option value="TAX_INVOICE">TAX_INVOICE (INV)</option>
                </select>
              </div>
              <div>
                <label className="field-label">
                  Place of Supply
                </label>
                <select
                  value={placeOfSupply}
                  onChange={(e) => setPlaceOfSupply(e.target.value)}
                  className="hk-input-sm w-full"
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
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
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
                  className="hk-btn hk-btn-sm hk-btn-outline"
                >
                  + Add Line
                </button>
              </div>

              {lines.map((line, idx) => (
                <div
                  key={idx}
                  className="grid gap-2 rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-3 sm:grid-cols-8"
                >
                  <input
                    type="text"
                    required
                    value={line.description}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? { ...row, description: e.target.value }
                            : row,
                        ),
                      )
                    }
                    placeholder="Description *"
                    className="hk-input-sm sm:col-span-2"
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
                    className="hk-input-sm num"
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
                    className="hk-input-sm num"
                  />
                  <input
                    type="text"
                    required
                    value={line.rateRupees}
                    onChange={(e) =>
                      setLines((prev) =>
                        prev.map((row, i) =>
                          i === idx
                            ? { ...row, rateRupees: e.target.value }
                            : row,
                        ),
                      )
                    }
                    placeholder="Rate (INR)"
                    title="Unit Rate in INR"
                    className="hk-input-sm num"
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
                    className="hk-input-sm num"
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
                    className="hk-input-sm"
                  >
                    <option value="TAXABLE">TAXABLE</option>
                    <option value="PASS_THROUGH">PASS_THROUGH</option>
                  </select>
                  <div className="flex gap-1.5">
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
                      className="hk-input-sm num min-w-0 flex-1"
                    />
                    {lines.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          setLines((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="hk-btn hk-btn-sm hk-btn-danger px-2.5"
                      >
                        ✕
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Optional Payment Schedule */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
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
                  className="hk-btn hk-btn-sm hk-btn-outline"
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
                    className="hk-input-sm"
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
                    className="hk-input-sm num"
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
                    className="hk-input-sm num"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setSchedules((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="hk-btn hk-btn-sm hk-btn-danger"
                  >
                    Remove
                  </button>
                </div>
              ))}
            </div>

            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="field-label">
                  Due Date (optional)
                </label>
                <input
                  type="date"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                  className="hk-input-sm num w-full"
                />
              </div>
              <div>
                <label className="field-label">
                  TCS % (configurable rule)
                </label>
                <input
                  type="text"
                  value={tcsPercent}
                  onChange={(e) => setTcsPercent(e.target.value)}
                  className="hk-input-sm num w-full"
                />
              </div>
              <div>
                <label className="field-label">
                  Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional invoice notes"
                  className="hk-input-sm w-full"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="hk-btn hk-btn-md hk-btn-primary"
            >
              {submitting
                ? 'Calculating & Saving on Server...'
                : `Generate ${docType === 'PROFORMA' ? 'Proforma' : 'Tax Invoice'}`}
            </button>
          </form>
        </section>
      )}

      {/* Invoice Listing */}
      <section className="hk-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="flex flex-wrap gap-2 border-b border-border px-4 py-3.5"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search invoice number or client..."
            className="hk-input-sm min-w-[220px] flex-1"
          />
          <select
            value={docTypeFilter}
            onChange={(e) => {
              setDocTypeFilter(e.target.value as '' | InvoiceDocType);
              setPage(1);
            }}
            className="hk-input-sm"
          >
            <option value="">All Types</option>
            <option value="PROFORMA">Proforma</option>
            <option value="TAX_INVOICE">Tax Invoice</option>
          </select>
          <button type="submit" className="hk-btn hk-btn-sm hk-btn-outline">
            Filter
          </button>
        </form>

        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={5} />
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No invoices found"
              description="Create a proforma or tax invoice for a booking."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-2/50">
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Invoice #
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Client / Booking
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Dates
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Total
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Paid / Due
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Status
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr
                      key={inv.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="border-t border-border px-4 py-[15px] text-[13px]">
                        <button
                          type="button"
                          onClick={() => navigateTo('invoices', inv.id)}
                          className="num font-bold text-primary hover:underline"
                        >
                          {inv.number}
                        </button>
                        <p className="text-[10.5px] text-muted">
                          {inv.docType}
                          {inv.proformaNumber
                            ? ` (from ${inv.proformaNumber})`
                            : ''}
                        </p>
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px]">
                        <p className="font-semibold text-text">
                          {inv.client?.name}
                        </p>
                        <p className="text-muted">{inv.booking?.title}</p>
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[12.5px] text-muted">
                        <p>Inv: {formatDate(inv.invoiceDate)}</p>
                        <p>Due: {formatDate(inv.dueDate)}</p>
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[13px] font-bold text-text">
                        {formatPaise(inv.total)}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[12.5px] text-text-2">
                        <p>Paid: {formatPaise(inv.paidAmount)}</p>
                        <p>Due: {formatPaise(inv.outstandingAmount)}</p>
                      </td>
                      <td className="border-t border-border px-4 py-[15px]">
                        <PaymentStatusBadge
                          status={inv.paymentStatus}
                          cancelled={Boolean(inv.cancelledAt)}
                        />
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-right">
                        <div className="inline-flex flex-wrap justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigateTo('invoices', inv.id)}
                            className="hk-btn hk-btn-sm hk-btn-outline h-7 px-2.5 text-[11px]"
                          >
                            View
                          </button>
                          {!inv.cancelledAt && inv.docType === 'PROFORMA' && (
                            <button
                              type="button"
                              disabled={!writeAllowed}
                              onClick={() =>
                                setConfirmAction({
                                  kind: 'convert',
                                  invoice: inv,
                                })
                              }
                              className="hk-btn hk-btn-sm hk-btn-primary h-7 px-2.5 text-[11px]"
                            >
                              Convert
                            </button>
                          )}
                          {!inv.cancelledAt && inv.paidAmount === 0 && (
                            <button
                              type="button"
                              disabled={!writeAllowed}
                              onClick={() =>
                                setConfirmAction({
                                  kind: 'cancel',
                                  invoice: inv,
                                })
                              }
                              className="hk-btn hk-btn-sm hk-btn-danger h-7 px-2.5 text-[11px]"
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
