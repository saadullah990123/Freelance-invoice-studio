import { Check, Download, Mail, Printer } from 'lucide-react';
import { useState } from 'react';
import { Invoice, InvoiceStatus } from '../types/invoice';
import { exportInvoiceToPdf } from '../utils/exportPdf';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDateDisplay,
  getEffectiveInvoiceStatus,
} from '../utils/invoiceCalculations';

interface InvoicePreviewProps {
  invoice: Invoice;
  onStatusChange: (status: InvoiceStatus) => void;
  onOpenEmailModal: () => void;
}

export function InvoicePreview({
  invoice,
  onStatusChange,
  onOpenEmailModal,
}: InvoicePreviewProps) {
  const [pdfExported, setPdfExported] = useState(false);
  const totals = calculateInvoiceTotals(invoice);
  const effectiveStatus = getEffectiveInvoiceStatus(invoice);
  const isLockedCancelled = invoice.status === 'cancelled';

  const handleExportPdf = () => {
    exportInvoiceToPdf(invoice);
    setPdfExported(true);
    window.setTimeout(() => setPdfExported(false), 1800);
  };

  const handlePrint = () => {
    window.print();
  };

  const statusTextColor =
    effectiveStatus === 'paid'
      ? 'text-emerald-700'
      : effectiveStatus === 'overdue'
        ? 'text-red-700'
        : effectiveStatus === 'pending'
          ? 'text-blue-700'
          : effectiveStatus === 'cancelled'
            ? 'text-slate-400'
            : 'text-slate-600';

  const statusLabel =
    effectiveStatus === 'paid'
      ? 'Paid'
      : effectiveStatus === 'overdue'
        ? 'Overdue'
        : effectiveStatus === 'pending'
          ? 'Pending'
          : effectiveStatus === 'cancelled'
            ? 'Cancelled'
            : 'Draft';

  const freelancerDisplayName = invoice.from.name || 'Freelancer Name';
  const companyDisplayName =
    invoice.from.company ||
    (invoice.from.contactName && invoice.from.contactName !== freelancerDisplayName
      ? invoice.from.contactName
      : '');

  return (
    <div className="flex flex-col h-full">
      {/* Preview Action Toolbar (hidden when printing) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4 mb-4 border-b border-slate-200">
        <div className="flex items-center gap-2.5">
          <label htmlFor="preview-status-select" className="text-xs font-medium text-slate-500 whitespace-nowrap">
            Status
          </label>
          <select
            id="preview-status-select"
            disabled={isLockedCancelled}
            value={invoice.status}
            onChange={(e) => onStatusChange(e.target.value as InvoiceStatus)}
            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 disabled:opacity-60 cursor-pointer"
          >
            <option value="draft">Draft</option>
            <option value="pending">Pending</option>
            <option value="paid">Paid</option>
            <option value="overdue">Overdue</option>
            <option value="cancelled">Cancelled</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onOpenEmailModal}
            className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Mail className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Send Email</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="btn-press inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print</span>
          </button>

          <button
            type="button"
            onClick={handleExportPdf}
            className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 active:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {pdfExported ? (
              <>
                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                <span>PDF Downloaded</span>
              </>
            ) : (
              <>
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export PDF</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Print-Ready A4 Paper Sheet */}
      <div className="print-only-container flex-1">
        <article
          aria-label="Print-ready invoice preview"
          className="print-invoice-sheet bg-white border border-slate-200 shadow-sm rounded-sm mx-auto w-full max-w-[760px] min-h-[960px] p-6 sm:p-12 flex flex-col justify-between text-slate-900"
        >
          <div>
            {/* Document Top Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 pb-8 border-b border-slate-200">
              <div className="space-y-1.5 max-w-xs">
                {invoice.from.logoDataUrl && (
                  <img
                    src={invoice.from.logoDataUrl}
                    alt={`${freelancerDisplayName} logo`}
                    referrerPolicy="no-referrer"
                    className="h-12 w-auto max-w-[160px] object-contain mb-2"
                  />
                )}
                <h2 className="font-display text-xl font-bold tracking-tight text-slate-900">
                  {freelancerDisplayName}
                </h2>
                {companyDisplayName && (
                  <p className="text-sm font-medium text-slate-700">{companyDisplayName}</p>
                )}
                {invoice.from.address && (
                  <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                    {invoice.from.address}
                  </p>
                )}
                <div className="pt-1 space-y-0.5 text-xs text-slate-600">
                  {invoice.from.email && <p>{invoice.from.email}</p>}
                  {invoice.from.phone && <p>{invoice.from.phone}</p>}
                  {invoice.from.taxId && (
                    <p className="font-mono text-[11px] text-slate-500">
                      Tax ID: {invoice.from.taxId}
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right space-y-2">
                <p className="font-display text-2xl font-bold tracking-tight text-slate-900">
                  INVOICE
                </p>
                <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                  {invoice.invoiceNumber || 'DRAFT'}
                </p>
                <div className="pt-1 space-y-1 text-xs text-slate-600">
                  <div className="flex sm:justify-end gap-3">
                    <span className="text-slate-500">Issued</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatDateDisplay(invoice.issueDate)}
                    </span>
                  </div>
                  <div className="flex sm:justify-end gap-3">
                    <span className="text-slate-500">Due</span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatDateDisplay(invoice.dueDate)}
                    </span>
                  </div>
                  <div className="flex sm:justify-end gap-3 pt-1">
                    <span className="text-slate-500">Status</span>
                    <span className={`font-semibold ${statusTextColor}`}>{statusLabel}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bill To & Amount Summary Strip */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 py-7 border-b border-slate-100">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-slate-500">Bill To</p>
                <p className="text-base font-semibold text-slate-900">
                  {invoice.to.name || (
                    <span className="text-slate-400 font-normal">Client company or name</span>
                  )}
                </p>
                {invoice.to.company && (
                  <p className="text-xs font-medium text-slate-700">{invoice.to.company}</p>
                )}
                {invoice.to.contactName && (
                  <p className="text-xs text-slate-700">Attn: {invoice.to.contactName}</p>
                )}
                {invoice.to.address && (
                  <p className="text-xs leading-relaxed text-slate-600 whitespace-pre-line">
                    {invoice.to.address}
                  </p>
                )}
                <div className="pt-0.5 space-y-0.5 text-xs text-slate-600">
                  {invoice.to.email && <p>{invoice.to.email}</p>}
                  {invoice.to.phone && <p>{invoice.to.phone}</p>}
                  {invoice.to.taxId && (
                    <p className="font-mono text-[11px] text-slate-500">
                      Tax ID: {invoice.to.taxId}
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right flex flex-col sm:items-end justify-center">
                <p className="text-xs font-medium text-slate-500">
                  {effectiveStatus === 'paid'
                    ? 'Total Paid'
                    : effectiveStatus === 'cancelled'
                      ? 'Cancelled Total'
                      : 'Balance Due'}
                </p>
                <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
                  {formatCurrency(
                    effectiveStatus === 'paid' ? totals.total : totals.balanceDue,
                    invoice.currency
                  )}
                </p>
                <p className="text-xs text-slate-500 mt-1">
                  Currency: {invoice.currency}
                </p>
              </div>
            </div>

            {/* Line Items Table */}
            <div className="mt-6 overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80">
                    <th className="py-2.5 px-3 text-xs font-semibold text-slate-600">
                      Description
                    </th>
                    <th className="py-2.5 px-3 text-xs font-semibold text-slate-600 text-right w-16">
                      Qty
                    </th>
                    <th className="py-2.5 px-3 text-xs font-semibold text-slate-600 text-right w-24">
                      Rate
                    </th>
                    <th className="py-2.5 px-3 text-xs font-semibold text-slate-600 text-right w-28">
                      Amount
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {invoice.items.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-6 px-3 text-xs text-slate-400 text-center">
                        No line items added yet.
                      </td>
                    </tr>
                  ) : (
                    invoice.items.map((item) => {
                      const qty = Math.max(0, Number(item.quantity) || 0);
                      const rate = Math.max(0, Number(item.rate) || 0);
                      const amount = qty * rate;
                      return (
                        <tr key={item.id}>
                          <td className="py-3 px-3 text-sm text-slate-900 align-top">
                            {item.description ? (
                              <span className="whitespace-pre-line">{item.description}</span>
                            ) : (
                              <span className="text-slate-400">Untitled line item</span>
                            )}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-700 text-right tabular-nums align-top">
                            {qty}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs text-slate-700 text-right tabular-nums align-top">
                            {formatCurrency(rate, invoice.currency)}
                          </td>
                          <td className="py-3 px-3 font-mono text-xs font-semibold text-slate-900 text-right tabular-nums align-top">
                            {formatCurrency(amount, invoice.currency)}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {/* Financial Totals */}
            <div className="mt-8 flex justify-end">
              <div className="w-full max-w-xs space-y-2.5 text-sm">
                <div className="flex items-center justify-between text-slate-600">
                  <span>Subtotal</span>
                  <span className="font-mono tabular-nums text-slate-900">
                    {formatCurrency(totals.subtotal, invoice.currency)}
                  </span>
                </div>

                {totals.discountAmount > 0 && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      Discount
                      {invoice.discountType === 'percent'
                        ? ` (${invoice.discountValue}%)`
                        : ''}
                    </span>
                    <span className="font-mono tabular-nums text-emerald-700">
                      -{formatCurrency(totals.discountAmount, invoice.currency)}
                    </span>
                  </div>
                )}

                {(invoice.taxRate > 0 || totals.taxAmount > 0) && (
                  <div className="flex items-center justify-between text-slate-600">
                    <span>
                      {invoice.taxLabel || 'Tax'} ({invoice.taxRate}%)
                    </span>
                    <span className="font-mono tabular-nums text-slate-900">
                      {formatCurrency(totals.taxAmount, invoice.currency)}
                    </span>
                  </div>
                )}

                <div className="pt-3 border-t border-slate-300 flex items-center justify-between">
                  <span className="font-display text-base font-bold text-slate-900">
                    Total
                  </span>
                  <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                    {formatCurrency(totals.total, invoice.currency)}
                  </span>
                </div>

                {(effectiveStatus === 'paid' || effectiveStatus === 'cancelled') && (
                  <div className="flex items-center justify-between text-xs font-medium text-emerald-700 pt-1">
                    <span>Balance Due</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(0, invoice.currency)}
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Notes & Terms Footer */}
          {(invoice.notes.trim() || invoice.terms.trim()) && (
            <div className="mt-12 pt-6 border-t border-slate-200 grid grid-cols-1 sm:grid-cols-2 gap-6 text-xs leading-relaxed">
              {invoice.notes.trim() && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-700">Notes</p>
                  <p className="text-slate-600 whitespace-pre-line">{invoice.notes}</p>
                </div>
              )}
              {invoice.terms.trim() && (
                <div className="space-y-1">
                  <p className="font-semibold text-slate-700">Payment Terms</p>
                  <p className="text-slate-600 whitespace-pre-line">{invoice.terms}</p>
                </div>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
}
