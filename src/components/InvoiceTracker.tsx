import { Ban, CircleDollarSign, Clock3, Copy, Download, FileEdit, FileText, Mail, Plus, Search, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import {
  CurrencyCode,
  Invoice,
  InvoiceStatus,
  MonthlyEarningsRecord,
} from '../types/invoice';
import { exportInvoiceToPdf } from '../utils/exportPdf';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDateDisplay,
  formatMonthKeyDisplay,
  getEffectiveInvoiceStatus,
} from '../utils/invoiceCalculations';

interface InvoiceTrackerProps {
  invoices: Invoice[];
  monthlyEarnings: MonthlyEarningsRecord[];
  defaultCurrency: CurrencyCode;
  onEditInvoice: (id: string) => void;
  onUpdateStatus: (id: string, status: InvoiceStatus) => void;
  onDuplicateInvoice: (invoice: Invoice) => void;
  onDeleteInvoice: (id: string) => void;
  onOpenEmailModal: (invoice: Invoice) => void;
  onCreateNewInvoice: () => void;
}

type StatusFilter = 'all' | InvoiceStatus;
type SortOption = 'newest' | 'due' | 'amount';

function summarizeByCurrency(
  items: Invoice[],
  fallbackCurrency: CurrencyCode
): {
  primaryDisplay: string;
  extraCurrencies: string[];
} {
  if (items.length === 0) {
    return { primaryDisplay: formatCurrency(0, fallbackCurrency), extraCurrencies: [] };
  }
  const sums = new Map<CurrencyCode, number>();
  for (const inv of items) {
    const total = calculateInvoiceTotals(inv).total;
    sums.set(inv.currency, (sums.get(inv.currency) ?? 0) + total);
  }
  const entries = Array.from(sums.entries());
  entries.sort((a, b) =>
    a[0] === fallbackCurrency ? -1 : b[0] === fallbackCurrency ? 1 : b[1] - a[1]
  );
  const [primaryCurrency, primaryAmount] = entries[0];
  const extraCurrencies = entries
    .slice(1)
    .map(([curr, amt]) => formatCurrency(amt, curr));

  return {
    primaryDisplay: formatCurrency(primaryAmount, primaryCurrency),
    extraCurrencies,
  };
}

export function InvoiceTracker({
  invoices,
  monthlyEarnings,
  defaultCurrency,
  onEditInvoice,
  onUpdateStatus,
  onDuplicateInvoice,
  onDeleteInvoice,
  onOpenEmailModal,
  onCreateNewInvoice,
}: InvoiceTrackerProps) {
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const grouped = useMemo(() => {
    const draft: Invoice[] = [];
    const pending: Invoice[] = [];
    const paid: Invoice[] = [];
    const overdue: Invoice[] = [];
    const cancelled: Invoice[] = [];
    const billed: Invoice[] = [];

    for (const inv of invoices) {
      const effective = getEffectiveInvoiceStatus(inv);
      if (effective === 'draft') draft.push(inv);
      else if (effective === 'pending') pending.push(inv);
      else if (effective === 'paid') paid.push(inv);
      else if (effective === 'overdue') overdue.push(inv);
      else if (effective === 'cancelled') cancelled.push(inv);

      if (effective !== 'draft' && effective !== 'cancelled') {
        billed.push(inv);
      }
    }

    return {
      all: invoices.length,
      draft,
      pending,
      paid,
      overdue,
      cancelled,
      billed,
    };
  }, [invoices]);

  const billedSummary = useMemo(
    () => summarizeByCurrency(grouped.billed, defaultCurrency),
    [grouped.billed, defaultCurrency]
  );
  const paidSummary = useMemo(
    () => summarizeByCurrency(grouped.paid, defaultCurrency),
    [grouped.paid, defaultCurrency]
  );
  const pendingSummary = useMemo(
    () => summarizeByCurrency([...grouped.pending, ...grouped.overdue], defaultCurrency),
    [grouped.pending, grouped.overdue, defaultCurrency]
  );
  const cancelledSummary = useMemo(
    () => summarizeByCurrency(grouped.cancelled, defaultCurrency),
    [grouped.cancelled, defaultCurrency]
  );

  const filteredInvoices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const list = invoices.filter((inv) => {
      const effective = getEffectiveInvoiceStatus(inv);
      if (statusFilter !== 'all' && effective !== statusFilter) {
        return false;
      }
      if (!query) return true;
      const haystacks = [
        inv.invoiceNumber,
        inv.to.name,
        inv.to.company ?? '',
        inv.to.contactName,
        inv.to.email,
        ...inv.items.map((item) => item.description),
      ];
      return haystacks.some((val) => val?.toLowerCase().includes(query));
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'amount') {
        return calculateInvoiceTotals(b).total - calculateInvoiceTotals(a).total;
      }
      if (sortBy === 'due') {
        return (a.dueDate || '').localeCompare(b.dueDate || '');
      }
      return (b.issueDate || '').localeCompare(a.issueDate || '');
    });
  }, [invoices, statusFilter, searchQuery, sortBy]);

  const summaryCells = [
    {
      label: 'Total Billed (Active)',
      value: billedSummary.primaryDisplay,
      extras: billedSummary.extraCurrencies,
      meta: `${grouped.billed.length} active · ${grouped.draft.length} drafts`,
      icon: <FileText className="w-8 h-8 rounded-lg bg-blue-50 p-1.5 text-blue-600" aria-hidden="true" />,
    },
    {
      label: 'Paid Revenue',
      value: paidSummary.primaryDisplay,
      extras: paidSummary.extraCurrencies,
      meta: `${grouped.paid.length} settled`,
      icon: <CircleDollarSign className="w-8 h-8 rounded-lg bg-emerald-50 p-1.5 text-emerald-600" aria-hidden="true" />,
    },
    {
      label: 'Pending & Overdue',
      value: pendingSummary.primaryDisplay,
      extras: pendingSummary.extraCurrencies,
      meta:
        grouped.overdue.length > 0
          ? `${grouped.pending.length} pending · ${grouped.overdue.length} overdue`
          : `${grouped.pending.length} awaiting payment`,
      icon: <Clock3 className="w-8 h-8 rounded-lg bg-amber-50 p-1.5 text-amber-600" aria-hidden="true" />,
    },
    {
      label: 'Cancelled',
      value: cancelledSummary.primaryDisplay,
      extras: cancelledSummary.extraCurrencies,
      meta: `${grouped.cancelled.length} voided`,
      icon: <Ban className="w-8 h-8 rounded-lg bg-slate-100 p-1.5 text-slate-600" aria-hidden="true" />,
    },
  ];

  return (
    <div className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Invoices & Monthly Earnings
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Track Draft, Pending, Paid, Overdue, and Cancelled invoices alongside your month-by-month earnings.
        </p>
      </div>

      {/* Single-elevation 4-column summary strip */}
      <section
        aria-label="Billing summary"
        className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        {summaryCells.map((cell) => (
          <div key={cell.label} className="p-5 space-y-1">
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-slate-500">{cell.label}</p>
              {cell.icon}
            </div>
            <p className="text-2xl font-bold text-slate-900 tabular-nums">
              {cell.value}
            </p>
            {cell.extras.length > 0 && (
              <p className="font-mono text-xs text-slate-500 tabular-nums">
                + {cell.extras.join(' · ')}
              </p>
            )}
            <p className="text-xs text-slate-500 pt-0.5">{cell.meta}</p>
          </div>
        ))}
      </section>

      {/* Filter & Search Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div
          role="tablist"
          aria-label="Filter invoices by status"
          className="inline-flex flex-wrap items-center p-1 bg-slate-100 border border-slate-200 rounded-lg self-start gap-0.5"
        >
          {(
            [
              { id: 'all', label: 'All', count: grouped.all },
              { id: 'draft', label: 'Draft', count: grouped.draft.length },
              { id: 'pending', label: 'Pending', count: grouped.pending.length },
              { id: 'paid', label: 'Paid', count: grouped.paid.length },
              { id: 'overdue', label: 'Overdue', count: grouped.overdue.length },
              { id: 'cancelled', label: 'Cancelled', count: grouped.cancelled.length },
            ] as { id: StatusFilter; label: string; count: number }[]
          ).map((tab) => {
            const active = statusFilter === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <span>{tab.label}</span>
                <span className="ml-1.5 font-mono text-[11px] text-slate-500 tabular-nums">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search invoice # or client..."
              aria-label="Search invoices"
              className="pl-9 pr-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 w-full sm:w-64"
            />
          </div>

          <select
            aria-label="Sort invoices"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            className="px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 cursor-pointer"
          >
            <option value="newest">Sort: Issue Date</option>
            <option value="due">Sort: Due Date</option>
            <option value="amount">Sort: Highest Amount</option>
          </select>
        </div>
      </div>

      {/* Invoice Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        {filteredInvoices.length === 0 ? (
          <div className="py-16 px-6 text-center space-y-3">
            <p className="font-display text-base font-semibold text-slate-900">
              {invoices.length === 0
                ? 'No invoices yet'
                : 'No matching invoices found'}
            </p>
            <p className="text-sm text-slate-500 max-w-md mx-auto">
              {invoices.length === 0
                ? 'Create your first invoice to customize branding, export to PDF, email clients, and track payments.'
                : 'Try adjusting your status filter or search terms.'}
            </p>
            <div className="pt-2">
              {invoices.length === 0 ? (
                <button
                  type="button"
                  onClick={onCreateNewInvoice}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Create First Invoice</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setStatusFilter('all');
                    setSearchQuery('');
                  }}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Invoice</th>
                  <th className="py-3 px-4">Client</th>
                  <th className="py-3 px-4">Issued</th>
                  <th className="py-3 px-4">Due</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Amount</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredInvoices.map((inv) => {
                  const totals = calculateInvoiceTotals(inv);
                  const effectiveStatus = getEffectiveInvoiceStatus(inv);
                  const isConfirmingDelete = confirmDeleteId === inv.id;

                  const statusSelectColor =
                    effectiveStatus === 'paid'
                      ? 'text-emerald-700 border-emerald-200 bg-emerald-50/60'
                      : effectiveStatus === 'overdue'
                        ? 'text-rose-700 border-rose-200 bg-rose-50/60'
                        : effectiveStatus === 'pending'
                          ? 'text-amber-700 border-amber-200 bg-amber-50/60'
                          : effectiveStatus === 'cancelled'
                            ? 'text-slate-500 border-slate-200 bg-slate-100'
                            : 'text-slate-700 border-slate-200 bg-slate-50';

                  return (
                    <tr
                      key={inv.id}
                      className="hover:bg-slate-50/70 transition-colors"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => onEditInvoice(inv.id)}
                          className="font-mono text-sm font-semibold text-slate-900 hover:text-blue-600 transition-colors tabular-nums cursor-pointer"
                        >
                          {inv.invoiceNumber || 'Untitled'}
                        </button>
                      </td>

                      <td className="py-3 px-4 min-w-[180px]">
                        <div className="font-medium text-slate-900 truncate max-w-[240px]">
                          {inv.to.name || (
                            <span className="text-slate-400 font-normal">
                              No client selected
                            </span>
                          )}
                        </div>
                        {(inv.to.company || inv.to.email) && (
                          <div className="text-xs text-slate-500 truncate max-w-[240px]">
                            {[inv.to.company, inv.to.email].filter(Boolean).join(' · ')}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                        {formatDateDisplay(inv.issueDate)}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <span
                          className={`font-mono text-xs tabular-nums ${
                            effectiveStatus === 'overdue'
                              ? 'text-red-700 font-semibold'
                              : 'text-slate-600'
                          }`}
                        >
                          {formatDateDisplay(inv.dueDate)}
                        </span>
                        {effectiveStatus === 'overdue' && (
                          <span className="ml-2 text-xs font-medium text-red-700">
                            Overdue
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-4 whitespace-nowrap">
                        <select
                          aria-label={`Change status for ${inv.invoiceNumber}`}
                          disabled={inv.status === 'cancelled'}
                          value={inv.status}
                          onChange={(e) =>
                            onUpdateStatus(inv.id, e.target.value as InvoiceStatus)
                          }
                          className={`px-2.5 py-1 text-xs font-medium border rounded-md focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-70 cursor-pointer ${statusSelectColor}`}
                        >
                          <option value="draft">Draft</option>
                          <option value="pending">Pending</option>
                          <option value="paid">Paid</option>
                          <option value="overdue">Overdue</option>
                          <option value="cancelled">Cancelled</option>
                        </select>
                      </td>

                      <td className="py-3 px-4 text-right font-mono text-sm font-semibold text-slate-900 whitespace-nowrap tabular-nums">
                        {formatCurrency(totals.total, inv.currency)}
                      </td>

                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {isConfirmingDelete ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                onDeleteInvoice(inv.id);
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
                          <div className="inline-flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => onEditInvoice(inv.id)}
                              title="Edit invoice"
                              aria-label={`Edit ${inv.invoiceNumber}`}
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <FileEdit className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onOpenEmailModal(inv)}
                              title="Send via Email / Gmail"
                              aria-label={`Send ${inv.invoiceNumber} by email`}
                              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Mail className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => exportInvoiceToPdf(inv)}
                              title="Export PDF"
                              aria-label={`Export ${inv.invoiceNumber} to PDF`}
                              className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                            >
                              <Download className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => onDuplicateInvoice(inv)}
                              title="Duplicate invoice"
                              aria-label={`Duplicate ${inv.invoiceNumber}`}
                              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                            >
                              <Copy className="w-4 h-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(inv.id)}
                              title="Delete invoice"
                              aria-label={`Delete ${inv.invoiceNumber}`}
                              className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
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
        )}
      </div>

      {/* Month-by-Month Earnings Breakdown */}
      {monthlyEarnings.length > 0 && (
        <section
          aria-labelledby="monthly-breakdown-heading"
          className="bg-white border border-slate-200 rounded-lg overflow-hidden"
        >
          <div className="px-5 py-4 border-b border-slate-200">
            <h2
              id="monthly-breakdown-heading"
              className="font-display text-sm font-semibold text-slate-900"
            >
              Monthly Earnings & Billing Breakdown
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-2.5 px-4">Month</th>
                  <th className="py-2.5 px-4 text-right">Invoices</th>
                  <th className="py-2.5 px-4 text-right">Total Billed</th>
                  <th className="py-2.5 px-4 text-right">Paid</th>
                  <th className="py-2.5 px-4 text-right">Pending</th>
                  <th className="py-2.5 px-4 text-right">Overdue</th>
                  <th className="py-2.5 px-4 text-right">Cancelled</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {monthlyEarnings.map((row) => (
                  <tr key={row.monthKey} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                      {formatMonthKeyDisplay(row.monthKey)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-600 tabular-nums">
                      {row.invoiceCount}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.totalBilled, row.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.paidAmount, row.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-blue-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.pendingAmount, row.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-red-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.overdueAmount, row.currency)}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-500 tabular-nums whitespace-nowrap">
                      {formatCurrency(row.cancelledAmount, row.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
