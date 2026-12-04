import {
  ClientRecord,
  FreelancerProfile,
  Invoice,
  LineItem,
  PartyDetails,
  ProjectRecord,
  TimeLogRecord,
} from '../types/invoice';

export const BLUEPRINT_LIMITS = {
  MAX_ID_LEN: 128,
  MAX_DISPLAY_NAME: 120,
  MAX_COMPANY_NAME: 120,
  MAX_LOGO_DATA_URL: 200000,
  MAX_EMAIL: 160,
  MAX_PHONE: 40,
  MAX_ADDRESS: 400,
  MAX_TAX_ID: 64,
  MAX_CLIENT_NOTES: 1000,
  MAX_PROJECT_NAME: 140,
  MAX_TIME_LOG_NOTES: 500,
  MAX_INVOICE_NUMBER: 40,
  MAX_TAX_LABEL: 40,
  MAX_INVOICE_NOTES: 2000,
  MAX_INVOICE_TERMS: 2000,
  MAX_LINE_ITEMS: 50,
  ID_REGEX: /^[a-zA-Z0-9_-]+$/,
  ISO_DATE_REGEX: /^\d{4}-\d{2}-\d{2}$/,
  MONTH_KEY_REGEX: /^\d{4}-\d{2}$/,
};

export function clampString(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.slice(0, maxLen);
}

export function clampNumber(val: unknown, min: number, max: number): number {
  const n = Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.min(max, Math.max(min, n));
}

export function isValidEmailAddress(email: string): boolean {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= BLUEPRINT_LIMITS.MAX_EMAIL;
}

export function isSafeImageDataUrl(url: string): boolean {
  if (!url) return true;
  return (
    /^data:image\/(png|jpeg|jpg|webp|svg\+xml);base64,[A-Za-z0-9+/=]+$/.test(url) &&
    url.length <= BLUEPRINT_LIMITS.MAX_LOGO_DATA_URL
  );
}

export function sanitizePartyDetails(party: PartyDetails, includeBranding = false): PartyDetails {
  const base: PartyDetails = {
    name: clampString(party.name, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME),
    contactName: clampString(party.contactName, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME),
    email: clampString(party.email, BLUEPRINT_LIMITS.MAX_EMAIL),
    phone: clampString(party.phone, BLUEPRINT_LIMITS.MAX_PHONE),
    address: clampString(party.address, BLUEPRINT_LIMITS.MAX_ADDRESS),
    taxId: clampString(party.taxId, BLUEPRINT_LIMITS.MAX_TAX_ID),
  };

  if (typeof party.company === 'string') {
    base.company = clampString(party.company, BLUEPRINT_LIMITS.MAX_COMPANY_NAME);
  }
  if (includeBranding && typeof party.logoDataUrl === 'string') {
    base.logoDataUrl = isSafeImageDataUrl(party.logoDataUrl) ? party.logoDataUrl : '';
  }

  return base;
}

export function sanitizeLineItems(items: LineItem[]): LineItem[] {
  return items.slice(0, BLUEPRINT_LIMITS.MAX_LINE_ITEMS).map((item, idx) => ({
    id: clampString(item.id || `item-${idx + 1}`, BLUEPRINT_LIMITS.MAX_ID_LEN),
    description: clampString(item.description, 300),
    quantity: clampNumber(item.quantity, 0, 100000),
    rate: clampNumber(item.rate, 0, 10000000),
  }));
}

export function sanitizeFreelancerProfile(profile: FreelancerProfile): Omit<FreelancerProfile, 'ownerUid'> & { ownerUid: string } {
  return {
    ownerUid: clampString(profile.ownerUid, BLUEPRINT_LIMITS.MAX_ID_LEN),
    displayName: clampString(profile.displayName.trim() || 'Freelancer', BLUEPRINT_LIMITS.MAX_DISPLAY_NAME),
    companyName: clampString(profile.companyName, BLUEPRINT_LIMITS.MAX_COMPANY_NAME),
    logoDataUrl: isSafeImageDataUrl(profile.logoDataUrl) ? profile.logoDataUrl : '',
    email: clampString(profile.email, BLUEPRINT_LIMITS.MAX_EMAIL),
    phone: clampString(profile.phone, BLUEPRINT_LIMITS.MAX_PHONE),
    address: clampString(profile.address, BLUEPRINT_LIMITS.MAX_ADDRESS),
    taxId: clampString(profile.taxId, BLUEPRINT_LIMITS.MAX_TAX_ID),
    defaultCurrency: profile.defaultCurrency,
    defaultHourlyRate: clampNumber(profile.defaultHourlyRate, 0, 100000),
  };
}

export function sanitizeClientRecord(client: ClientRecord): ClientRecord {
  return {
    id: clampString(client.id, BLUEPRINT_LIMITS.MAX_ID_LEN),
    ownerUid: clampString(client.ownerUid, BLUEPRINT_LIMITS.MAX_ID_LEN),
    name: clampString(client.name.trim() || 'Unnamed Client', BLUEPRINT_LIMITS.MAX_DISPLAY_NAME),
    company: clampString(client.company, BLUEPRINT_LIMITS.MAX_COMPANY_NAME),
    email: clampString(client.email, BLUEPRINT_LIMITS.MAX_EMAIL),
    phone: clampString(client.phone, BLUEPRINT_LIMITS.MAX_PHONE),
    address: clampString(client.address, BLUEPRINT_LIMITS.MAX_ADDRESS),
    taxId: clampString(client.taxId, BLUEPRINT_LIMITS.MAX_TAX_ID),
    notes: clampString(client.notes, BLUEPRINT_LIMITS.MAX_CLIENT_NOTES),
  };
}

export function sanitizeProjectRecord(project: ProjectRecord): ProjectRecord {
  return {
    id: clampString(project.id, BLUEPRINT_LIMITS.MAX_ID_LEN),
    ownerUid: clampString(project.ownerUid, BLUEPRINT_LIMITS.MAX_ID_LEN),
    name: clampString(project.name.trim() || 'Untitled Project', BLUEPRINT_LIMITS.MAX_PROJECT_NAME),
    clientId: clampString(project.clientId, BLUEPRINT_LIMITS.MAX_ID_LEN),
    clientName: clampString(project.clientName, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME),
    hourlyRate: clampNumber(project.hourlyRate, 0, 100000),
    currency: project.currency,
    status: project.status === 'completed' ? 'completed' : 'active',
    completedDate: clampString(project.completedDate, 20),
  };
}

export function sanitizeTimeLogRecord(log: TimeLogRecord): TimeLogRecord {
  return {
    id: clampString(log.id, BLUEPRINT_LIMITS.MAX_ID_LEN),
    ownerUid: clampString(log.ownerUid, BLUEPRINT_LIMITS.MAX_ID_LEN),
    projectId: clampString(log.projectId, BLUEPRINT_LIMITS.MAX_ID_LEN),
    projectName: clampString(log.projectName || 'Project', BLUEPRINT_LIMITS.MAX_PROJECT_NAME),
    clientName: clampString(log.clientName, BLUEPRINT_LIMITS.MAX_DISPLAY_NAME),
    date: BLUEPRINT_LIMITS.ISO_DATE_REGEX.test(log.date) ? log.date : new Date().toISOString().slice(0, 10),
    hours: clampNumber(log.hours, 0.1, 24),
    hourlyRate: clampNumber(log.hourlyRate, 0, 100000),
    notes: clampString(log.notes, BLUEPRINT_LIMITS.MAX_TIME_LOG_NOTES),
    billedInvoiceId: clampString(log.billedInvoiceId, BLUEPRINT_LIMITS.MAX_ID_LEN),
  };
}

export function sanitizeInvoicePayload(invoice: Invoice) {
  const safeIssue = BLUEPRINT_LIMITS.ISO_DATE_REGEX.test(invoice.issueDate)
    ? invoice.issueDate
    : new Date().toISOString().slice(0, 10);
  const safeDue = BLUEPRINT_LIMITS.ISO_DATE_REGEX.test(invoice.dueDate)
    ? invoice.dueDate
    : safeIssue;

  return {
    ownerUid: clampString(invoice.ownerUid, BLUEPRINT_LIMITS.MAX_ID_LEN),
    invoiceNumber: clampString(invoice.invoiceNumber.trim() || 'DRAFT', BLUEPRINT_LIMITS.MAX_INVOICE_NUMBER),
    status: invoice.status,
    issueDate: safeIssue,
    dueDate: safeDue,
    currency: invoice.currency,
    clientId: clampString(invoice.clientId, BLUEPRINT_LIMITS.MAX_ID_LEN),
    from: sanitizePartyDetails(invoice.from, true),
    to: sanitizePartyDetails(invoice.to, false),
    items: sanitizeLineItems(invoice.items),
    discountType: invoice.discountType,
    discountValue: clampNumber(invoice.discountValue, 0, 10000000),
    taxLabel: clampString(invoice.taxLabel, BLUEPRINT_LIMITS.MAX_TAX_LABEL),
    taxRate: clampNumber(invoice.taxRate, 0, 100),
    notes: clampString(invoice.notes, BLUEPRINT_LIMITS.MAX_INVOICE_NOTES),
    terms: clampString(invoice.terms, BLUEPRINT_LIMITS.MAX_INVOICE_TERMS),
    sentAt: clampString(invoice.sentAt, 40),
    paidAt: clampString(invoice.paidAt, 40),
  };
}
