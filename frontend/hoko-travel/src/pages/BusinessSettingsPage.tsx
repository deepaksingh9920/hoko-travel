import { useEffect, useState } from 'react';
import { ErrorBanner, LoadingSkeleton } from '../components/ui/FeedbackStates';
import { ApiError, api } from '../lib/api';
import { INDIAN_STATES } from '../lib/format';
import type { BusinessDetails, MembershipRole } from '../lib/types';

interface BusinessSettingsPageProps {
  role: MembershipRole;
  writeAllowed: boolean;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
  onBusinessUpdated: () => void;
}

export function BusinessSettingsPage({
  role,
  writeAllowed,
  onNotify,
  onBusinessUpdated,
}: BusinessSettingsPageProps) {
  const [business, setBusiness] = useState<BusinessDetails | null>(null);
  const [loading, setLoading] = useState(role === 'OWNER');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [gstin, setGstin] = useState('');
  const [stateCode, setStateCode] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [upiId, setUpiId] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNo, setBankAccountNo] = useState('');
  const [bankIfsc, setBankIfsc] = useState('');
  const [invoicePrefix, setInvoicePrefix] = useState('INV');
  const [proformaPrefix, setProformaPrefix] = useState('PI');
  const [receiptPrefix, setReceiptPrefix] = useState('RCP');
  const [defaultDueDays, setDefaultDueDays] = useState('7');
  const [roundOff, setRoundOff] = useState(true);
  const [terms, setTerms] = useState('');

  useEffect(() => {
    if (role !== 'OWNER') {
      return;
    }

    let active = true;
    api
      .getCurrentBusiness()
      .then((b) => {
        if (!active) return;
        setBusiness(b);
        setName(b.name);
        setGstin(b.gstin ?? '');
        setStateCode(b.stateCode ?? '');
        setAddress(b.address ?? '');
        setPhone(b.phone ?? '');
        setEmail(b.email ?? '');
        setUpiId(b.upiId ?? '');
        setBankName(b.bankName ?? '');
        setBankAccountNo(b.bankAccountNo ?? '');
        setBankIfsc(b.bankIfsc ?? '');
        setInvoicePrefix(b.invoicePrefix);
        setProformaPrefix(b.proformaPrefix);
        setReceiptPrefix(b.receiptPrefix);
        setDefaultDueDays(String(b.defaultDueDays));
        setRoundOff(b.roundOff);
        setTerms(b.terms ?? '');
      })
      .catch((err: unknown) => {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Failed to load business settings',
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [role]);

  if (role !== 'OWNER') {
    return (
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
        <strong>Access Restricted:</strong> Only business <strong>OWNER</strong>{' '}
        accounts can access or edit Business Settings.
      </div>
    );
  }

  if (loading) {
    return <LoadingSkeleton rows={5} />;
  }

  if (error && !business) {
    return <ErrorBanner message={error} />;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsedDueDays = Number(defaultDueDays);
    if (
      !Number.isInteger(parsedDueDays) ||
      parsedDueDays < 0 ||
      parsedDueDays > 365
    ) {
      setError('Default due days must be an integer between 0 and 365.');
      return;
    }

    setSaving(true);
    try {
      const updated = await api.updateCurrentBusiness({
        name: name.trim(),
        gstin: gstin.trim() ? gstin.trim().toUpperCase() : null,
        stateCode: stateCode || null,
        address: address.trim() || null,
        phone: phone.trim() || null,
        email: email.trim() || null,
        upiId: upiId.trim() || null,
        bankName: bankName.trim() || null,
        bankAccountNo: bankAccountNo.trim() || null,
        bankIfsc: bankIfsc.trim() ? bankIfsc.trim().toUpperCase() : null,
        invoicePrefix: invoicePrefix.trim().toUpperCase(),
        proformaPrefix: proformaPrefix.trim().toUpperCase(),
        receiptPrefix: receiptPrefix.trim().toUpperCase(),
        defaultDueDays: parsedDueDays,
        roundOff,
        terms: terms.trim() || null,
      });
      setBusiness(updated);
      onBusinessUpdated();
      onNotify('success', 'Business settings saved.');
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : 'Failed to save settings';
      setError(msg);
      onNotify('error', msg);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-lg font-bold text-slate-900">Business Settings</h1>
        <p className="text-xs text-slate-500">
          Manage GST registration, bank & UPI details, numbering prefixes, and
          invoice defaults.
        </p>
      </div>

      {error && <ErrorBanner message={error} />}

      <form
        onSubmit={handleSave}
        className="space-y-6 rounded-xl border border-slate-200 bg-white p-6"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Business Name *
            </label>
            <input
              type="text"
              required
              disabled={!writeAllowed}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              GSTIN
            </label>
            <input
              type="text"
              maxLength={15}
              disabled={!writeAllowed}
              value={gstin}
              onChange={(e) => setGstin(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              State
            </label>
            <select
              disabled={!writeAllowed}
              value={stateCode}
              onChange={(e) => setStateCode(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            >
              <option value="">Select state...</option>
              {INDIAN_STATES.map((s) => (
                <option key={s.code} value={s.code}>
                  {s.code} — {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Phone
            </label>
            <input
              type="tel"
              disabled={!writeAllowed}
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Email
            </label>
            <input
              type="email"
              disabled={!writeAllowed}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Address
            </label>
            <input
              type="text"
              disabled={!writeAllowed}
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Bank & UPI Details
          </h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                UPI ID
              </label>
              <input
                type="text"
                disabled={!writeAllowed}
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Bank Name
              </label>
              <input
                type="text"
                disabled={!writeAllowed}
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Bank Account No
              </label>
              <input
                type="text"
                disabled={!writeAllowed}
                value={bankAccountNo}
                onChange={(e) => setBankAccountNo(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                IFSC Code
              </label>
              <input
                type="text"
                maxLength={11}
                disabled={!writeAllowed}
                value={bankIfsc}
                onChange={(e) => setBankIfsc(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase disabled:bg-slate-50"
              />
            </div>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4">
          <h2 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
            Document Prefixes & Billing Defaults
          </h2>
          <div className="grid gap-4 sm:grid-cols-4">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Invoice Prefix
              </label>
              <input
                type="text"
                required
                disabled={!writeAllowed}
                value={invoicePrefix}
                onChange={(e) => setInvoicePrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Proforma Prefix
              </label>
              <input
                type="text"
                required
                disabled={!writeAllowed}
                value={proformaPrefix}
                onChange={(e) => setProformaPrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Receipt Prefix
              </label>
              <input
                type="text"
                required
                disabled={!writeAllowed}
                value={receiptPrefix}
                onChange={(e) => setReceiptPrefix(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm uppercase disabled:bg-slate-50"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-700">
                Default Due Days
              </label>
              <input
                type="number"
                min={0}
                max={365}
                disabled={!writeAllowed}
                value={defaultDueDays}
                onChange={(e) => setDefaultDueDays(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
              />
            </div>
          </div>

          <div className="mt-3 flex items-center gap-2">
            <input
              id="roundOffToggle"
              type="checkbox"
              disabled={!writeAllowed}
              checked={roundOff}
              onChange={(e) => setRoundOff(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300"
            />
            <label htmlFor="roundOffToggle" className="text-xs text-slate-700">
              Enable automatic nearest-rupee round-off on invoices
            </label>
          </div>

          <div className="mt-3">
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Terms & Conditions
            </label>
            <textarea
              rows={3}
              disabled={!writeAllowed}
              value={terms}
              onChange={(e) => setTerms(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:bg-slate-50"
            />
          </div>
        </div>

        {business && (
          <div className="grid gap-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600 sm:grid-cols-5">
            <div>
              Country: <strong>{business.country}</strong>
            </div>
            <div>
              Currency: <strong>{business.currency}</strong>
            </div>
            <div>
              Locale: <strong>{business.locale}</strong>
            </div>
            <div>
              Timezone: <strong>{business.timezone}</strong>
            </div>
            <div>
              FY Start Month: <strong>April ({business.financialYearStartMonth})</strong>
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving || !writeAllowed}
          className="rounded-lg bg-slate-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Business Settings'}
        </button>
      </form>
    </div>
  );
}
