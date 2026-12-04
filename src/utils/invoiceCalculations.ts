import { CurrencyCode, Invoice, InvoiceStatus, InvoiceTotals } from '../types/invoice';

export const CURRENCY_OPTIONS: { code: CurrencyCode; label: string; symbol: string }[] = [
  { code: 'USD', label: 'USD ($)', symbol: '$' },
  { code: 'EUR', label: 'EUR (€)', symbol: '€' },
  { code: 'GBP', label: 'GBP (£)', symbol: '£' },
  { code: 'CAD', label: 'CAD ($)', symbol: 'CA$' },
  { code: 'AUD', label: 'AUD ($)', symbol: 'A$' },
];

export function formatCurrency(amount: number, currency: CurrencyCode = 'USD'): string {
  const safeAmount = Number.isFinite(amount) ? amount : 0;
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(safeAmount);
  } catch {
    return `$${safeAmount.toFixed(2)}`;
  }
}

export function calculateInvoiceTotals(invoice: Invoice): InvoiceTotals {
  const subtotal = invoice.items.reduce((sum, item) => {
    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    return sum + qty * rate;
  }, 0);

  const rawDiscount = Math.max(0, Number(invoice.discountValue) || 0);
  const discountAmount =
    invoice.discountType === 'percent'
      ? subtotal * (Math.min(100, rawDiscount) / 100)
      : Math.min(subtotal, rawDiscount);

  const taxableAmount = Math.max(0, subtotal - discountAmount);
  const safeTaxRate = Math.max(0, Number(invoice.taxRate) || 0);
  const taxAmount = taxableAmount * (safeTaxRate / 100);
  const total = taxableAmount + taxAmount;
  const balanceDue =
    invoice.status === 'paid' || invoice.status === 'cancelled' ? 0 : total;

  return {
    subtotal,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
    balanceDue,
  };
}

export function formatDateDisplay(isoDate: string): string {
  if (!isoDate) return '—';
  const parts = isoDate.split('-');
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]) - 1;
  const day = Number(parts[2]);
  const date = new Date(year, month, day);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(date);
}

export function formatMonthKeyDisplay(monthKey: string): string {
  const [y, m] = monthKey.split('-');
  if (!y || !m) return monthKey;
  const date = new Date(Number(y), Number(m) - 1, 1);
  if (Number.isNaN(date.getTime())) return monthKey;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    year: 'numeric',
  }).format(date);
}

export function getTodayISO(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function getCurrentMonthKey(): string {
  return getTodayISO().slice(0, 7);
}

export function getWeekStartEndISO(referenceISO = getTodayISO()): { start: string; end: string } {
  const [y, m, d] = referenceISO.split('-').map(Number);
  const date = new Date(y, (m || 1) - 1, d || 1);
  const dayOfWeek = date.getDay(); // 0 = Sun, 1 = Mon
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const monday = new Date(date);
  monday.setDate(date.getDate() + diffToMonday);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const toIso = (dt: Date) =>
    `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
      dt.getDate()
    ).padStart(2, '0')}`;

  return { start: toIso(monday), end: toIso(sunday) };
}

export function addDaysISO(isoDate: string, days: number): string {
  const parts = isoDate.split('-');
  const base =
    parts.length === 3
      ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
      : new Date();
  base.setDate(base.getDate() + days);
  const y = base.getFullYear();
  const m = String(base.getMonth() + 1).padStart(2, '0');
  const d = String(base.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function isInvoiceOverdue(invoice: Invoice): boolean {
  if (invoice.status === 'overdue') return true;
  if (invoice.status !== 'pending' || !invoice.dueDate) return false;
  return invoice.dueDate < getTodayISO();
}

export function getEffectiveInvoiceStatus(invoice: Invoice): InvoiceStatus {
  if (invoice.status === 'pending' && invoice.dueDate && invoice.dueDate < getTodayISO()) {
    return 'overdue';
  }
  return invoice.status;
}
