import { BookmarkPlus, Check, ChevronDown, ChevronUp, Copy, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { generateId, profileToPartyDetails } from '../data/defaultInvoices';
import {
  ClientRecord,
  DiscountType,
  FreelancerProfile,
  Invoice,
  LineItem,
  PartyDetails,
} from '../types/invoice';
import {
  CURRENCY_OPTIONS,
  calculateInvoiceTotals,
  formatCurrency,
} from '../utils/invoiceCalculations';
import { BLUEPRINT_LIMITS } from '../utils/validation';

interface InvoiceEditorProps {
  invoice: Invoice;
  allInvoices: Invoice[];
  profile: FreelancerProfile;
  savedClients: ClientRecord[];
  onChange: (updated: Invoice) => void;
  onSelectInvoice: (id: string) => void;
  onDuplicateInvoice: (invoice: Invoice) => void;
  onSaveClientFromInvoice: (to: PartyDetails) => Promise<string>;
}

export function InvoiceEditor({
  invoice,
  allInvoices,
  profile,
  savedClients,
  onChange,
  onSelectInvoice,
  onDuplicateInvoice,
  onSaveClientFromInvoice,
}: InvoiceEditorProps) {
  const [fromExpanded, setFromExpanded] = useState(false);
  const [clientSavedNotice, setClientSavedNotice] = useState(false);
  const [savingClient, setSavingClient] = useState(false);

  const totals = calculateInvoiceTotals(invoice);
  const isLocked = invoice.status === 'cancelled';

  const updateField = <K extends keyof Invoice>(field: K, value: Invoice[K]) => {
    if (isLocked) return;
    onChange({
      ...invoice,
      [field]: value,
      updatedAt: new Date().toISOString(),
    });
  };

  const updateFrom = (field: keyof PartyDetails, value: string) => {
    updateField('from', {
      ...invoice.from,
      [field]: value,
    });
  };

  const updateTo = (field: keyof PartyDetails, value: string) => {
    updateField('to', {
      ...invoice.to,
      [field]: value,
    });
  };

  const handleSelectSavedClient = (clientId: string) => {
    if (!clientId || isLocked) return;
    const match = savedClients.find((c) => c.id === clientId);
    if (match) {
      onChange({
        ...invoice,
        clientId: match.id,
        to: {
          name: match.name,
          company: match.company,
          contactName: match.company || match.name,
          email: match.email,
          phone: match.phone,
          address: match.address,
          taxId: match.taxId,
        },
        updatedAt: new Date().toISOString(),
      });
    }
  };

  const handleSaveCurrentClient = async () => {
    if (!invoice.to.name.trim() || savingClient) return;
    setSavingClient(true);
    try {
      const clientId = await onSaveClientFromInvoice(invoice.to);
      if (clientId && clientId !== invoice.clientId) {
        updateField('clientId', clientId);
      }
      setClientSavedNotice(true);
      window.setTimeout(() => setClientSavedNotice(false), 1800);
    } finally {
      setSavingClient(false);
    }
  };

  const handleApplyProfileBranding = () => {
    if (isLocked) return;
    updateField('from', profileToPartyDetails(profile));
  };

  const updateLineItem = (
    itemId: string,
    field: keyof Omit<LineItem, 'id'>,
    value: string | number
  ) => {
    const nextItems = invoice.items.map((item) =>
      item.id === itemId ? { ...item, [field]: value } : item
    );
    updateField('items', nextItems);
  };

  const addLineItem = () => {
    if (isLocked || invoice.items.length >= BLUEPRINT_LIMITS.MAX_LINE_ITEMS) return;
    updateField('items', [
      ...invoice.items,
      {
        id: generateId(),
        description: '',
        quantity: 1,
        rate: profile.defaultHourlyRate || 0,
      },
    ]);
  };

  const removeLineItem = (itemId: string) => {
    if (isLocked) return;
    if (invoice.items.length <= 1) {
      updateField('items', [
        {
          id: generateId(),
          description: '',
          quantity: 1,
          rate: 0,
        },
      ]);
      return;
    }
    updateField(
      'items',
      invoice.items.filter((item) => item.id !== itemId)
    );
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:bg-slate-100 disabled:text-slate-500 transition-colors';
  const labelClass = 'block text-xs font-medium text-slate-600 mb-1.5';

  return (
    <div className="animate-page-enter space-y-8 pb-12">
      {/* Active Invoice Selector & Duplicate Strip */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-5 border-b border-slate-200">
        <div className="flex items-center gap-3 min-w-0">
          <label htmlFor="active-invoice-select" className="text-xs font-medium text-slate-500 shrink-0">
            Editing
          </label>
          <select
            id="active-invoice-select"
            value={invoice.id}
            onChange={(e) => onSelectInvoice(e.target.value)}
            className="px-3 py-1.5 text-sm font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 max-w-[240px] truncate cursor-pointer"
          >
            {allInvoices.map((inv) => (
              <option key={inv.id} value={inv.id}>
                {inv.invoiceNumber || 'Untitled'} — {inv.to.name || 'No client'}
              </option>
            ))}
          </select>
        </div>

        <button
          type="button"
          onClick={() => onDuplicateInvoice(invoice)}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Copy className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Duplicate</span>
        </button>
      </div>

      {isLocked && (
        <div className="p-3.5 bg-slate-100 border border-slate-300 rounded-lg text-xs text-slate-700">
          This invoice is marked <strong>Cancelled</strong> and locked for audit integrity. Click <strong>Duplicate</strong> above to create a revised Draft.
        </div>
      )}

      {/* Section 1: Invoice Details */}
      <section aria-labelledby="section-details-heading" className="space-y-4">
        <h2
          id="section-details-heading"
          className="font-display text-sm font-semibold text-slate-900"
        >
          Invoice Details
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="invoice-number" className={labelClass}>
              Invoice Number
            </label>
            <input
              id="invoice-number"
              type="text"
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_INVOICE_NUMBER}
              value={invoice.invoiceNumber}
              onChange={(e) => updateField('invoiceNumber', e.target.value)}
              placeholder="INV-2026-001"
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="invoice-currency" className={labelClass}>
              Currency
            </label>
            <select
              id="invoice-currency"
              disabled={isLocked}
              value={invoice.currency}
              onChange={(e) =>
                updateField('currency', e.target.value as Invoice['currency'])
              }
              className={`${inputClass} cursor-pointer`}
            >
              {CURRENCY_OPTIONS.map((opt) => (
                <option key={opt.code} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="issue-date" className={labelClass}>
              Issue Date
            </label>
            <input
              id="issue-date"
              type="date"
              disabled={isLocked}
              value={invoice.issueDate}
              onChange={(e) => updateField('issueDate', e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>

          <div>
            <label htmlFor="due-date" className={labelClass}>
              Due Date
            </label>
            <input
              id="due-date"
              type="date"
              disabled={isLocked}
              value={invoice.dueDate}
              onChange={(e) => updateField('dueDate', e.target.value)}
              className={`${inputClass} font-mono`}
            />
          </div>
        </div>
      </section>

      <hr className="border-slate-200" />

      {/* Section 2: From (Freelancer Branding) */}
      <section aria-labelledby="section-from-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2
              id="section-from-heading"
              className="font-display text-sm font-semibold text-slate-900"
            >
              From (Freelancer & Branding)
            </h2>
            {!fromExpanded && (
              <p className="text-xs text-slate-500 mt-0.5 truncate max-w-md">
                {invoice.from.name || 'Add your name'}
                {invoice.from.company ? ` · ${invoice.from.company}` : ''}
                {invoice.from.email ? ` · ${invoice.from.email}` : ''}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setFromExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>{fromExpanded ? 'Hide' : 'Edit'}</span>
            {fromExpanded ? (
              <ChevronUp className="w-3.5 h-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {fromExpanded && (
          <div className="space-y-4 pt-1">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="from-name" className={labelClass}>
                  Freelancer Display Name
                </label>
                <input
                  id="from-name"
                  type="text"
                  disabled={isLocked}
                  maxLength={BLUEPRINT_LIMITS.MAX_DISPLAY_NAME}
                  value={invoice.from.name}
                  onChange={(e) => updateFrom('name', e.target.value)}
                  placeholder="Saad Ullah"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="from-company" className={labelClass}>
                  Company / Agency Name
                </label>
                <input
                  id="from-company"
                  type="text"
                  disabled={isLocked}
                  maxLength={BLUEPRINT_LIMITS.MAX_COMPANY_NAME}
                  value={invoice.from.company ?? invoice.from.contactName}
                  onChange={(e) => updateFrom('company', e.target.value)}
                  placeholder="Optional studio or agency"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="from-email" className={labelClass}>
                  Email
                </label>
                <input
                  id="from-email"
                  type="email"
                  disabled={isLocked}
                  maxLength={BLUEPRINT_LIMITS.MAX_EMAIL}
                  value={invoice.from.email}
                  onChange={(e) => updateFrom('email', e.target.value)}
                  placeholder="you@domain.com"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="from-phone" className={labelClass}>
                  Phone
                </label>
                <input
                  id="from-phone"
                  type="tel"
                  disabled={isLocked}
                  maxLength={BLUEPRINT_LIMITS.MAX_PHONE}
                  value={invoice.from.phone}
                  onChange={(e) => updateFrom('phone', e.target.value)}
                  placeholder="+1 (555) 234-5678"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="from-tax-id" className={labelClass}>
                  Tax ID / EIN (optional)
                </label>
                <input
                  id="from-tax-id"
                  type="text"
                  disabled={isLocked}
                  maxLength={BLUEPRINT_LIMITS.MAX_TAX_ID}
                  value={invoice.from.taxId}
                  onChange={(e) => updateFrom('taxId', e.target.value)}
                  placeholder="Tax ID"
                  className={inputClass}
                />
              </div>
            </div>
            <div>
              <label htmlFor="from-address" className={labelClass}>
                Business Address
              </label>
              <textarea
                id="from-address"
                rows={2}
                disabled={isLocked}
                maxLength={BLUEPRINT_LIMITS.MAX_ADDRESS}
                value={invoice.from.address}
                onChange={(e) => updateFrom('address', e.target.value)}
                placeholder="Street, City, Country"
                className={inputClass}
              />
            </div>

            {!isLocked && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleApplyProfileBranding}
                  className="text-xs font-medium text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Sync from Business Settings
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      <hr className="border-slate-200" />

      {/* Section 3: Bill To (Client Details) */}
      <section aria-labelledby="section-client-heading" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2
            id="section-client-heading"
            className="font-display text-sm font-semibold text-slate-900"
          >
            Bill To (Client Details)
          </h2>

          <div className="flex flex-wrap items-center gap-2">
            {savedClients.length > 0 && (
              <select
                aria-label="Fill from saved client"
                disabled={isLocked}
                defaultValue=""
                onChange={(e) => {
                  handleSelectSavedClient(e.target.value);
                  e.target.value = '';
                }}
                className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 rounded-md text-slate-700 hover:border-slate-300 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
              >
                <option value="" disabled>
                  Fill from saved client...
                </option>
                {savedClients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                    {client.company ? ` (${client.company})` : ''}
                  </option>
                ))}
              </select>
            )}

            {!isLocked && invoice.to.name.trim() && (
              <button
                type="button"
                disabled={savingClient}
                onClick={() => void handleSaveCurrentClient()}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md transition-colors cursor-pointer"
              >
                {clientSavedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Saved</span>
                  </>
                ) : (
                  <>
                    <BookmarkPlus className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Save Client</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="to-name" className={labelClass}>
              Client Name
            </label>
            <input
              id="to-name"
              type="text"
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_DISPLAY_NAME}
              value={invoice.to.name}
              onChange={(e) => updateTo('name', e.target.value)}
              placeholder="Jane Doe"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="to-company" className={labelClass}>
              Client Company
            </label>
            <input
              id="to-company"
              type="text"
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_COMPANY_NAME}
              value={invoice.to.company ?? ''}
              onChange={(e) => updateTo('company', e.target.value)}
              placeholder="Acme Corporation"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="to-email" className={labelClass}>
              Client Email
            </label>
            <input
              id="to-email"
              type="email"
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_EMAIL}
              value={invoice.to.email}
              onChange={(e) => updateTo('email', e.target.value)}
              placeholder="ap@client.com"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="to-phone" className={labelClass}>
              Client Phone
            </label>
            <input
              id="to-phone"
              type="tel"
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_PHONE}
              value={invoice.to.phone}
              onChange={(e) => updateTo('phone', e.target.value)}
              placeholder="+1 (212) 555-0190"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label htmlFor="to-address" className={labelClass}>
              Billing Address
            </label>
            <textarea
              id="to-address"
              rows={2}
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_ADDRESS}
              value={invoice.to.address}
              onChange={(e) => updateTo('address', e.target.value)}
              placeholder="Street, Suite, City, Postal Code"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="to-tax-id" className={labelClass}>
              Client VAT / Tax ID (optional)
            </label>
            <input
              id="to-tax-id"
              type="text"
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_TAX_ID}
              value={invoice.to.taxId}
              onChange={(e) => updateTo('taxId', e.target.value)}
              placeholder="VAT / Tax ID"
              className={inputClass}
            />
          </div>
        </div>
      </section>

      <hr className="border-slate-200" />

      {/* Section 4: Line Items */}
      <section aria-labelledby="section-items-heading" className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="section-items-heading"
            className="font-display text-sm font-semibold text-slate-900"
          >
            Line Items ({invoice.items.length}/{BLUEPRINT_LIMITS.MAX_LINE_ITEMS})
          </h2>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            Subtotal: {formatCurrency(totals.subtotal, invoice.currency)}
          </span>
        </div>

        <div className="space-y-3">
          <div className="hidden sm:grid sm:grid-cols-12 gap-2.5 px-1 text-xs font-medium text-slate-500">
            <div className="col-span-6">Description</div>
            <div className="col-span-2 text-right">Qty / Hrs</div>
            <div className="col-span-2 text-right">Rate</div>
            <div className="col-span-2 text-right">Amount</div>
          </div>

          {invoice.items.map((item, idx) => {
            const lineAmount =
              Math.max(0, Number(item.quantity) || 0) *
              Math.max(0, Number(item.rate) || 0);

            return (
              <div
                key={item.id}
                className="grid grid-cols-12 gap-2.5 items-start py-2 border-b border-slate-100 last:border-b-0"
              >
                <div className="col-span-12 sm:col-span-6">
                  <label className="sm:hidden text-xs text-slate-500 mb-1 block">
                    Description
                  </label>
                  <input
                    type="text"
                    disabled={isLocked}
                    maxLength={300}
                    aria-label={`Item ${idx + 1} description`}
                    value={item.description}
                    onChange={(e) =>
                      updateLineItem(item.id, 'description', e.target.value)
                    }
                    placeholder="Service or project hours"
                    className={inputClass}
                  />
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="sm:hidden text-xs text-slate-500 mb-1 block">
                    Qty / Hrs
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    disabled={isLocked}
                    aria-label={`Item ${idx + 1} quantity`}
                    value={item.quantity}
                    onChange={(e) =>
                      updateLineItem(
                        item.id,
                        'quantity',
                        e.target.value === '' ? 0 : parseFloat(e.target.value)
                      )
                    }
                    className={`${inputClass} font-mono text-right tabular-nums`}
                  />
                </div>

                <div className="col-span-4 sm:col-span-2">
                  <label className="sm:hidden text-xs text-slate-500 mb-1 block">
                    Rate
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="any"
                    disabled={isLocked}
                    aria-label={`Item ${idx + 1} rate`}
                    value={item.rate}
                    onChange={(e) =>
                      updateLineItem(
                        item.id,
                        'rate',
                        e.target.value === '' ? 0 : parseFloat(e.target.value)
                      )
                    }
                    className={`${inputClass} font-mono text-right tabular-nums`}
                  />
                </div>

                <div className="col-span-4 sm:col-span-2 flex items-center justify-end gap-1.5 pt-2">
                  <span className="font-mono text-xs font-medium text-slate-800 tabular-nums truncate">
                    {formatCurrency(lineAmount, invoice.currency)}
                  </span>
                  {!isLocked && (
                    <button
                      type="button"
                      onClick={() => removeLineItem(item.id)}
                      aria-label={`Remove item ${idx + 1}`}
                      title="Remove line item"
                      className="p-1 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {!isLocked && (
          <button
            type="button"
            disabled={invoice.items.length >= BLUEPRINT_LIMITS.MAX_LINE_ITEMS}
            onClick={addLineItem}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Add Line Item</span>
          </button>
        )}
      </section>

      <hr className="border-slate-200" />

      {/* Section 5: Discount & Tax */}
      <section aria-labelledby="section-adjustments-heading" className="space-y-4">
        <h2
          id="section-adjustments-heading"
          className="font-display text-sm font-semibold text-slate-900"
        >
          Discounts & Tax
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="discount-value" className="text-xs font-medium text-slate-600">
                Discount
              </label>
              <div
                role="group"
                aria-label="Discount type"
                className="inline-flex items-center p-0.5 bg-slate-100 rounded-md border border-slate-200"
              >
                {(['percent', 'fixed'] as DiscountType[]).map((type) => (
                  <button
                    key={type}
                    type="button"
                    disabled={isLocked}
                    onClick={() => updateField('discountType', type)}
                    className={`px-2 py-0.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      invoice.discountType === type
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {type === 'percent' ? '%' : invoice.currency}
                  </button>
                ))}
              </div>
            </div>

            <input
              id="discount-value"
              type="number"
              min="0"
              max={invoice.discountType === 'percent' ? 100 : undefined}
              step="any"
              disabled={isLocked}
              value={invoice.discountValue}
              onChange={(e) =>
                updateField(
                  'discountValue',
                  e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value))
                )
              }
              className={`${inputClass} font-mono tabular-nums`}
            />
            {totals.discountAmount > 0 && (
              <p className="font-mono text-xs text-emerald-700 tabular-nums">
                -{formatCurrency(totals.discountAmount, invoice.currency)} applied
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label htmlFor="tax-label" className={labelClass}>
                  Tax Label
                </label>
                <input
                  id="tax-label"
                  type="text"
                  disabled={isLocked}
                  maxLength={BLUEPRINT_LIMITS.MAX_TAX_LABEL}
                  value={invoice.taxLabel}
                  onChange={(e) => updateField('taxLabel', e.target.value)}
                  placeholder="Tax / VAT"
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="tax-rate" className={labelClass}>
                  Rate (%)
                </label>
                <input
                  id="tax-rate"
                  type="number"
                  min="0"
                  max="100"
                  step="any"
                  disabled={isLocked}
                  value={invoice.taxRate}
                  onChange={(e) =>
                    updateField(
                      'taxRate',
                      e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value))
                    )
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>
            </div>
            {totals.taxAmount > 0 && (
              <p className="font-mono text-xs text-slate-600 tabular-nums">
                +{formatCurrency(totals.taxAmount, invoice.currency)} tax
              </p>
            )}
          </div>
        </div>
      </section>

      <hr className="border-slate-200" />

      {/* Section 6: Notes & Payment Terms */}
      <section aria-labelledby="section-notes-heading" className="space-y-4">
        <h2
          id="section-notes-heading"
          className="font-display text-sm font-semibold text-slate-900"
        >
          Notes & Payment Terms
        </h2>

        <div className="grid grid-cols-1 gap-4">
          <div>
            <label htmlFor="invoice-notes" className={labelClass}>
              Notes to Client
            </label>
            <textarea
              id="invoice-notes"
              rows={2}
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_INVOICE_NOTES}
              value={invoice.notes}
              onChange={(e) => updateField('notes', e.target.value)}
              placeholder="Thank you for your business..."
              className={inputClass}
            />
          </div>

          <div>
            <label htmlFor="invoice-terms" className={labelClass}>
              Payment Instructions & Terms
            </label>
            <textarea
              id="invoice-terms"
              rows={2}
              disabled={isLocked}
              maxLength={BLUEPRINT_LIMITS.MAX_INVOICE_TERMS}
              value={invoice.terms}
              onChange={(e) => updateField('terms', e.target.value)}
              placeholder="Net 14 · Bank transfer details..."
              className={inputClass}
            />
          </div>
        </div>
      </section>
    </div>
  );
}
