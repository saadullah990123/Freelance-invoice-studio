import { FileEdit, Plus, Trash2, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { generateId } from '../data/defaultInvoices';
import { ClientRecord, Invoice } from '../types/invoice';
import {
  calculateInvoiceTotals,
  formatCurrency,
  getEffectiveInvoiceStatus,
} from '../utils/invoiceCalculations';
import { BLUEPRINT_LIMITS, isValidEmailAddress } from '../utils/validation';

interface ClientsViewProps {
  ownerUid: string;
  clients: ClientRecord[];
  invoices: Invoice[];
  onSaveClient: (client: ClientRecord, isNew: boolean) => Promise<void>;
  onDeleteClient: (clientId: string) => Promise<void>;
  onCreateInvoiceForClient: (client: ClientRecord) => void;
  onEditInvoice: (invoiceId: string) => void;
}

const EMPTY_FORM = {
  id: '',
  name: '',
  company: '',
  email: '',
  phone: '',
  address: '',
  taxId: '',
  notes: '',
};

export function ClientsView({
  ownerUid,
  clients,
  invoices,
  onSaveClient,
  onDeleteClient,
  onCreateInvoiceForClient,
  onEditInvoice,
}: ClientsViewProps) {
  const [editingForm, setEditingForm] = useState<typeof EMPTY_FORM | null>(null);
  const [isNewClient, setIsNewClient] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const openNewForm = () => {
    setErrorMsg(null);
    setIsNewClient(true);
    setEditingForm({ ...EMPTY_FORM, id: generateId() });
  };

  const openEditForm = (client: ClientRecord) => {
    setErrorMsg(null);
    setIsNewClient(false);
    setEditingForm({
      id: client.id,
      name: client.name,
      company: client.company,
      email: client.email,
      phone: client.phone,
      address: client.address,
      taxId: client.taxId,
      notes: client.notes,
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingForm) return;
    setErrorMsg(null);

    if (!editingForm.name.trim()) {
      setErrorMsg('Client name is required.');
      return;
    }
    if (!isValidEmailAddress(editingForm.email.trim())) {
      setErrorMsg('Please enter a valid email address.');
      return;
    }

    setSaving(true);
    try {
      await onSaveClient(
        {
          ...editingForm,
          ownerUid,
        },
        isNewClient
      );
      setEditingForm(null);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to save client.');
    } finally {
      setSaving(false);
    }
  };

  const getClientStats = (client: ClientRecord) => {
    const matched = invoices.filter(
      (inv) =>
        inv.clientId === client.id ||
        (inv.to.name && inv.to.name.trim().toLowerCase() === client.name.trim().toLowerCase())
    );
    const sorted = [...matched].sort((a, b) =>
      (b.issueDate || '').localeCompare(a.issueDate || '')
    );
    const latest = sorted[0];
    return {
      totalCount: matched.length,
      paidCount: matched.filter((i) => getEffectiveInvoiceStatus(i) === 'paid').length,
      openCount: matched.filter((i) => {
        const s = getEffectiveInvoiceStatus(i);
        return s === 'pending' || s === 'overdue';
      }).length,
      latestInvoiceId: latest?.id ?? '',
      latestFormatted: latest
        ? formatCurrency(calculateInvoiceTotals(latest).total, latest.currency)
        : '—',
    };
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors';

  return (
    <div className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
            Clients
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Save reusable client records for instant auto-fill when generating invoices.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewForm}
          className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Add Client</span>
        </button>
      </div>

      {/* Add / Edit Client Form */}
      {editingForm && (
        <form
          onSubmit={handleSubmit}
          className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-slate-200">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {isNewClient ? 'New Client Record' : 'Edit Client Record'}
            </h2>
            <button
              type="button"
              onClick={() => setEditingForm(null)}
              aria-label="Cancel client edit"
              className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="client-name" className="block text-xs font-medium text-slate-600 mb-1">
                Client Contact Name *
              </label>
              <input
                id="client-name"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.MAX_DISPLAY_NAME}
                value={editingForm.name}
                onChange={(e) => setEditingForm({ ...editingForm, name: e.target.value })}
                placeholder="Jane Doe"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="client-company" className="block text-xs font-medium text-slate-600 mb-1">
                Company / Organization
              </label>
              <input
                id="client-company"
                type="text"
                maxLength={BLUEPRINT_LIMITS.MAX_COMPANY_NAME}
                value={editingForm.company}
                onChange={(e) => setEditingForm({ ...editingForm, company: e.target.value })}
                placeholder="Acme Corporation"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="client-email" className="block text-xs font-medium text-slate-600 mb-1">
                Email
              </label>
              <input
                id="client-email"
                type="email"
                maxLength={BLUEPRINT_LIMITS.MAX_EMAIL}
                value={editingForm.email}
                onChange={(e) => setEditingForm({ ...editingForm, email: e.target.value })}
                placeholder="ap@client.com"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="client-phone" className="block text-xs font-medium text-slate-600 mb-1">
                Phone
              </label>
              <input
                id="client-phone"
                type="tel"
                maxLength={BLUEPRINT_LIMITS.MAX_PHONE}
                value={editingForm.phone}
                onChange={(e) => setEditingForm({ ...editingForm, phone: e.target.value })}
                placeholder="+1 (212) 555-0190"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="client-tax" className="block text-xs font-medium text-slate-600 mb-1">
                Tax / VAT ID
              </label>
              <input
                id="client-tax"
                type="text"
                maxLength={BLUEPRINT_LIMITS.MAX_TAX_ID}
                value={editingForm.taxId}
                onChange={(e) => setEditingForm({ ...editingForm, taxId: e.target.value })}
                placeholder="Optional tax ID"
                className={inputClass}
              />
            </div>

            <div>
              <label htmlFor="client-notes" className="block text-xs font-medium text-slate-600 mb-1">
                Internal Notes
              </label>
              <input
                id="client-notes"
                type="text"
                maxLength={BLUEPRINT_LIMITS.MAX_CLIENT_NOTES}
                value={editingForm.notes}
                onChange={(e) => setEditingForm({ ...editingForm, notes: e.target.value })}
                placeholder="Billing cycle, preferred currency..."
                className={inputClass}
              />
            </div>

            <div className="sm:col-span-2 lg:col-span-3">
              <label htmlFor="client-address" className="block text-xs font-medium text-slate-600 mb-1">
                Billing Address
              </label>
              <textarea
                id="client-address"
                rows={2}
                maxLength={BLUEPRINT_LIMITS.MAX_ADDRESS}
                value={editingForm.address}
                onChange={(e) => setEditingForm({ ...editingForm, address: e.target.value })}
                placeholder="Street, Suite, City, Postal Code"
                className={inputClass}
              />
            </div>
          </div>

          {errorMsg && (
            <p role="alert" className="text-xs text-red-700">
              {errorMsg}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setEditingForm(null)}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="btn-press px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save Client'}
            </button>
          </div>
        </form>
      )}

      {clients.length === 0 ? (
        <div className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs py-16 px-6 text-center space-y-3">
          <p className="font-display text-base font-semibold text-slate-900">
            No saved clients yet
          </p>
          <p className="text-sm text-slate-500 max-w-md mx-auto">
            Add your clients here or click Save Client in the Invoice Editor to reuse their billing details anytime.
          </p>
          <div className="pt-1">
            <button
              type="button"
              onClick={openNewForm}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add First Client</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Billing History</th>
                  <th className="py-3 px-4 text-right">Latest Invoice</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {clients.map((client) => {
                  const stats = getClientStats(client);
                  const confirming = confirmDeleteId === client.id;
                  return (
                    <tr key={client.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-4 min-w-[180px]">
                        <p className="font-semibold text-slate-900">{client.name}</p>
                        {client.company && (
                          <p className="text-xs font-medium text-slate-600">{client.company}</p>
                        )}
                        {client.address && (
                          <p className="text-xs text-slate-500 truncate max-w-xs">
                            {client.address.replace(/\n/g, ', ')}
                          </p>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-xs sm:text-sm text-slate-900">
                          {client.email || '—'}
                        </p>
                        <p className="text-xs text-slate-500">
                          {client.phone || client.notes || 'No phone recorded'}
                        </p>
                      </td>
                      <td className="py-3.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                        <span>{stats.totalCount} total</span>
                        <span aria-hidden="true" className="mx-1.5 text-slate-300">
                          ·
                        </span>
                        <span className="text-emerald-700">{stats.paidCount} paid</span>
                        {stats.openCount > 0 && (
                          <>
                            <span aria-hidden="true" className="mx-1.5 text-slate-300">
                              ·
                            </span>
                            <span className="text-blue-700">{stats.openCount} open</span>
                          </>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {stats.latestInvoiceId ? (
                          <button
                            type="button"
                            onClick={() => onEditInvoice(stats.latestInvoiceId)}
                            className="font-mono text-sm font-medium text-slate-900 hover:text-blue-600 tabular-nums cursor-pointer"
                          >
                            {stats.latestFormatted}
                          </button>
                        ) : (
                          <span className="font-mono text-xs text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {confirming ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                void onDeleteClient(client.id);
                                setConfirmDeleteId(null);
                              }}
                              className="px-2.5 py-1 text-xs font-medium text-white bg-red-600 hover:bg-red-700 rounded cursor-pointer"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2 py-1 text-xs font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => onCreateInvoiceForClient(client)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Bill</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditForm(client)}
                              aria-label={`Edit ${client.name}`}
                              className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <FileEdit className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(client.id)}
                              aria-label={`Delete ${client.name}`}
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" aria-hidden="true" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
