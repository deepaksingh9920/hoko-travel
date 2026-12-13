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
  maskPassport,
  toDateInputValue,
} from '../lib/format';
import { navigateTo } from '../lib/router';
import type {
  Booking,
  BookingServiceItem,
  Client,
  PaxType,
  ServiceScope,
  ServiceType,
  Traveller,
} from '../lib/types';

interface BookingsPageProps {
  selectedBookingId?: string;
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function BookingsPage({
  selectedBookingId,
  writeAllowed,
  onNotify,
}: BookingsPageProps) {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [clients, setClients] = useState<Client[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [upcomingOnly, setUpcomingOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [showBookingForm, setShowBookingForm] = useState(false);
  const [editingBooking, setEditingBooking] = useState<Booking | null>(null);
  const [clientId, setClientId] = useState('');
  const [title, setTitle] = useState('');
  const [destination, setDestination] = useState('');
  const [travelStart, setTravelStart] = useState('');
  const [travelEnd, setTravelEnd] = useState('');
  const [notes, setNotes] = useState('');
  const [savingBooking, setSavingBooking] = useState(false);

  const [quickClientMode, setQuickClientMode] = useState(false);
  const [quickClientName, setQuickClientName] = useState('');
  const [quickClientPhone, setQuickClientPhone] = useState('');

  const [detail, setDetail] = useState<Booking | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [editingTraveller, setEditingTraveller] = useState<Traveller | null>(
    null,
  );
  const [travName, setTravName] = useState('');
  const [paxType, setPaxType] = useState<PaxType>('ADULT');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [passportNo, setPassportNo] = useState('');
  const [passportExpiry, setPassportExpiry] = useState('');
  const [savingTrav, setSavingTrav] = useState(false);
  const [removingTrav, setRemovingTrav] = useState<Traveller | null>(null);

  const [editingService, setEditingService] =
    useState<BookingServiceItem | null>(null);
  const [serviceType, setServiceType] = useState<ServiceType>('FLIGHT');
  const [scope, setScope] = useState<ServiceScope>('INTERNATIONAL');
  const [svcDesc, setSvcDesc] = useState('');
  const [savingSvc, setSavingSvc] = useState(false);
  const [deletingSvc, setDeletingSvc] = useState<BookingServiceItem | null>(
    null,
  );

  const [origin, setOrigin] = useState('BOM');
  const [svcDestination, setSvcDestination] = useState('DXB');
  const [airline, setAirline] = useState('');
  const [flightNumber, setFlightNumber] = useState('');
  const [pnr, setPnr] = useState('');
  const [cabinClass, setCabinClass] = useState('');
  const [visaCountry, setVisaCountry] = useState('UAE');
  const [visaType, setVisaType] = useState('Tourist 30 Days');
  const [processingType, setProcessingType] = useState('Normal');
  const [applicantCount, setApplicantCount] = useState('1');
  const [passportAppType, setPassportAppType] = useState('NEW');
  const [officeCity, setOfficeCity] = useState('Mumbai');
  const [hotelName, setHotelName] = useState('');
  const [hotelCity, setHotelCity] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [rooms, setRooms] = useState('1');
  const [mealPlan, setMealPlan] = useState('BB');
  const [packageName, setPackageName] = useState('');
  const [nights, setNights] = useState('4');
  const [inclusionsText, setInclusionsText] = useState(
    'Hotel, Airport Transfers, Sightseeing',
  );

  useEffect(() => {
    let active = true;
    Promise.all([
      api.listBookings({
        page,
        limit: 15,
        search: appliedSearch,
        upcoming: upcomingOnly,
      }),
      api.listClients({ page: 1, limit: 100 }),
    ])
      .then(([bRes, cRes]) => {
        if (!active) return;
        setBookings(bRes.items);
        setTotalPages(bRes.meta.totalPages);
        setTotal(bRes.meta.total);
        setClients(cRes.items);
        setClientId((prev) => prev || cRes.items[0]?.id || '');
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load bookings',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedSearch, upcomingOnly, refreshTick]);

  useEffect(() => {
    if (!selectedBookingId) {
      return;
    }
    let active = true;
    api
      .getBooking(selectedBookingId)
      .then((b) => {
        if (active) setDetail(b);
      })
      .catch((err: unknown) => {
        if (active) {
          onNotify(
            'error',
            err instanceof ApiError ? err.message : 'Booking not found',
          );
        }
      })
      .finally(() => {
        if (active) setLoadingDetail(false);
      });

    return () => {
      active = false;
    };
  }, [selectedBookingId, refreshTick, onNotify]);

  const openCreateBooking = () => {
    setEditingBooking(null);
    setTitle('');
    setDestination('');
    setTravelStart('');
    setTravelEnd('');
    setNotes('');
    setQuickClientMode(false);
    setShowBookingForm(true);
  };

  const openEditBooking = (b: Booking) => {
    setEditingBooking(b);
    setClientId(b.clientId);
    setTitle(b.title);
    setDestination(b.destination ?? '');
    setTravelStart(toDateInputValue(b.travelStart));
    setTravelEnd(toDateInputValue(b.travelEnd));
    setNotes(b.notes ?? '');
    setQuickClientMode(false);
    setShowBookingForm(true);
  };

  const handleSaveBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingBooking(true);
    setError(null);

    try {
      let targetClientId = clientId;
      if (!editingBooking && quickClientMode) {
        const createdClient = await api.createClient({
          name: quickClientName.trim(),
          ...(quickClientPhone.trim()
            ? { phone: quickClientPhone.trim() }
            : {}),
        });
        targetClientId = createdClient.id;
      }

      if (editingBooking) {
        await api.updateBooking(editingBooking.id, {
          clientId: targetClientId,
          title: title.trim(),
          destination: destination.trim() || null,
          travelStart: travelStart || null,
          travelEnd: travelEnd || null,
          notes: notes.trim() || null,
        });
        onNotify('success', 'Booking updated.');
      } else {
        const created = await api.createBooking({
          clientId: targetClientId,
          title: title.trim(),
          ...(destination.trim() ? { destination: destination.trim() } : {}),
          ...(travelStart ? { travelStart } : {}),
          ...(travelEnd ? { travelEnd } : {}),
          ...(notes.trim() ? { notes: notes.trim() } : {}),
        });
        onNotify('success', 'Booking created.');
        navigateTo('bookings', created.id);
      }
      setShowBookingForm(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to save booking';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSavingBooking(false);
    }
  };

  const resetTravellerForm = () => {
    setEditingTraveller(null);
    setTravName('');
    setPaxType('ADULT');
    setDateOfBirth('');
    setPassportNo('');
    setPassportExpiry('');
  };

  const startEditTraveller = (t: Traveller) => {
    setEditingTraveller(t);
    setTravName(t.name);
    setPaxType(t.paxType);
    setDateOfBirth(toDateInputValue(t.dateOfBirth));
    setPassportNo(t.passportNo ?? '');
    setPassportExpiry(toDateInputValue(t.passportExpiry));
  };

  const handleSaveTraveller = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;
    setSavingTrav(true);
    try {
      if (editingTraveller) {
        await api.updateTraveller(detail.id, editingTraveller.id, {
          name: travName.trim(),
          paxType,
          dateOfBirth: dateOfBirth || null,
          passportNo: passportNo.trim() || null,
          passportExpiry: passportExpiry || null,
        });
        onNotify('success', 'Traveller updated.');
      } else {
        await api.addTraveller(detail.id, {
          name: travName.trim(),
          paxType,
          ...(dateOfBirth ? { dateOfBirth } : {}),
          ...(passportNo.trim() ? { passportNo: passportNo.trim() } : {}),
          ...(passportExpiry ? { passportExpiry } : {}),
        });
        onNotify('success', 'Traveller added.');
      }
      resetTravellerForm();
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to save traveller',
      );
    } finally {
      setSavingTrav(false);
    }
  };

  const confirmRemoveTraveller = async () => {
    if (!detail || !removingTrav) return;
    try {
      await api.removeTraveller(detail.id, removingTrav.id);
      onNotify('success', 'Traveller removed.');
      setRemovingTrav(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to remove traveller',
      );
    }
  };

  const startEditService = (svc: BookingServiceItem) => {
    setEditingService(svc);
    setServiceType(svc.serviceType);
    setScope(svc.scope);
    setSvcDesc(svc.description);
    const d = svc.details;
    if (svc.serviceType === 'FLIGHT') {
      setOrigin(String(d.origin ?? ''));
      setSvcDestination(String(d.destination ?? ''));
      setAirline(String(d.airline ?? ''));
      setFlightNumber(String(d.flightNumber ?? ''));
      setPnr(String(d.pnr ?? ''));
      setCabinClass(String(d.cabinClass ?? ''));
    } else if (svc.serviceType === 'VISA') {
      setVisaCountry(String(d.country ?? ''));
      setVisaType(String(d.visaType ?? ''));
      setProcessingType(String(d.processingType ?? ''));
      setApplicantCount(String(d.applicantCount ?? '1'));
    } else if (svc.serviceType === 'PASSPORT') {
      setPassportAppType(String(d.applicationType ?? 'NEW'));
      setOfficeCity(String(d.officeCity ?? ''));
    } else if (svc.serviceType === 'HOTEL') {
      setHotelName(String(d.hotelName ?? ''));
      setHotelCity(String(d.city ?? ''));
      setCheckIn(toDateInputValue(String(d.checkIn ?? '')));
      setCheckOut(toDateInputValue(String(d.checkOut ?? '')));
      setRooms(String(d.rooms ?? '1'));
      setMealPlan(String(d.mealPlan ?? ''));
    } else {
      setPackageName(String(d.packageName ?? ''));
      setSvcDestination(String(d.destination ?? ''));
      setNights(String(d.nights ?? '4'));
      setInclusionsText(
        Array.isArray(d.inclusions) ? d.inclusions.join(', ') : '',
      );
    }
  };

  const handleSaveService = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!detail) return;

    let details: Record<string, unknown> = {};
    if (serviceType === 'FLIGHT') {
      details = {
        origin: origin.trim(),
        destination: svcDestination.trim(),
        ...(airline.trim() ? { airline: airline.trim() } : {}),
        ...(flightNumber.trim() ? { flightNumber: flightNumber.trim() } : {}),
        ...(pnr.trim() ? { pnr: pnr.trim() } : {}),
        ...(cabinClass.trim() ? { cabinClass: cabinClass.trim() } : {}),
      };
    } else if (serviceType === 'VISA') {
      details = {
        country: visaCountry.trim(),
        visaType: visaType.trim(),
        ...(processingType.trim()
          ? { processingType: processingType.trim() }
          : {}),
        ...(Number(applicantCount) > 0
          ? { applicantCount: Number(applicantCount) }
          : {}),
      };
    } else if (serviceType === 'PASSPORT') {
      details = {
        applicationType: passportAppType,
        ...(officeCity.trim() ? { officeCity: officeCity.trim() } : {}),
      };
    } else if (serviceType === 'HOTEL') {
      details = {
        hotelName: hotelName.trim(),
        city: hotelCity.trim(),
        checkIn,
        checkOut,
        ...(Number(rooms) > 0 ? { rooms: Number(rooms) } : {}),
        ...(mealPlan.trim() ? { mealPlan: mealPlan.trim() } : {}),
      };
    } else {
      const inclusions = inclusionsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      details = {
        packageName: packageName.trim(),
        nights: Number(nights) || 1,
        ...(svcDestination.trim()
          ? { destination: svcDestination.trim() }
          : {}),
        ...(inclusions.length > 0 ? { inclusions } : {}),
      };
    }

    setSavingSvc(true);
    try {
      if (editingService) {
        await api.updateBookingService(detail.id, editingService.id, {
          serviceType,
          scope,
          description: svcDesc.trim(),
          details,
        });
        onNotify('success', 'Booking service updated.');
      } else {
        await api.addBookingService(detail.id, {
          serviceType,
          scope,
          description: svcDesc.trim(),
          details,
        });
        onNotify('success', 'Booking service added.');
      }
      setEditingService(null);
      setSvcDesc('');
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to save service',
      );
    } finally {
      setSavingSvc(false);
    }
  };

  const confirmDeleteService = async () => {
    if (!detail || !deletingSvc) return;
    try {
      await api.deleteBookingService(detail.id, deletingSvc.id);
      onNotify('success', 'Service removed.');
      setDeletingSvc(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      onNotify(
        'error',
        err instanceof ApiError ? err.message : 'Failed to delete service',
      );
    }
  };

  return (
    <div className="animate-enter space-y-5">
      <section className="page-hero p-5 sm:p-6">
        <div className="relative z-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="section-kicker mb-1.5">Operations</p>
            <h2 className="page-title">Bookings</h2>
            <p className="mt-2 text-[13px] leading-6 text-muted">Track trips, travellers, and service items for every client booking.</p>
          </div>
        </div>
      </section>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-muted">
          Manage trips, travellers, and service details (Flight, Visa, Passport,
          Hotel, Holiday Package)
        </p>
        <button
          type="button"
          disabled={!writeAllowed}
          onClick={openCreateBooking}
          className="hk-btn hk-btn-md hk-btn-primary"
        >
          + New Booking
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {showBookingForm && (
        <section className="animate-enter hk-card">
          <div className="flex items-center justify-between border-b border-border px-6 py-4">
            <h2 className="text-[14px] font-extrabold text-text">
              {editingBooking
                ? `Edit Booking: ${editingBooking.title}`
                : 'Create Booking'}
            </h2>
            <button
              type="button"
              onClick={() => setShowBookingForm(false)}
              className="hk-btn hk-btn-sm hk-btn-ghost"
            >
              Close
            </button>
          </div>
          <form
            onSubmit={handleSaveBooking}
            className="grid gap-4 p-6 sm:grid-cols-2"
          >
            <div className="sm:col-span-2">
              <div className="mb-1.5 flex items-center justify-between">
                <label className="text-xs font-semibold text-text-2">
                  Client *
                </label>
                {!editingBooking && (
                  <button
                    type="button"
                    onClick={() => setQuickClientMode((v) => !v)}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    {quickClientMode
                      ? 'Select existing client'
                      : '+ Quick-create client'}
                  </button>
                )}
              </div>
              {quickClientMode ? (
                <div className="grid gap-2.5 sm:grid-cols-2">
                  <input
                    type="text"
                    required
                    value={quickClientName}
                    onChange={(e) => setQuickClientName(e.target.value)}
                    placeholder="New Client Name *"
                    className="hk-input"
                  />
                  <input
                    type="tel"
                    value={quickClientPhone}
                    onChange={(e) => setQuickClientPhone(e.target.value)}
                    placeholder="Phone (optional)"
                    className="hk-input num"
                  />
                </div>
              ) : (
                <select
                  required
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="hk-input"
                >
                  {clients.length === 0 && (
                    <option value="">No clients available</option>
                  )}
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} {c.phone ? `(${c.phone})` : ''}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div>
              <label className="field-label">
                Booking Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Dubai Family Holiday"
                className="hk-input"
              />
            </div>

            <div>
              <label className="field-label">
                Destination
              </label>
              <input
                type="text"
                value={destination}
                onChange={(e) => setDestination(e.target.value)}
                placeholder="Dubai, UAE"
                className="hk-input"
              />
            </div>

            <div>
              <label className="field-label">
                Travel Start
              </label>
              <input
                type="date"
                value={travelStart}
                onChange={(e) => setTravelStart(e.target.value)}
                className="hk-input num"
              />
            </div>

            <div>
              <label className="field-label">
                Travel End
              </label>
              <input
                type="date"
                value={travelEnd}
                onChange={(e) => setTravelEnd(e.target.value)}
                className="hk-input num"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="field-label">
                Notes
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="hk-textarea"
              />
            </div>

            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={savingBooking}
                className="hk-btn hk-btn-md hk-btn-primary"
              >
                {savingBooking
                  ? 'Saving...'
                  : editingBooking
                    ? 'Save Booking'
                    : 'Create Booking'}
              </button>
              <button
                type="button"
                onClick={() => setShowBookingForm(false)}
                className="hk-btn hk-btn-md hk-btn-outline"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {/* Booking Detail Panel */}
      {selectedBookingId && (
        <section className="animate-enter hk-card border-primary-border p-6">
          {loadingDetail || !detail ? (
            <LoadingSkeleton rows={3} />
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-base font-bold text-text">
                      {detail.title}
                    </h2>
                    <span className="num rounded-md bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-muted">
                      {detail.id.slice(0, 8)}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-muted">
                    Client:{' '}
                    <strong className="text-text-2">
                      {detail.client?.name}
                    </strong>{' '}
                    · Destination: {detail.destination || '—'} ·{' '}
                    {formatDate(detail.travelStart)} to{' '}
                    {formatDate(detail.travelEnd)}
                  </p>
                  {detail.notes && (
                    <p className="mt-1 text-xs text-muted">{detail.notes}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={!writeAllowed}
                    onClick={() => openEditBooking(detail)}
                    className="hk-btn hk-btn-sm hk-btn-outline"
                  >
                    Edit Booking
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('invoices')}
                    className="hk-btn hk-btn-sm hk-btn-primary"
                  >
                    Go to Invoices →
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('bookings')}
                    className="hk-btn hk-btn-sm hk-btn-ghost"
                  >
                    Back to List
                  </button>
                </div>
              </div>

              {/* Travellers */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Travellers ({detail.travellers?.length ?? 0})
                </h3>
                <form
                  onSubmit={handleSaveTraveller}
                  className="mb-3 grid gap-2 rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-3 sm:grid-cols-6"
                >
                  <input
                    type="text"
                    required
                    disabled={!writeAllowed}
                    value={travName}
                    onChange={(e) => setTravName(e.target.value)}
                    placeholder="Full Name *"
                    className="hk-input-sm sm:col-span-2"
                  />
                  <select
                    disabled={!writeAllowed}
                    value={paxType}
                    onChange={(e) => setPaxType(e.target.value as PaxType)}
                    className="hk-input-sm"
                  >
                    <option value="ADULT">Adult</option>
                    <option value="CHILD_WITH_BED">Child with bed</option>
                    <option value="CHILD_WITHOUT_BED">Child without bed</option>
                    <option value="INFANT">Infant</option>
                  </select>
                  <input
                    type="date"
                    disabled={!writeAllowed}
                    value={dateOfBirth}
                    onChange={(e) => setDateOfBirth(e.target.value)}
                    title="Date of birth"
                    className="hk-input-sm num"
                  />
                  <input
                    type="password"
                    autoComplete="off"
                    disabled={!writeAllowed}
                    value={passportNo}
                    onChange={(e) => setPassportNo(e.target.value)}
                    placeholder="Passport No"
                    className="hk-input-sm num"
                  />
                  <div className="flex gap-1.5">
                    <input
                      type="date"
                      disabled={!writeAllowed}
                      value={passportExpiry}
                      onChange={(e) => setPassportExpiry(e.target.value)}
                      title="Passport expiry"
                      className="hk-input-sm num min-w-0 flex-1"
                    />
                    <button
                      type="submit"
                      disabled={savingTrav || !writeAllowed}
                      className="hk-btn hk-btn-sm hk-btn-primary shrink-0"
                    >
                      {editingTraveller ? 'Save' : 'Add'}
                    </button>
                  </div>
                </form>

                {!detail.travellers || detail.travellers.length === 0 ? (
                  <p className="text-xs text-muted">No travellers added yet.</p>
                ) : (
                  <div className="divide-y divide-border rounded-[var(--radius-ctrl)] border border-border">
                    {detail.travellers.map((t) => (
                      <div
                        key={t.id}
                        className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <span className="font-semibold text-text">
                            {t.name}
                          </span>{' '}
                          · <span className="text-muted">{t.paxType}</span> ·
                          DOB: {formatDate(t.dateOfBirth)} · Passport:{' '}
                          <span className="num">
                            {maskPassport(t.passportNo)}
                          </span>{' '}
                          (Exp: {formatDate(t.passportExpiry)})
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => startEditTraveller(t)}
                            className="hk-btn hk-btn-sm hk-btn-outline h-7 px-2.5 text-[11px]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => setRemovingTrav(t)}
                            className="hk-btn hk-btn-sm hk-btn-danger h-7 px-2.5 text-[11px]"
                          >
                            Remove
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Booking Services */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Booking Services ({detail.services?.length ?? 0})
                </h3>
                <form
                  onSubmit={handleSaveService}
                  className="mb-3 space-y-2.5 rounded-[var(--radius-ctrl)] border border-border bg-surface-2/60 p-3.5"
                >
                  <div className="grid gap-2 sm:grid-cols-3">
                    <select
                      disabled={!writeAllowed}
                      value={serviceType}
                      onChange={(e) =>
                        setServiceType(e.target.value as ServiceType)
                      }
                      className="hk-input-sm"
                    >
                      <option value="FLIGHT">Flight</option>
                      <option value="VISA">Visa</option>
                      <option value="PASSPORT">Passport</option>
                      <option value="HOTEL">Hotel</option>
                      <option value="PACKAGE">Holiday Package</option>
                    </select>
                    <select
                      disabled={!writeAllowed}
                      value={scope}
                      onChange={(e) => setScope(e.target.value as ServiceScope)}
                      className="hk-input-sm"
                    >
                      <option value="INTERNATIONAL">INTERNATIONAL</option>
                      <option value="DOMESTIC">DOMESTIC</option>
                    </select>
                    <input
                      type="text"
                      required
                      disabled={!writeAllowed}
                      value={svcDesc}
                      onChange={(e) => setSvcDesc(e.target.value)}
                      placeholder="Service description *"
                      className="hk-input-sm"
                    />
                  </div>

                  {serviceType === 'FLIGHT' && (
                    <div className="grid gap-2 sm:grid-cols-6">
                      <input
                        type="text"
                        required
                        value={origin}
                        onChange={(e) => setOrigin(e.target.value)}
                        placeholder="Origin (BOM) *"
                        className="hk-input-sm"
                      />
                      <input
                        type="text"
                        required
                        value={svcDestination}
                        onChange={(e) => setSvcDestination(e.target.value)}
                        placeholder="Destination (DXB) *"
                        className="hk-input-sm"
                      />
                      <input
                        type="text"
                        value={airline}
                        onChange={(e) => setAirline(e.target.value)}
                        placeholder="Airline"
                        className="hk-input-sm"
                      />
                      <input
                        type="text"
                        value={flightNumber}
                        onChange={(e) => setFlightNumber(e.target.value)}
                        placeholder="Flight #"
                        className="hk-input-sm num"
                      />
                      <input
                        type="text"
                        value={pnr}
                        onChange={(e) => setPnr(e.target.value)}
                        placeholder="PNR"
                        className="hk-input-sm num"
                      />
                      <input
                        type="text"
                        value={cabinClass}
                        onChange={(e) => setCabinClass(e.target.value)}
                        placeholder="Cabin Class"
                        className="hk-input-sm"
                      />
                    </div>
                  )}

                  {serviceType === 'VISA' && (
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        required
                        value={visaCountry}
                        onChange={(e) => setVisaCountry(e.target.value)}
                        placeholder="Country *"
                        className="hk-input-sm"
                      />
                      <input
                        type="text"
                        required
                        value={visaType}
                        onChange={(e) => setVisaType(e.target.value)}
                        placeholder="Visa Type *"
                        className="hk-input-sm"
                      />
                      <input
                        type="text"
                        value={processingType}
                        onChange={(e) => setProcessingType(e.target.value)}
                        placeholder="Processing Type"
                        className="hk-input-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        value={applicantCount}
                        onChange={(e) => setApplicantCount(e.target.value)}
                        placeholder="Applicants"
                        className="hk-input-sm num"
                      />
                    </div>
                  )}

                  {serviceType === 'PASSPORT' && (
                    <div className="grid gap-2 sm:grid-cols-2">
                      <select
                        value={passportAppType}
                        onChange={(e) => setPassportAppType(e.target.value)}
                        className="hk-input-sm"
                      >
                        <option value="NEW">NEW</option>
                        <option value="RENEWAL">RENEWAL</option>
                        <option value="REISSUE">REISSUE</option>
                        <option value="CORRECTION">CORRECTION</option>
                      </select>
                      <input
                        type="text"
                        value={officeCity}
                        onChange={(e) => setOfficeCity(e.target.value)}
                        placeholder="PSK / Office City"
                        className="hk-input-sm"
                      />
                    </div>
                  )}

                  {serviceType === 'HOTEL' && (
                    <div className="grid gap-2 sm:grid-cols-6">
                      <input
                        type="text"
                        required
                        value={hotelName}
                        onChange={(e) => setHotelName(e.target.value)}
                        placeholder="Hotel Name *"
                        className="hk-input-sm sm:col-span-2"
                      />
                      <input
                        type="text"
                        required
                        value={hotelCity}
                        onChange={(e) => setHotelCity(e.target.value)}
                        placeholder="City *"
                        className="hk-input-sm"
                      />
                      <input
                        type="date"
                        required
                        value={checkIn}
                        onChange={(e) => setCheckIn(e.target.value)}
                        title="Check-in *"
                        className="hk-input-sm num"
                      />
                      <input
                        type="date"
                        required
                        value={checkOut}
                        onChange={(e) => setCheckOut(e.target.value)}
                        title="Check-out *"
                        className="hk-input-sm num"
                      />
                      <div className="flex gap-1.5">
                        <input
                          type="number"
                          min={1}
                          value={rooms}
                          onChange={(e) => setRooms(e.target.value)}
                          placeholder="Rooms"
                          className="hk-input-sm num w-16"
                        />
                        <input
                          type="text"
                          value={mealPlan}
                          onChange={(e) => setMealPlan(e.target.value)}
                          placeholder="Meal"
                          className="hk-input-sm min-w-0 flex-1"
                        />
                      </div>
                    </div>
                  )}

                  {serviceType === 'PACKAGE' && (
                    <div className="grid gap-2 sm:grid-cols-4">
                      <input
                        type="text"
                        required
                        value={packageName}
                        onChange={(e) => setPackageName(e.target.value)}
                        placeholder="Package Name *"
                        className="hk-input-sm"
                      />
                      <input
                        type="number"
                        min={1}
                        required
                        value={nights}
                        onChange={(e) => setNights(e.target.value)}
                        placeholder="Nights *"
                        className="hk-input-sm num"
                      />
                      <input
                        type="text"
                        value={svcDestination}
                        onChange={(e) => setSvcDestination(e.target.value)}
                        placeholder="Destination"
                        className="hk-input-sm"
                      />
                      <input
                        type="text"
                        value={inclusionsText}
                        onChange={(e) => setInclusionsText(e.target.value)}
                        placeholder="Inclusions (comma-separated)"
                        className="hk-input-sm"
                      />
                    </div>
                  )}

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={savingSvc || !writeAllowed}
                      className="hk-btn hk-btn-sm hk-btn-primary"
                    >
                      {savingSvc
                        ? 'Saving...'
                        : editingService
                          ? 'Update Service'
                          : 'Add Service'}
                    </button>
                    {editingService && (
                      <button
                        type="button"
                        onClick={() => {
                          setEditingService(null);
                          setSvcDesc('');
                        }}
                        className="hk-btn hk-btn-sm hk-btn-outline"
                      >
                        Cancel Edit
                      </button>
                    )}
                  </div>
                </form>

                {!detail.services || detail.services.length === 0 ? (
                  <p className="text-xs text-muted">
                    No services added to this booking yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detail.services.map((s) => (
                      <div
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--radius-ctrl)] border border-border px-3.5 py-2.5 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-text">
                            <span className="mr-1.5 rounded-full bg-primary-soft px-2 py-0.5 text-[10.5px] font-extrabold text-primary">
                              {s.serviceType} · {s.scope}
                            </span>
                            {s.description}
                          </p>
                          <p className="num mt-1 text-[11px] text-muted">
                            {JSON.stringify(s.details)}
                          </p>
                        </div>
                        <div className="flex gap-1.5">
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => startEditService(s)}
                            className="hk-btn hk-btn-sm hk-btn-outline h-7 px-2.5 text-[11px]"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => setDeletingSvc(s)}
                            className="hk-btn hk-btn-sm hk-btn-danger h-7 px-2.5 text-[11px]"
                          >
                            Delete
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Linked Invoices */}
              <div>
                <h3 className="mb-2.5 text-[11px] font-extrabold uppercase tracking-[0.12em] text-faint">
                  Booking Invoices ({detail.invoices?.length ?? 0})
                </h3>
                {!detail.invoices || detail.invoices.length === 0 ? (
                  <p className="text-xs text-muted">
                    No invoices linked to this booking yet.
                  </p>
                ) : (
                  <div className="space-y-2">
                    {detail.invoices.map((inv) => (
                      <button
                        key={inv.id}
                        type="button"
                        onClick={() => navigateTo('invoices', inv.id)}
                        className="flex w-full items-center justify-between rounded-[var(--radius-ctrl)] border border-border px-3.5 py-2.5 text-left text-xs transition-colors hover:bg-surface-2"
                      >
                        <span className="font-semibold text-text">
                          <span className="num">{inv.number}</span> (
                          {inv.docType})
                        </span>
                        <div className="flex items-center gap-2.5">
                          <span className="num font-bold text-text">
                            {formatPaise(inv.total)}
                          </span>
                          <PaymentStatusBadge
                            status={inv.paymentStatus}
                            cancelled={Boolean(inv.cancelledAt)}
                          />
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Bookings List */}
      <section className="hk-card">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setAppliedSearch(search.trim());
          }}
          className="flex flex-wrap items-center gap-2.5 border-b border-border px-4 py-3.5"
        >
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by booking title, destination, or client..."
            className="hk-input-sm min-w-[220px] flex-1"
          />
          <label className="flex items-center gap-1.5 text-xs font-semibold text-text-2">
            <input
              type="checkbox"
              checked={upcomingOnly}
              onChange={(e) => {
                setUpcomingOnly(e.target.checked);
                setPage(1);
              }}
              className="accent-primary"
            />
            Upcoming only
          </label>
          <button type="submit" className="hk-btn hk-btn-sm hk-btn-outline">
            Search
          </button>
        </form>

        {loading ? (
          <div className="p-4">
            <LoadingSkeleton rows={4} />
          </div>
        ) : bookings.length === 0 ? (
          <div className="p-4">
            <EmptyState
              title="No bookings found"
              description="Create a booking to start adding travellers, services, and invoices."
            />
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="bg-surface-2/50">
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Ref / Title
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Client
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Destination
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Travel Dates
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Summary
                    </th>
                    <th className="px-4 pt-3.5 pb-2.5 text-right text-[10.5px] font-extrabold uppercase tracking-[0.12em] text-faint whitespace-nowrap">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr
                      key={b.id}
                      className="transition-colors hover:bg-surface-2"
                    >
                      <td className="border-t border-border px-4 py-[15px] text-[13px]">
                        <p className="font-semibold text-text">{b.title}</p>
                        <p className="num text-[10.5px] text-faint">
                          {b.id.slice(0, 8)}
                        </p>
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-text-2">
                        {b.client?.name || '—'}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                        {b.destination || '—'}
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-[13px] text-muted">
                        {formatDate(b.travelStart)} – {formatDate(b.travelEnd)}
                      </td>
                      <td className="num border-t border-border px-4 py-[15px] text-[12.5px] text-muted">
                        {b._count?.travellers ?? 0} pax ·{' '}
                        {b._count?.services ?? 0} svc ·{' '}
                        {b._count?.invoices ?? 0} inv
                      </td>
                      <td className="border-t border-border px-4 py-[15px] text-right">
                        <button
                          type="button"
                          onClick={() => navigateTo('bookings', b.id)}
                          className="hk-btn hk-btn-sm hk-btn-outline h-7 px-3 text-[11.5px]"
                        >
                          Open
                        </button>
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
        open={Boolean(removingTrav)}
        title="Remove Traveller"
        description={`Remove traveller "${removingTrav?.name}" from this booking?`}
        confirmLabel="Remove"
        tone="danger"
        onConfirm={() => void confirmRemoveTraveller()}
        onCancel={() => setRemovingTrav(null)}
      />

      <ConfirmDialog
        open={Boolean(deletingSvc)}
        title="Delete Booking Service"
        description={`Delete service "${deletingSvc?.description}" from this booking?`}
        confirmLabel="Delete"
        tone="danger"
        onConfirm={() => void confirmDeleteService()}
        onCancel={() => setDeletingSvc(null)}
      />
    </div>
  );
}
