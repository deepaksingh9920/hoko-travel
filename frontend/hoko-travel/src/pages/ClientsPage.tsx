import { useEffect, useState } from 'react';
import { ConfirmDialog } from '../components/ui/ConfirmDialog';
import {
  EmptyState,
  ErrorBanner,
  LoadingSkeleton,
  PaginationBar,
} from '../components/ui/FeedbackStates';
import { ApiError, api } from '../lib/api';
import { formatDate, INDIAN_STATES } from '../lib/format';
import { navigateTo } from '../lib/router';
import type { Client } from '../lib/types';

interface ClientsPageProps {
  selectedClientId?: string;
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function ClientsPage({
  selectedClientId,
  writeAllowed,
  onNotify,
}: ClientsPageProps) {
  const [clients, setClients] = useState<Client[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [search, setSearch] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshTick, setRefreshTick] = useState(0);

  const [showForm, setShowForm] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [address, setAddress] = useState('');
  const [saving, setSaving] = useState(false);

  const [detailClient, setDetailClient] = useState<Client | null>(null);
  const [deletingClient, setDeletingClient] = useState<Client | null>(null);
  const [deletingBusy, setDeletingBusy] = useState(false);

  useEffect(() => {
    let active = true;
    api
      .listClients({ page, limit: 15, search: appliedSearch })
      .then((res) => {
        if (!active) return;
        setClients(res.items);
        setTotalPages(res.meta.totalPages);
        setTotal(res.meta.total);
        setError(null);
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError ? err.message : 'Failed to load clients',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [page, appliedSearch, refreshTick]);

  useEffect(() => {
    if (!selectedClientId) {
      return;
    }
    let active = true;
    api
      .getClient(selectedClientId)
      .then((c) => {
        if (active) setDetailClient(c);
      })
      .catch((err: unknown) => {
        if (active) {
          onNotify(
            'error',
            err instanceof ApiError ? err.message : 'Client not found',
          );
        }
      });
    return () => {
      active = false;
    };
  }, [selectedClientId, refreshTick, onNotify]);

  const visibleDetail = selectedClientId ? detailClient : null;

  const openCreateForm = () => {
    setEditingClient(null);
    setName('');
    setPhone('');
    setEmail('');
    setGstin('');
    setStateCode('');
    setAddress('');
    setShowForm(true);
  };

  const openEditForm = (client: Client) => {
    setEditingClient(client);
    setName(client.name);
    setPhone(client.phone ?? '');
    setEmail(client.email ?? '');
    setGstin(client.gstin ?? '');
    setStateCode(client.stateCode ?? '');
    setAddress(client.address ?? '');
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      if (editingClient) {
        await api.updateClient(editingClient.id, {
          name: name.trim(),
          phone: phone.trim() || null,
          email: email.trim() || null,
          gstin: gstin.trim() ? gstin.trim().toUpperCase() : null,
          stateCode: stateCode || null,
          address: address.trim() || null,
        });
        onNotify('success', 'Client updated.');
      } else {
        await api.createClient({
          name: name.trim(),
          ...(phone.trim() ? { phone: phone.trim() } : {}),
          ...(email.trim() ? { email: email.trim() } : {}),
          ...(gstin.trim() ? { gstin: gstin.trim().toUpperCase() } : {}),
          ...(stateCode ? { stateCode } : {}),
          ...(address.trim() ? { address: address.trim() } : {}),
        });
        onNotify('success', 'Client created.');
      }
      setShowForm(false);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to save client';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingClient) return;
    setDeletingBusy(true);
    try {
      await api.deleteClient(deletingClient.id);
      onNotify('success', `Client "${deletingClient.name}" removed.`);
      if (detailClient?.id === deletingClient.id) {
        navigateTo('clients');
      }
      setDeletingClient(null);
      setRefreshTick((t) => t + 1);
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to delete client';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setDeletingBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-bold text-slate-900">Clients</h1>
          <p className="text-xs text-slate-500">
            Manage individual and corporate B2B travel clients (GSTIN optional)
          </p>
        </div>
        <button
          type="button"
          disabled={!writeAllowed}
          onClick={openCreateForm}
          className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          + Add Client
        </button>
      </div>

      {error && <ErrorBanner message={error} />}

      {showForm && (
        <section className="rounded-xl border border-slate-300 bg-white p-5 shadow-xs">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              {editingClient ? `Edit Client: ${editingClient.name}` : 'New Client'}
            </h2>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="text-xs text-slate-500 hover:text-slate-900"
            >
              Close
            </button>
          </div>
          <form onSubmit={handleSave} className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Client Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Rohan Mehta"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Phone
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+919820012345"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Email
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="rohan@example.com"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                GSTIN (optional for individuals)
              </label>
              <input
                type="text"
                maxLength={15}
                value={gstin}
                onChange={(e) => setGstin(e.target.value)}
                placeholder="27AABCU9603R1ZM"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                State
              </label>
              <select
                value={stateCode}
                onChange={(e) => setStateCode(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                <option value="">Auto / Select State</option>
                {INDIAN_STATES.map((s) => (
                  <option key={s.code} value={s.code}>
                    {s.code} — {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Address
              </label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Powai, Mumbai"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
            <div className="flex gap-2 sm:col-span-2">
              <button
                type="submit"
                disabled={saving}
                className="rounded-lg bg-slate-900 px-5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {saving
                  ? 'Saving...'
                  : editingClient
                    ? 'Save Changes'
                    : 'Create Client'}
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
            </div>
          </form>
        </section>
      )}

      {visibleDetail && (
        <section className="rounded-xl border border-indigo-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {visibleDetail.name}
              </h2>
              <p className="text-xs text-slate-600">
                Phone: {visibleDetail.phone || '—'} · Email:{' '}
                {visibleDetail.email || '—'} · GSTIN:{' '}
                {visibleDetail.gstin || 'Unregistered'} · State:{' '}
                {visibleDetail.stateCode || '—'}
              </p>
              {visibleDetail.address && (
                <p className="mt-1 text-xs text-slate-500">
                  {visibleDetail.address}
                </p>
              )}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={!writeAllowed}
                onClick={() => openEditForm(visibleDetail)}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40"
              >
                Edit
              </button>
              <button
                type="button"
                onClick={() => navigateTo('clients')}
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs text-slate-600"
              >
                Back to List
              </button>
            </div>
          </div>

          <div className="mt-4">
            <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Recent Bookings ({visibleDetail.bookings?.length ?? 0})
            </h3>
            {!visibleDetail.bookings || visibleDetail.bookings.length === 0 ? (
              <p className="text-xs text-slate-500">
                No bookings for this client yet.
              </p>
            ) : (
              <div className="space-y-1.5">
                {visibleDetail.bookings.map((b) => (
                  <button
                    key={b.id}
                    type="button"
                    onClick={() => navigateTo('bookings', b.id)}
                    className="flex w-full items-center justify-between rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 text-left text-xs hover:bg-slate-100"
                  >
                    <span className="font-semibold text-slate-900">
                      {b.title}
                    </span>
                    <span className="text-slate-500">
                      {b.destination || '—'} · {formatDate(b.travelStart)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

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
            placeholder="Search by client name, phone, email, or GSTIN..."
            className="min-w-[240px] flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-xs"
          />
          <button
            type="submit"
            className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            Search
          </button>
          {appliedSearch && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setAppliedSearch('');
                setPage(1);
              }}
              className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-slate-600"
            >
              Clear
            </button>
          )}
        </form>

        {loading ? (
          <LoadingSkeleton rows={4} />
        ) : clients.length === 0 ? (
          <EmptyState
            title="No clients found"
            description="Add your first client or adjust your search filter."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Client Name</th>
                    <th className="py-2 pr-3 font-semibold">Phone</th>
                    <th className="py-2 pr-3 font-semibold">Email</th>
                    <th className="py-2 pr-3 font-semibold">GSTIN</th>
                    <th className="py-2 pr-3 font-semibold">State</th>
                    <th className="py-2 text-right font-semibold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {clients.map((client) => (
                    <tr key={client.id} className="hover:bg-slate-50">
                      <td className="py-2.5 pr-3 font-semibold text-slate-900">
                        {client.name}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {client.phone || '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {client.email || '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {client.gstin || '—'}
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {client.stateCode || '—'}
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1.5">
                          <button
                            type="button"
                            onClick={() => navigateTo('clients', client.id)}
                            className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100"
                          >
                            View
                          </button>
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => openEditForm(client)}
                            className="rounded border border-slate-300 px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            disabled={!writeAllowed}
                            onClick={() => setDeletingClient(client)}
                            className="rounded border border-rose-200 px-2 py-1 text-[11px] font-medium text-rose-700 hover:bg-rose-50 disabled:opacity-40"
                          >
                            Delete
                          </button>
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
        open={Boolean(deletingClient)}
        title="Soft-Delete Client"
        description={`Delete client "${deletingClient?.name}"? Existing bookings and invoices remain intact in the database.`}
        confirmLabel="Delete Client"
        tone="danger"
        busy={deletingBusy}
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeletingClient(null)}
      />
    </div>
  );
}
