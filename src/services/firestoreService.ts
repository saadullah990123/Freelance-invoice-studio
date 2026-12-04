import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { createDefaultFreelancerProfile } from '../data/defaultInvoices';
import { OperationType, db, handleFirestoreError } from '../lib/firebase';
import {
  ClientRecord,
  CurrencyCode,
  FreelancerProfile,
  Invoice,
  InvoiceStatus,
  MonthlyEarningsRecord,
  ProjectRecord,
  ProjectStatus,
  TimeLogRecord,
} from '../types/invoice';
import {
  calculateInvoiceTotals,
  getEffectiveInvoiceStatus,
  getTodayISO,
} from '../utils/invoiceCalculations';
import {
  sanitizeClientRecord,
  sanitizeFreelancerProfile,
  sanitizeInvoicePayload,
  sanitizeProjectRecord,
  sanitizeTimeLogRecord,
} from '../utils/validation';

export async function ensureUserProfile(
  uid: string,
  displayName?: string | null,
  email?: string | null
): Promise<FreelancerProfile> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data() as FreelancerProfile;
      return data;
    }
    const initial = sanitizeFreelancerProfile(
      createDefaultFreelancerProfile(uid, displayName, email)
    );
    await setDoc(ref, {
      ...initial,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return initial;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeUserProfile(
  uid: string,
  onData: (profile: FreelancerProfile) => void
): () => void {
  const path = `users/${uid}`;
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      if (snap.exists()) {
        onData(snap.data() as FreelancerProfile);
      }
    },
    (error) => {
      handleFirestoreError(error, OperationType.GET, path);
    }
  );
}

export async function updateUserProfile(
  uid: string,
  profile: FreelancerProfile
): Promise<void> {
  const path = `users/${uid}`;
  const sanitized = sanitizeFreelancerProfile({ ...profile, ownerUid: uid });
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      displayName: sanitized.displayName,
      companyName: sanitized.companyName,
      logoDataUrl: sanitized.logoDataUrl,
      email: sanitized.email,
      phone: sanitized.phone,
      address: sanitized.address,
      taxId: sanitized.taxId,
      defaultCurrency: sanitized.defaultCurrency,
      defaultHourlyRate: sanitized.defaultHourlyRate,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export function subscribeClients(
  uid: string,
  onData: (clients: ClientRecord[]) => void
): () => void {
  const path = `users/${uid}/clients`;
  const q = query(collection(db, 'users', uid, 'clients'), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: ClientRecord[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<ClientRecord, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function saveClientRecord(
  uid: string,
  client: ClientRecord,
  isNew: boolean
): Promise<void> {
  const path = `users/${uid}/clients/${client.id}`;
  const sanitized = sanitizeClientRecord({ ...client, ownerUid: uid });
  try {
    const ref = doc(db, 'users', uid, 'clients', sanitized.id);
    if (isNew) {
      await setDoc(ref, {
        ownerUid: sanitized.ownerUid,
        name: sanitized.name,
        company: sanitized.company,
        email: sanitized.email,
        phone: sanitized.phone,
        address: sanitized.address,
        taxId: sanitized.taxId,
        notes: sanitized.notes,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(ref, {
        name: sanitized.name,
        company: sanitized.company,
        email: sanitized.email,
        phone: sanitized.phone,
        address: sanitized.address,
        taxId: sanitized.taxId,
        notes: sanitized.notes,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, isNew ? OperationType.CREATE : OperationType.UPDATE, path);
  }
}

export async function deleteClientRecord(uid: string, clientId: string): Promise<void> {
  const path = `users/${uid}/clients/${clientId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'clients', clientId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeProjects(
  uid: string,
  onData: (projects: ProjectRecord[]) => void
): () => void {
  const path = `users/${uid}/projects`;
  const q = query(collection(db, 'users', uid, 'projects'), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: ProjectRecord[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<ProjectRecord, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => a.name.localeCompare(b.name));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createProjectRecord(
  uid: string,
  project: ProjectRecord
): Promise<void> {
  const path = `users/${uid}/projects/${project.id}`;
  const sanitized = sanitizeProjectRecord({ ...project, ownerUid: uid });
  try {
    await setDoc(doc(db, 'users', uid, 'projects', sanitized.id), {
      ownerUid: sanitized.ownerUid,
      name: sanitized.name,
      clientId: sanitized.clientId,
      clientName: sanitized.clientName,
      hourlyRate: sanitized.hourlyRate,
      currency: sanitized.currency,
      status: sanitized.status,
      completedDate: sanitized.completedDate,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateProjectStatus(
  uid: string,
  projectId: string,
  status: ProjectStatus
): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'projects', projectId), {
      status,
      completedDate: status === 'completed' ? getTodayISO() : '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectRecord(uid: string, projectId: string): Promise<void> {
  const path = `users/${uid}/projects/${projectId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'projects', projectId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeTimeLogs(
  uid: string,
  onData: (logs: TimeLogRecord[]) => void
): () => void {
  const path = `users/${uid}/timeLogs`;
  const q = query(collection(db, 'users', uid, 'timeLogs'), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: TimeLogRecord[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<TimeLogRecord, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => (b.date || '').localeCompare(a.date || ''));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createTimeLogRecord(
  uid: string,
  log: TimeLogRecord
): Promise<void> {
  const path = `users/${uid}/timeLogs/${log.id}`;
  const sanitized = sanitizeTimeLogRecord({ ...log, ownerUid: uid });
  try {
    await setDoc(doc(db, 'users', uid, 'timeLogs', sanitized.id), {
      ownerUid: sanitized.ownerUid,
      projectId: sanitized.projectId,
      projectName: sanitized.projectName,
      clientName: sanitized.clientName,
      date: sanitized.date,
      hours: sanitized.hours,
      hourlyRate: sanitized.hourlyRate,
      notes: sanitized.notes,
      billedInvoiceId: sanitized.billedInvoiceId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markTimeLogsBilled(
  uid: string,
  logIds: string[],
  invoiceId: string
): Promise<void> {
  if (logIds.length === 0) return;
  const path = `users/${uid}/timeLogs`;
  try {
    const batch = writeBatch(db);
    for (const logId of logIds) {
      batch.update(doc(db, 'users', uid, 'timeLogs', logId), {
        billedInvoiceId: invoiceId,
        updatedAt: serverTimestamp(),
      });
    }
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteTimeLogRecord(uid: string, logId: string): Promise<void> {
  const path = `users/${uid}/timeLogs/${logId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'timeLogs', logId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeInvoices(
  uid: string,
  onData: (invoices: Invoice[]) => void
): () => void {
  const path = `users/${uid}/invoices`;
  const q = query(collection(db, 'users', uid, 'invoices'), where('ownerUid', '==', uid));
  return onSnapshot(
    q,
    (snap) => {
      const list: Invoice[] = snap.docs
        .map((d) => {
          const raw = d.data() as Record<string, unknown>;
          return {
            ...(raw as unknown as Omit<Invoice, 'id'>),
            id: d.id,
            updatedAt:
              typeof raw.updatedAt === 'string'
                ? raw.updatedAt
                : new Date().toISOString(),
          };
        })
        .sort((a, b) => (b.issueDate || '').localeCompare(a.issueDate || ''));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function createInvoiceRecord(uid: string, invoice: Invoice): Promise<void> {
  const path = `users/${uid}/invoices/${invoice.id}`;
  const payload = sanitizeInvoicePayload({ ...invoice, ownerUid: uid });
  try {
    await setDoc(doc(db, 'users', uid, 'invoices', invoice.id), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateInvoiceFields(uid: string, invoice: Invoice): Promise<void> {
  const path = `users/${uid}/invoices/${invoice.id}`;
  const payload = sanitizeInvoicePayload({ ...invoice, ownerUid: uid });
  try {
    await updateDoc(doc(db, 'users', uid, 'invoices', invoice.id), {
      invoiceNumber: payload.invoiceNumber,
      issueDate: payload.issueDate,
      dueDate: payload.dueDate,
      currency: payload.currency,
      clientId: payload.clientId,
      from: payload.from,
      to: payload.to,
      items: payload.items,
      discountType: payload.discountType,
      discountValue: payload.discountValue,
      taxLabel: payload.taxLabel,
      taxRate: payload.taxRate,
      notes: payload.notes,
      terms: payload.terms,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateInvoiceStatusRecord(
  uid: string,
  invoiceId: string,
  status: InvoiceStatus,
  existingSentAt = ''
): Promise<void> {
  const path = `users/${uid}/invoices/${invoiceId}`;
  const today = getTodayISO();
  const sentAt =
    status === 'pending' || status === 'overdue'
      ? existingSentAt || today
      : status === 'paid'
        ? existingSentAt || today
        : existingSentAt;
  const paidAt = status === 'paid' ? today : '';

  try {
    await updateDoc(doc(db, 'users', uid, 'invoices', invoiceId), {
      status,
      sentAt,
      paidAt,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInvoiceRecord(uid: string, invoiceId: string): Promise<void> {
  const path = `users/${uid}/invoices/${invoiceId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'invoices', invoiceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export function subscribeMonthlyEarnings(
  uid: string,
  onData: (records: MonthlyEarningsRecord[]) => void
): () => void {
  const path = `users/${uid}/monthlyEarnings`;
  const q = query(
    collection(db, 'users', uid, 'monthlyEarnings'),
    where('ownerUid', '==', uid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: MonthlyEarningsRecord[] = snap.docs
        .map((d) => ({
          ...(d.data() as Omit<MonthlyEarningsRecord, 'id'>),
          id: d.id,
        }))
        .sort((a, b) => (b.monthKey || '').localeCompare(a.monthKey || ''));
      onData(list);
    },
    (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    }
  );
}

export async function syncMonthlyEarnings(
  uid: string,
  invoices: Invoice[],
  existingRecords: MonthlyEarningsRecord[],
  defaultCurrency: CurrencyCode
): Promise<void> {
  const grouped = new Map<
    string,
    {
      totalBilled: number;
      paidAmount: number;
      pendingAmount: number;
      overdueAmount: number;
      cancelledAmount: number;
      invoiceCount: number;
      currency: CurrencyCode;
    }
  >();

  for (const inv of invoices) {
    const monthKey = (inv.issueDate || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(monthKey)) continue;

    const current = grouped.get(monthKey) ?? {
      totalBilled: 0,
      paidAmount: 0,
      pendingAmount: 0,
      overdueAmount: 0,
      cancelledAmount: 0,
      invoiceCount: 0,
      currency: inv.currency || defaultCurrency,
    };

    const total = Math.round(calculateInvoiceTotals(inv).total * 100) / 100;
    const status = getEffectiveInvoiceStatus(inv);

    current.invoiceCount += 1;
    if (status === 'cancelled') {
      current.cancelledAmount += total;
    } else {
      if (status !== 'draft') {
        current.totalBilled += total;
      }
      if (status === 'paid') current.paidAmount += total;
      else if (status === 'pending') current.pendingAmount += total;
      else if (status === 'overdue') current.overdueAmount += total;
    }

    grouped.set(monthKey, current);
  }

  const existingMap = new Map(existingRecords.map((r) => [r.monthKey, r]));

  for (const [monthKey, next] of grouped.entries()) {
    const prev = existingMap.get(monthKey);
    const rounded = {
      totalBilled: Math.round(next.totalBilled * 100) / 100,
      paidAmount: Math.round(next.paidAmount * 100) / 100,
      pendingAmount: Math.round(next.pendingAmount * 100) / 100,
      overdueAmount: Math.round(next.overdueAmount * 100) / 100,
      cancelledAmount: Math.round(next.cancelledAmount * 100) / 100,
      invoiceCount: next.invoiceCount,
      currency: next.currency,
    };

    const changed =
      !prev ||
      prev.totalBilled !== rounded.totalBilled ||
      prev.paidAmount !== rounded.paidAmount ||
      prev.pendingAmount !== rounded.pendingAmount ||
      prev.overdueAmount !== rounded.overdueAmount ||
      prev.cancelledAmount !== rounded.cancelledAmount ||
      prev.invoiceCount !== rounded.invoiceCount ||
      prev.currency !== rounded.currency;

    if (!changed) continue;

    const path = `users/${uid}/monthlyEarnings/${monthKey}`;
    try {
      const ref = doc(db, 'users', uid, 'monthlyEarnings', monthKey);
      if (!prev) {
        await setDoc(ref, {
          ownerUid: uid,
          monthKey,
          ...rounded,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(ref, {
          ...rounded,
          updatedAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, prev ? OperationType.UPDATE : OperationType.CREATE, path);
    }
  }
}
