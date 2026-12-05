import { Check, LogOut, Trash2, Upload } from 'lucide-react';
import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { CurrencyCode, FreelancerProfile } from '../types/invoice';
import { CURRENCY_OPTIONS } from '../utils/invoiceCalculations';
import { BLUEPRINT_LIMITS, isValidEmailAddress } from '../utils/validation';

interface ProfileSettingsViewProps {
  profile: FreelancerProfile;
  onSaveProfile: (updated: FreelancerProfile) => Promise<void>;
}

export function ProfileSettingsView({
  profile,
  onSaveProfile,
}: ProfileSettingsViewProps) {
  const { user, signOut } = useAuth();
  const [form, setForm] = useState<FreelancerProfile>(profile);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setForm(profile);
  }, [profile]);

  const handleLogoUpload = (e: ChangeEvent<HTMLInputElement>) => {
    setErrorMsg(null);
    const file = e.target.files?.[0];
    if (!file) return;

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setErrorMsg('Please upload a PNG, JPG, or WebP logo image.');
      return;
    }

    if (file.size > 140 * 1024) {
      setErrorMsg('Logo file must be under 140 KB.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      if (result.length > BLUEPRINT_LIMITS.MAX_LOGO_DATA_URL) {
        setErrorMsg('Encoded logo exceeds size limit. Please choose a smaller image.');
        return;
      }
      setForm((prev) => ({ ...prev, logoDataUrl: result }));
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!form.displayName.trim()) {
      setErrorMsg('Display name is required.');
      return;
    }
    if (!isValidEmailAddress(form.email.trim())) {
      setErrorMsg('Please enter a valid contact email.');
      return;
    }

    setSaving(true);
    try {
      await onSaveProfile(form);
      setSavedNotice(true);
      window.setTimeout(() => setSavedNotice(false), 2000);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors';
  const labelClass = 'block text-xs font-medium text-slate-600 mb-1.5';

  return (
    <div className="animate-page-enter max-w-[960px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Freelancer Profile & Branding
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Configure the name, company branding, logo, and default rates shown on your invoices and PDFs.
          </p>
        </div>

        <button
          type="button"
          onClick={() => void signOut()}
          className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Sign out ({user?.email})</span>
        </button>
      </div>

      <form
        onSubmit={handleSubmit}
        className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-6"
      >
        {/* Logo upload row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
          <div className="flex items-center gap-4">
            {form.logoDataUrl ? (
              <img
                src={form.logoDataUrl}
                alt="Freelancer business logo"
                referrerPolicy="no-referrer"
                className="w-14 h-14 object-contain rounded-lg border border-slate-200 bg-slate-50 p-1"
              />
            ) : (
              <div className="w-14 h-14 rounded-lg border border-dashed border-slate-300 bg-slate-50 flex items-center justify-center text-xs font-medium text-slate-400">
                Logo
              </div>
            )}
            <div>
              <p className="text-sm font-semibold text-slate-900">Invoice Brand Logo</p>
              <p className="text-xs text-slate-500 mt-0.5">
                Optional PNG or JPG under 140 KB shown at the top of your invoices.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer">
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload Logo</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleLogoUpload}
                className="sr-only"
              />
            </label>
            {form.logoDataUrl && (
              <button
                type="button"
                onClick={() => setForm((prev) => ({ ...prev, logoDataUrl: '' }))}
                aria-label="Remove logo"
                className="p-2 text-slate-400 hover:text-red-600 rounded-lg transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" aria-hidden="true" />
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="profile-display-name" className={labelClass}>
              Freelancer Display Name *
            </label>
            <input
              id="profile-display-name"
              type="text"
              required
              maxLength={BLUEPRINT_LIMITS.MAX_DISPLAY_NAME}
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
              placeholder="e.g. Saad Ullah"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="profile-company-name" className={labelClass}>
              Company / Agency Name (optional)
            </label>
            <input
              id="profile-company-name"
              type="text"
              maxLength={BLUEPRINT_LIMITS.MAX_COMPANY_NAME}
              value={form.companyName}
              onChange={(e) => setForm({ ...form, companyName: e.target.value })}
              placeholder="e.g. Northstar Interactive"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="profile-email" className={labelClass}>
              Billing Email
            </label>
            <input
              id="profile-email"
              type="email"
              maxLength={BLUEPRINT_LIMITS.MAX_EMAIL}
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="you@domain.com"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="profile-phone" className={labelClass}>
              Phone
            </label>
            <input
              id="profile-phone"
              type="tel"
              maxLength={BLUEPRINT_LIMITS.MAX_PHONE}
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="+1 (555) 234-5678"
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="profile-tax-id" className={labelClass}>
              Tax ID / VAT / NTN (optional)
            </label>
            <input
              id="profile-tax-id"
              type="text"
              maxLength={BLUEPRINT_LIMITS.MAX_TAX_ID}
              value={form.taxId}
              onChange={(e) => setForm({ ...form, taxId: e.target.value })}
              placeholder="Tax registration number"
              className={inputClass}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="profile-currency" className={labelClass}>
                Default Currency
              </label>
              <select
                id="profile-currency"
                value={form.defaultCurrency}
                onChange={(e) =>
                  setForm({ ...form, defaultCurrency: e.target.value as CurrencyCode })
                }
                className={`${inputClass} cursor-pointer`}
              >
                {CURRENCY_OPTIONS.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="profile-rate" className={labelClass}>
                Default Hourly Rate
              </label>
              <input
                id="profile-rate"
                type="number"
                min="0"
                step="any"
                value={form.defaultHourlyRate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    defaultHourlyRate:
                      e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value)),
                  })
                }
                className={`${inputClass} font-mono tabular-nums`}
              />
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="profile-address" className={labelClass}>
              Business Address
            </label>
            <textarea
              id="profile-address"
              rows={3}
              maxLength={BLUEPRINT_LIMITS.MAX_ADDRESS}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
              placeholder="Street, Suite, City, Country"
              className={inputClass}
            />
          </div>
        </div>

        {errorMsg && (
          <p role="alert" className="text-xs font-medium text-red-700">
            {errorMsg}
          </p>
        )}

        <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-100">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check className="w-3.5 h-3.5" aria-hidden="true" />
              Profile saved
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="btn-press px-5 py-2.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Business Settings'}
          </button>
        </div>
      </form>
    </div>
  );
}
