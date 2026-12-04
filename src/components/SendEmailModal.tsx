import { Check, ExternalLink, Mail, X } from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Invoice } from '../types/invoice';
import { exportInvoiceToPdf, getInvoicePdfBase64 } from '../utils/exportPdf';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDateDisplay,
} from '../utils/invoiceCalculations';

interface SendEmailModalProps {
  invoice: Invoice;
  onClose: () => void;
  onMarkedSent: () => Promise<void>;
}

export function SendEmailModal({
  invoice,
  onClose,
  onMarkedSent,
}: SendEmailModalProps) {
  const { getIdToken } = useAuth();
  const [toEmail, setToEmail] = useState(invoice.to.email || '');
  const [sending, setSending] = useState(false);
  const [smtpConfigured, setSmtpConfigured] = useState<boolean | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [sentSuccess, setSentSuccess] = useState(false);

  const totals = useMemo(() => calculateInvoiceTotals(invoice), [invoice]);

  useEffect(() => {
    let active = true;
    fetch('/api/email/status')
      .then((res) => res.json())
      .then((data: { smtpConfigured?: boolean }) => {
        if (active) setSmtpConfigured(Boolean(data.smtpConfigured));
      })
      .catch(() => {
        if (active) setSmtpConfigured(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const senderLabel = invoice.from.company
    ? `${invoice.from.name || 'Freelancer'} (${invoice.from.company})`
    : invoice.from.name || 'Freelancer';

  const gmailComposeUrl = useMemo(() => {
    const subject = `Invoice ${invoice.invoiceNumber} from ${senderLabel} (${formatCurrency(
      totals.total,
      invoice.currency
    )})`;
    const itemLines = invoice.items
      .slice(0, 20)
      .map(
        (item) =>
          `- ${item.description || 'Service'} (Qty ${item.quantity}): ${formatCurrency(
            (Number(item.quantity) || 0) * (Number(item.rate) || 0),
            invoice.currency
          )}`
      )
      .join('\n');

    const bodyLines = [
      `Hello ${invoice.to.name || 'there'},`,
      '',
      `Please find attached invoice ${invoice.invoiceNumber} from ${senderLabel}.`,
      `Issued: ${formatDateDisplay(invoice.issueDate)}`,
      `Due Date: ${formatDateDisplay(invoice.dueDate)}`,
      '',
      'Summary:',
      itemLines,
      '',
      `Total Due: ${formatCurrency(totals.total, invoice.currency)}`,
    ];
    if (invoice.notes.trim()) {
      bodyLines.push('', `Notes: ${invoice.notes.trim()}`);
    }
    if (invoice.terms.trim()) {
      bodyLines.push('', `Payment Terms: ${invoice.terms.trim()}`);
    }

    const params = new URLSearchParams({
      view: 'cm',
      fs: '1',
      to: toEmail.trim(),
      su: subject,
      body: bodyLines.join('\n'),
    });
    return `https://mail.google.com/mail/?${params.toString()}`;
  }, [invoice, senderLabel, toEmail, totals.total]);

  const handleServerSend = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!toEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail.trim())) {
      setErrorMsg('Please enter a valid recipient email address.');
      return;
    }

    setSending(true);
    try {
      const token = await getIdToken();
      if (!token) {
        setErrorMsg('Your session expired. Please sign in again.');
        return;
      }

      const pdfBase64 = getInvoicePdfBase64(invoice);

      const response = await fetch('/api/invoices/send-email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          toEmail: toEmail.trim(),
          clientName: invoice.to.name,
          senderName: invoice.from.name || 'Freelancer',
          companyName: invoice.from.company || invoice.from.contactName || '',
          replyToEmail: invoice.from.email,
          invoiceNumber: invoice.invoiceNumber,
          issueDate: formatDateDisplay(invoice.issueDate),
          dueDate: formatDateDisplay(invoice.dueDate),
          subtotalFormatted: formatCurrency(totals.subtotal, invoice.currency),
          discountFormatted:
            totals.discountAmount > 0
              ? formatCurrency(totals.discountAmount, invoice.currency)
              : '',
          taxFormatted:
            totals.taxAmount > 0
              ? `${invoice.taxLabel || 'Tax'} (${invoice.taxRate}%): ${formatCurrency(
                  totals.taxAmount,
                  invoice.currency
                )}`
              : '',
          totalFormatted: formatCurrency(totals.total, invoice.currency),
          notes: invoice.notes,
          terms: invoice.terms,
          items: invoice.items.map((i) => ({
            description: i.description,
            quantity: Number(i.quantity) || 0,
            rate: Number(i.rate) || 0,
            amountFormatted: formatCurrency(
              (Number(i.quantity) || 0) * (Number(i.rate) || 0),
              invoice.currency
            ),
          })),
          pdfBase64,
        }),
      });

      const data = (await response.json()) as { error?: string; code?: string };
      if (!response.ok) {
        setErrorMsg(data.error || 'Could not send invoice email.');
        return;
      }

      await onMarkedSent();
      setSentSuccess(true);
    } catch {
      setErrorMsg('Network error while sending email. You can use Open in Gmail below.');
    } finally {
      setSending(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="send-email-title"
      className="no-print fixed inset-0 z-50 bg-slate-950/40 flex items-center justify-center p-4"
    >
      <div className="bg-white border border-slate-200 rounded-lg max-w-lg w-full p-6 space-y-5 shadow-lg">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 id="send-email-title" className="font-display text-lg font-bold text-slate-900">
              Send Invoice {invoice.invoiceNumber}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Total due: <span className="font-mono font-semibold text-slate-800">{formatCurrency(totals.total, invoice.currency)}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="p-1.5 text-slate-400 hover:text-slate-700 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        {sentSuccess ? (
          <div className="space-y-4 py-3">
            <div className="flex items-center gap-2 text-emerald-700 text-sm font-semibold">
              <Check className="w-5 h-5" aria-hidden="true" />
              <span>Invoice emailed to {toEmail} with PDF attached</span>
            </div>
            <p className="text-xs text-slate-600">
              The invoice status has been updated to Pending so your monthly billing dashboard stays accurate.
            </p>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleServerSend} className="space-y-4">
            <div>
              <label htmlFor="email-recipient" className="block text-xs font-medium text-slate-600 mb-1.5">
                Client Email Address
              </label>
              <input
                id="email-recipient"
                type="email"
                required
                value={toEmail}
                onChange={(e) => setToEmail(e.target.value)}
                placeholder="billing@client.com"
                className="w-full px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-blue-600"
              />
            </div>

            {smtpConfigured === false && (
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600 leading-relaxed">
                Direct SMTP delivery requires server <code className="font-mono">SMTP_*</code> secrets. You can also send immediately using <strong>Open in Gmail</strong> below (attach the downloaded PDF).
              </div>
            )}

            {errorMsg && (
              <p role="alert" className="text-xs text-red-700 leading-relaxed">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href={gmailComposeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    exportInvoiceToPdf(invoice);
                    void onMarkedSent();
                  }}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open in Gmail + Download PDF</span>
                </a>
              </div>

              <button
                type="submit"
                disabled={sending}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{sending ? 'Sending...' : 'Send via Email'}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
