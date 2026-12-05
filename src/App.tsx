import { useEffect, useMemo, useRef, useState } from 'react';
import { AuthGateView } from './components/AuthGateView';
import { ClientsView } from './components/ClientsView';
import { GuidesView } from './components/GuidesView';
import { InvoiceEditor } from './components/InvoiceEditor';
import { InvoicePreview } from './components/InvoicePreview';
import { InvoiceTracker } from './components/InvoiceTracker';
import { ProfileSettingsView } from './components/ProfileSettingsView';
import { SendEmailModal } from './components/SendEmailModal';
import { TimeTrackerView } from './components/TimeTrackerView';
import { AppView, TopBar } from './components/TopBar';
import { useAuth } from './context/AuthContext';
import {
  createBlankInvoice,
  createDefaultFreelancerProfile,
  generateId,
  getNextInvoiceNumber,
  profileToPartyDetails,
} from './data/defaultInvoices';
import {
  createInvoiceRecord,
  createProjectRecord,
  createTimeLogRecord,
  deleteClientRecord,
  deleteInvoiceRecord,
  deleteProjectRecord,
  deleteTimeLogRecord,
  ensureUserProfile,
  markTimeLogsBilled,
  saveClientRecord,
  subscribeClients,
  subscribeInvoices,
  subscribeMonthlyEarnings,
  subscribeProjects,
  subscribeTimeLogs,
  subscribeUserProfile,
  syncMonthlyEarnings,
  updateInvoiceFields,
  updateInvoiceStatusRecord,
  updateProjectStatus,
  updateUserProfile,
} from './services/firestoreService';
import {
  ClientRecord,
  FreelancerProfile,
  Invoice,
  InvoiceStatus,
  MonthlyEarningsRecord,
  PartyDetails,
  ProjectRecord,
  TimeLogRecord,
} from './types/invoice';
import { addDaysISO, formatDateDisplay, getTodayISO } from './utils/invoiceCalculations';

export default function App() {
  const { user, loading: authLoading } = useAuth();
  const [workspaceReady, setWorkspaceReady] = useState(false);

  const [profile, setProfile] = useState<FreelancerProfile | null>(null);
  const [clients, setClients] = useState<ClientRecord[]>([]);
  const [projects, setProjects] = useState<ProjectRecord[]>([]);
  const [timeLogs, setTimeLogs] = useState<TimeLogRecord[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [monthlyEarnings, setMonthlyEarnings] = useState<MonthlyEarningsRecord[]>([]);

  const [activeView, setActiveView] = useState<AppView>('editor');
  const [activeInvoiceId, setActiveInvoiceId] = useState<string>('');
  const [emailModalInvoice, setEmailModalInvoice] = useState<Invoice | null>(null);

  const pendingSaveTimers = useRef<Map<string, number>>(new Map());

  useEffect(() => {
    if (!user) {
      setWorkspaceReady(false);
      setProfile(null);
      setClients([]);
      setProjects([]);
      setTimeLogs([]);
      setInvoices([]);
      setMonthlyEarnings([]);
      return;
    }

    let cancelled = false;
    const unsubs: Array<() => void> = [];

    const init = async () => {
      const initialProfile = await ensureUserProfile(
        user.uid,
        user.displayName,
        user.email
      );
      if (cancelled) return;
      setProfile(initialProfile);

      unsubs.push(
        subscribeUserProfile(user.uid, (nextProfile) => {
          setProfile(nextProfile);
        }),
        subscribeClients(user.uid, (nextClients) => {
          setClients(nextClients);
        }),
        subscribeProjects(user.uid, (nextProjects) => {
          setProjects(nextProjects);
        }),
        subscribeTimeLogs(user.uid, (nextLogs) => {
          setTimeLogs(nextLogs);
        }),
        subscribeInvoices(user.uid, (nextInvoices) => {
          setInvoices(nextInvoices);
          setActiveInvoiceId((prevId) => {
            if (prevId && nextInvoices.some((i) => i.id === prevId)) {
              return prevId;
            }
            return nextInvoices[0]?.id ?? '';
          });
        }),
        subscribeMonthlyEarnings(user.uid, (nextMonthly) => {
          setMonthlyEarnings(nextMonthly);
        })
      );

      setWorkspaceReady(true);
    };

    void init();

    return () => {
      cancelled = true;
      for (const unsub of unsubs) {
        unsub();
      }
      for (const timer of pendingSaveTimers.current.values()) {
        window.clearTimeout(timer);
      }
      pendingSaveTimers.current.clear();
    };
  }, [user]);

  // Synchronize monthly earnings ledger whenever invoices change
  useEffect(() => {
    if (!user || !workspaceReady || !profile) return;
    void syncMonthlyEarnings(
      user.uid,
      invoices,
      monthlyEarnings,
      profile.defaultCurrency
    );
  }, [user, workspaceReady, profile, invoices, monthlyEarnings]);

  const effectiveProfile = useMemo(() => {
    if (profile) return profile;
    return createDefaultFreelancerProfile(
      user?.uid ?? '',
      user?.displayName,
      user?.email
    );
  }, [profile, user]);

  const activeInvoice = useMemo(() => {
    return (
      invoices.find((inv) => inv.id === activeInvoiceId) ?? invoices[0] ?? null
    );
  }, [invoices, activeInvoiceId]);

  const handleUpdateInvoice = (updated: Invoice) => {
    if (!user) return;
    // Optimistic immediate UI update
    setInvoices((prev) =>
      prev.map((inv) => (inv.id === updated.id ? updated : inv))
    );

    const existingTimer = pendingSaveTimers.current.get(updated.id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
    }

    const timer = window.setTimeout(() => {
      pendingSaveTimers.current.delete(updated.id);
      void updateInvoiceFields(user.uid, updated);
    }, 450);
    pendingSaveTimers.current.set(updated.id, timer);
  };

  const handleUpdateStatus = async (id: string, status: InvoiceStatus) => {
    if (!user) return;
    const target = invoices.find((inv) => inv.id === id);
    await updateInvoiceStatusRecord(user.uid, id, status, target?.sentAt ?? '');
  };

  const handleCreateNewInvoice = async (prefillClient?: ClientRecord) => {
    if (!user) return;
    const next = createBlankInvoice(invoices, user.uid, effectiveProfile);
    if (prefillClient) {
      next.clientId = prefillClient.id;
      next.to = {
        name: prefillClient.name,
        company: prefillClient.company,
        contactName: prefillClient.company || prefillClient.name,
        email: prefillClient.email,
        phone: prefillClient.phone,
        address: prefillClient.address,
        taxId: prefillClient.taxId,
      };
    }
    setActiveInvoiceId(next.id);
    setActiveView('editor');
    await createInvoiceRecord(user.uid, next);
  };

  const handleDuplicateInvoice = async (source: Invoice) => {
    if (!user) return;
    const issueDate = getTodayISO();
    const copy: Invoice = {
      ...source,
      id: generateId(),
      ownerUid: user.uid,
      invoiceNumber: getNextInvoiceNumber(invoices),
      status: 'draft',
      issueDate,
      dueDate: addDaysISO(issueDate, 14),
      sentAt: '',
      paidAt: '',
      from: { ...source.from },
      to: { ...source.to },
      items: source.items.map((item) => ({ ...item, id: generateId() })),
      updatedAt: new Date().toISOString(),
    };
    setActiveInvoiceId(copy.id);
    setActiveView('editor');
    await createInvoiceRecord(user.uid, copy);
  };

  const handleDeleteInvoice = async (id: string) => {
    if (!user) return;
    const timer = pendingSaveTimers.current.get(id);
    if (timer) {
      window.clearTimeout(timer);
      pendingSaveTimers.current.delete(id);
    }
    await deleteInvoiceRecord(user.uid, id);
  };

  const handleSaveClientFromInvoice = async (to: PartyDetails): Promise<string> => {
    if (!user) return '';
    const existing = clients.find(
      (c) => c.name.trim().toLowerCase() === to.name.trim().toLowerCase()
    );
    const id = existing?.id ?? generateId();
    await saveClientRecord(
      user.uid,
      {
        id,
        ownerUid: user.uid,
        name: to.name.trim(),
        company: to.company ?? '',
        email: to.email,
        phone: to.phone,
        address: to.address,
        taxId: to.taxId,
        notes: existing?.notes ?? '',
      },
      !existing
    );
    return id;
  };

  const handleConvertProjectToInvoice = async (
    project: ProjectRecord,
    logs: TimeLogRecord[]
  ) => {
    if (!user || logs.length === 0) return;

    const linkedClient = clients.find(
      (c) =>
        (project.clientId && c.id === project.clientId) ||
        (project.clientName &&
          c.name.trim().toLowerCase() === project.clientName.trim().toLowerCase())
    );

    const newInvoice = createBlankInvoice(invoices, user.uid, effectiveProfile);
    newInvoice.currency = project.currency || effectiveProfile.defaultCurrency;
    newInvoice.from = profileToPartyDetails(effectiveProfile);

    if (linkedClient) {
      newInvoice.clientId = linkedClient.id;
      newInvoice.to = {
        name: linkedClient.name,
        company: linkedClient.company,
        contactName: linkedClient.company || linkedClient.name,
        email: linkedClient.email,
        phone: linkedClient.phone,
        address: linkedClient.address,
        taxId: linkedClient.taxId,
      };
    } else if (project.clientName) {
      newInvoice.to.name = project.clientName;
    }

    newInvoice.items = logs.slice(0, 50).map((log) => ({
      id: generateId(),
      description: `${project.name} (${formatDateDisplay(log.date)})${
        log.notes ? ` — ${log.notes}` : ''
      }`,
      quantity: log.hours,
      rate: log.hourlyRate,
    }));

    await createInvoiceRecord(user.uid, newInvoice);
    await markTimeLogsBilled(
      user.uid,
      logs.slice(0, 50).map((l) => l.id),
      newInvoice.id
    );

    setActiveInvoiceId(newInvoice.id);
    setActiveView('editor');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="space-y-2 text-center">
          <p className="font-display text-lg font-bold text-slate-900">Clearledger</p>
          <p className="text-sm text-slate-500">Loading workspace...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthGateView />;
  }

  if (!workspaceReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="space-y-2 text-center">
          <p className="font-display text-lg font-bold text-slate-900">Clearledger</p>
          <p className="text-sm text-slate-500">Syncing your freelancer workspace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <TopBar
        activeView={activeView}
        onSelectView={setActiveView}
        onCreateNewInvoice={() => void handleCreateNewInvoice()}
        invoiceCount={invoices.length}
        freelancerName={effectiveProfile.displayName}
      />

      <main className="flex-1 pt-20">
        {activeView === 'editor' && (
          <div className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6">
            {activeInvoice ? (
              <div className="grid grid-cols-1 lg:grid-cols-12 lg:gap-8 items-start">
                <div className="no-print lg:col-span-5 py-6 lg:pr-2">
                  <InvoiceEditor
                    invoice={activeInvoice}
                    allInvoices={invoices}
                    profile={effectiveProfile}
                    savedClients={clients}
                    onChange={handleUpdateInvoice}
                    onSelectInvoice={(id) => setActiveInvoiceId(id)}
                    onDuplicateInvoice={(inv) => void handleDuplicateInvoice(inv)}
                    onSaveClientFromInvoice={handleSaveClientFromInvoice}
                  />
                </div>

                <div className="lg:col-span-7 lg:sticky lg:top-16 lg:max-h-[calc(100vh-4rem)] lg:overflow-y-auto py-6 lg:pl-6 lg:border-l lg:border-slate-200 print-only-container">
                  <InvoicePreview
                    invoice={activeInvoice}
                    onStatusChange={(status) =>
                      void handleUpdateStatus(activeInvoice.id, status)
                    }
                    onOpenEmailModal={() => setEmailModalInvoice(activeInvoice)}
                  />
                </div>
              </div>
            ) : (
              <div className="py-24 text-center space-y-4">
                <h1 className="font-display text-xl font-bold text-slate-900">
                  Start your first invoice
                </h1>
                <p className="text-sm text-slate-600 max-w-md mx-auto">
                  Create an invoice with your branding, client details, line items, discounts, and tax—or convert tracked project hours directly.
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => void handleCreateNewInvoice()}
                    className="btn-press px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors cursor-pointer"
                  >
                    Create Invoice
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveView('time')}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                  >
                    Log Work Hours
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeView === 'tracker' && (
          <InvoiceTracker
            invoices={invoices}
            monthlyEarnings={monthlyEarnings}
            defaultCurrency={effectiveProfile.defaultCurrency}
            onEditInvoice={(id) => {
              setActiveInvoiceId(id);
              setActiveView('editor');
            }}
            onUpdateStatus={(id, status) => void handleUpdateStatus(id, status)}
            onDuplicateInvoice={(inv) => void handleDuplicateInvoice(inv)}
            onDeleteInvoice={(id) => void handleDeleteInvoice(id)}
            onOpenEmailModal={(inv) => setEmailModalInvoice(inv)}
            onCreateNewInvoice={() => void handleCreateNewInvoice()}
          />
        )}

        {activeView === 'time' && (
          <TimeTrackerView
            ownerUid={user.uid}
            profile={effectiveProfile}
            clients={clients}
            projects={projects}
            timeLogs={timeLogs}
            invoices={invoices}
            onCreateProject={(p) => createProjectRecord(user.uid, p)}
            onToggleProjectStatus={(pid, status) =>
              updateProjectStatus(user.uid, pid, status)
            }
            onDeleteProject={(pid) => deleteProjectRecord(user.uid, pid)}
            onCreateTimeLog={(l) => createTimeLogRecord(user.uid, l)}
            onDeleteTimeLog={(lid) => deleteTimeLogRecord(user.uid, lid)}
            onConvertProjectToInvoice={handleConvertProjectToInvoice}
          />
        )}

        {activeView === 'clients' && (
          <ClientsView
            ownerUid={user.uid}
            clients={clients}
            invoices={invoices}
            onSaveClient={(c, isNew) => saveClientRecord(user.uid, c, isNew)}
            onDeleteClient={(cid) => deleteClientRecord(user.uid, cid)}
            onCreateInvoiceForClient={(client) => void handleCreateNewInvoice(client)}
            onEditInvoice={(id) => {
              setActiveInvoiceId(id);
              setActiveView('editor');
            }}
          />
        )}

        {activeView === 'settings' && (
          <ProfileSettingsView
            profile={effectiveProfile}
            onSaveProfile={(updated) => updateUserProfile(user.uid, updated)}
          />
        )}

        {activeView === 'guides' && <GuidesView />}
      </main>

      <footer className="no-print border-t border-slate-200 bg-white">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4 text-xs text-slate-500">
          <span>
            Clearledger · Signed in as {effectiveProfile.displayName}
            {effectiveProfile.companyName ? ` (${effectiveProfile.companyName})` : ''}
          </span>
          <button
            type="button"
            onClick={() => setActiveView('guides')}
            className="text-slate-600 hover:text-slate-900 underline-offset-2 hover:underline cursor-pointer"
          >
            Documentation & Guides
          </button>
        </div>
      </footer>

      {emailModalInvoice && (
        <SendEmailModal
          invoice={emailModalInvoice}
          onClose={() => setEmailModalInvoice(null)}
          onMarkedSent={async () => {
            if (emailModalInvoice.status === 'draft') {
              await handleUpdateStatus(emailModalInvoice.id, 'pending');
            }
          }}
        />
      )}
    </div>
  );
}
