import {
  FreelancerProfile,
  Invoice,
  PartyDetails,
} from '../types/invoice';
import { addDaysISO, getTodayISO } from '../utils/invoiceCalculations';

export const DEFAULT_SENDER_PROFILE: PartyDetails = {
  name: 'Alex Mercer',
  contactName: 'Mercer Product Studio',
  company: 'Mercer Product Studio',
  logoDataUrl: '',
  email: 'billing@mercerstudio.co',
  phone: '+1 (415) 890-2410',
  address: '548 Market St, Suite 412\nSan Francisco, CA 94104',
  taxId: 'EIN 84-3910482',
};

export function createDefaultFreelancerProfile(
  ownerUid: string,
  displayName?: string | null,
  email?: string | null
): FreelancerProfile {
  return {
    ownerUid,
    displayName: displayName?.trim() || 'Freelancer',
    companyName: '',
    logoDataUrl: '',
    email: email?.trim() || '',
    phone: '',
    address: '',
    taxId: '',
    defaultCurrency: 'USD',
    defaultHourlyRate: 100,
  };
}

export function profileToPartyDetails(profile: FreelancerProfile): PartyDetails {
  return {
    name: profile.displayName,
    contactName: profile.companyName,
    company: profile.companyName,
    logoDataUrl: profile.logoDataUrl,
    email: profile.email,
    phone: profile.phone,
    address: profile.address,
    taxId: profile.taxId,
  };
}

export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export function getNextInvoiceNumber(existingInvoices: Invoice[]): string {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;
  let maxSeq = 0;

  for (const inv of existingInvoices) {
    const match = inv.invoiceNumber.match(/(\d+)$/);
    if (match) {
      const num = parseInt(match[1], 10);
      if (!Number.isNaN(num) && num > maxSeq) {
        maxSeq = num;
      }
    }
  }

  return `${prefix}${String(maxSeq + 1).padStart(3, '0')}`;
}

export function createBlankInvoice(
  existingInvoices: Invoice[],
  ownerUid: string,
  profile: FreelancerProfile
): Invoice {
  const issueDate = getTodayISO();
  return {
    id: generateId(),
    ownerUid,
    invoiceNumber: getNextInvoiceNumber(existingInvoices),
    status: 'draft',
    issueDate,
    dueDate: addDaysISO(issueDate, 14),
    currency: profile.defaultCurrency || 'USD',
    clientId: '',
    from: profileToPartyDetails(profile),
    to: {
      name: '',
      contactName: '',
      company: '',
      email: '',
      phone: '',
      address: '',
      taxId: '',
    },
    items: [
      {
        id: generateId(),
        description: '',
        quantity: 1,
        rate: profile.defaultHourlyRate || 0,
      },
    ],
    discountType: 'percent',
    discountValue: 0,
    taxLabel: 'Tax',
    taxRate: 0,
    notes: 'Thank you for your business. Please remit payment by the due date.',
    terms: 'Net 14 · Bank transfer / ACH upon receipt.',
    sentAt: '',
    paidAt: '',
    updatedAt: new Date().toISOString(),
  };
}
