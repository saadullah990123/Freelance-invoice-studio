export type InvoiceStatus = 'draft' | 'pending' | 'paid' | 'overdue' | 'cancelled';

export type DiscountType = 'percent' | 'fixed';

export type CurrencyCode = 'USD' | 'EUR' | 'GBP' | 'CAD' | 'AUD';

export interface PartyDetails {
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  company?: string;
  logoDataUrl?: string;
}

export interface LineItem {
  id: string;
  description: string;
  quantity: number;
  rate: number;
}

export interface FreelancerProfile {
  ownerUid: string;
  displayName: string;
  companyName: string;
  logoDataUrl: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  defaultCurrency: CurrencyCode;
  defaultHourlyRate: number;
}

export interface ClientRecord {
  id: string;
  ownerUid: string;
  name: string;
  company: string;
  email: string;
  phone: string;
  address: string;
  taxId: string;
  notes: string;
}

export type ProjectStatus = 'active' | 'completed';

export interface ProjectRecord {
  id: string;
  ownerUid: string;
  name: string;
  clientId: string;
  clientName: string;
  hourlyRate: number;
  currency: CurrencyCode;
  status: ProjectStatus;
  completedDate: string;
}

export interface TimeLogRecord {
  id: string;
  ownerUid: string;
  projectId: string;
  projectName: string;
  clientName: string;
  date: string;
  hours: number;
  hourlyRate: number;
  notes: string;
  billedInvoiceId: string;
}

export interface Invoice {
  id: string;
  ownerUid: string;
  invoiceNumber: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  currency: CurrencyCode;
  clientId: string;
  from: PartyDetails;
  to: PartyDetails;
  items: LineItem[];
  discountType: DiscountType;
  discountValue: number;
  taxLabel: string;
  taxRate: number;
  notes: string;
  terms: string;
  sentAt: string;
  paidAt: string;
  updatedAt: string;
}

export interface MonthlyEarningsRecord {
  id: string;
  ownerUid: string;
  monthKey: string;
  currency: CurrencyCode;
  totalBilled: number;
  paidAmount: number;
  pendingAmount: number;
  overdueAmount: number;
  cancelledAmount: number;
  invoiceCount: number;
}

export interface InvoiceTotals {
  subtotal: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
  balanceDue: number;
}
