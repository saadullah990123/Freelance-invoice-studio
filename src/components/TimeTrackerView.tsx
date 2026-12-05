import { CalendarDays, CheckCircle2, Clock3, FilePlus2, Plus, TrendingUp, CircleDollarSign, Trash2 } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import { generateId } from '../data/defaultInvoices';
import {
  ClientRecord,
  CurrencyCode,
  FreelancerProfile,
  Invoice,
  ProjectRecord,
  TimeLogRecord,
} from '../types/invoice';
import {
  CURRENCY_OPTIONS,
  calculateInvoiceTotals,
  formatCurrency,
  formatDateDisplay,
  getCurrentMonthKey,
  getEffectiveInvoiceStatus,
  getTodayISO,
  getWeekStartEndISO,
} from '../utils/invoiceCalculations';
import { BLUEPRINT_LIMITS } from '../utils/validation';

interface TimeTrackerViewProps {
  ownerUid: string;
  profile: FreelancerProfile;
  clients: ClientRecord[];
  projects: ProjectRecord[];
  timeLogs: TimeLogRecord[];
  invoices: Invoice[];
  onCreateProject: (project: ProjectRecord) => Promise<void>;
  onToggleProjectStatus: (projectId: string, nextStatus: 'active' | 'completed') => Promise<void>;
  onDeleteProject: (projectId: string) => Promise<void>;
  onCreateTimeLog: (log: TimeLogRecord) => Promise<void>;
  onDeleteTimeLog: (logId: string) => Promise<void>;
  onConvertProjectToInvoice: (project: ProjectRecord, logs: TimeLogRecord[]) => Promise<void>;
}

type LogRangeFilter = 'week' | 'today' | 'all';

export function TimeTrackerView({
  ownerUid,
  profile,
  clients,
  projects,
  timeLogs,
  invoices,
  onCreateProject,
  onToggleProjectStatus,
  onDeleteProject,
  onCreateTimeLog,
  onDeleteTimeLog,
  onConvertProjectToInvoice,
}: TimeTrackerViewProps) {
  const todayISO = getTodayISO();
  const weekRange = useMemo(() => getWeekStartEndISO(todayISO), [todayISO]);
  const currentMonthKey = getCurrentMonthKey();

  // New project form state
  const [projectName, setProjectName] = useState('');
  const [selectedClientId, setSelectedClientId] = useState('');
  const [projectRate, setProjectRate] = useState<number>(profile.defaultHourlyRate || 100);
  const [projectCurrency, setProjectCurrency] = useState<CurrencyCode>(
    profile.defaultCurrency || 'USD'
  );
  const [creatingProject, setCreatingProject] = useState(false);

  // New time log form state
  const [logProjectId, setLogProjectId] = useState('');
  const [logDate, setLogDate] = useState(todayISO);
  const [logHours, setLogHours] = useState<number>(2);
  const [logNotes, setLogNotes] = useState('');
  const [creatingLog, setCreatingLog] = useState(false);

  const [logFilter, setLogFilter] = useState<LogRangeFilter>('week');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [convertingProjectId, setConvertingProjectId] = useState<string | null>(null);

  const activeLogProject = useMemo(() => {
    return projects.find((p) => p.id === logProjectId) ?? projects[0] ?? null;
  }, [projects, logProjectId]);

  // Weekly & Monthly Metrics
  const metrics = useMemo(() => {
    let hoursToday = 0;
    let hoursThisWeek = 0;
    let unbilledAmount = 0;

    for (const log of timeLogs) {
      if (log.date === todayISO) {
        hoursToday += log.hours;
      }
      if (log.date >= weekRange.start && log.date <= weekRange.end) {
        hoursThisWeek += log.hours;
      }
      if (!log.billedInvoiceId) {
        unbilledAmount += log.hours * log.hourlyRate;
      }
    }

    const projectsCompletedThisWeek = projects.filter(
      (p) =>
        p.status === 'completed' &&
        p.completedDate >= weekRange.start &&
        p.completedDate <= weekRange.end
    ).length;

    let monthlyPaid = 0;
    let monthlyPending = 0;
    for (const inv of invoices) {
      if ((inv.issueDate || '').slice(0, 7) !== currentMonthKey) continue;
      const status = getEffectiveInvoiceStatus(inv);
      const total = calculateInvoiceTotals(inv).total;
      if (status === 'paid') monthlyPaid += total;
      else if (status === 'pending' || status === 'overdue') monthlyPending += total;
    }

    return {
      hoursToday: Math.round(hoursToday * 100) / 100,
      hoursThisWeek: Math.round(hoursThisWeek * 100) / 100,
      projectsCompletedThisWeek,
      unbilledAmount,
      monthlyPaid,
      monthlyPending,
    };
  }, [timeLogs, projects, invoices, todayISO, weekRange, currentMonthKey]);

  const projectSummaries = useMemo(() => {
    return projects.map((proj) => {
      const logs = timeLogs.filter((l) => l.projectId === proj.id);
      const totalHours = logs.reduce((sum, l) => sum + l.hours, 0);
      const unbilledLogs = logs.filter((l) => !l.billedInvoiceId);
      const unbilledHours = unbilledLogs.reduce((sum, l) => sum + l.hours, 0);
      const unbilledValue = unbilledLogs.reduce((sum, l) => sum + l.hours * l.hourlyRate, 0);
      return {
        project: proj,
        totalHours: Math.round(totalHours * 100) / 100,
        unbilledHours: Math.round(unbilledHours * 100) / 100,
        unbilledValue,
        unbilledLogs,
      };
    });
  }, [projects, timeLogs]);

  const visibleLogs = useMemo(() => {
    return timeLogs.filter((log) => {
      if (logFilter === 'today') return log.date === todayISO;
      if (logFilter === 'week') return log.date >= weekRange.start && log.date <= weekRange.end;
      return true;
    });
  }, [timeLogs, logFilter, todayISO, weekRange]);

  const handleAddProject = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!projectName.trim()) {
      setErrorMsg('Please enter a project name.');
      return;
    }
    const client = clients.find((c) => c.id === selectedClientId);
    setCreatingProject(true);
    try {
      const newProj: ProjectRecord = {
        id: generateId(),
        ownerUid,
        name: projectName.trim(),
        clientId: client?.id ?? '',
        clientName: client?.name ?? '',
        hourlyRate: Math.max(0, Number(projectRate) || 0),
        currency: projectCurrency,
        status: 'active',
        completedDate: '',
      };
      await onCreateProject(newProj);
      setProjectName('');
      setLogProjectId(newProj.id);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to create project.');
    } finally {
      setCreatingProject(false);
    }
  };

  const handleAddLog = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!activeLogProject) {
      setErrorMsg('Create a project first before logging hours.');
      return;
    }
    if (!Number.isFinite(logHours) || logHours <= 0 || logHours > 24) {
      setErrorMsg('Work hours must be between 0.1 and 24 hours per entry.');
      return;
    }

    setCreatingLog(true);
    try {
      const newLog: TimeLogRecord = {
        id: generateId(),
        ownerUid,
        projectId: activeLogProject.id,
        projectName: activeLogProject.name,
        clientName: activeLogProject.clientName,
        date: logDate || todayISO,
        hours: Math.round(logHours * 100) / 100,
        hourlyRate: activeLogProject.hourlyRate,
        notes: logNotes.trim(),
        billedInvoiceId: '',
      };
      await onCreateTimeLog(newLog);
      setLogNotes('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to log work hours.');
    } finally {
      setCreatingLog(false);
    }
  };

  const handleConvert = async (project: ProjectRecord, logs: TimeLogRecord[]) => {
    if (logs.length === 0) return;
    setConvertingProjectId(project.id);
    setErrorMsg(null);
    try {
      await onConvertProjectToInvoice(project, logs);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to convert hours into invoice.');
    } finally {
      setConvertingProjectId(null);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm bg-white border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors';

  return (
    <div className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Time & Project Tracker
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Log daily work hours, monitor weekly project velocity, and convert billable hours directly into invoices.
        </p>
      </div>

      {/* Weekly & Monthly Summary Dashboard Strip */}
      <section
        aria-label="Time and earnings summary"
        className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        <div className="p-5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Hours Today</p>
            <Clock3 className="w-8 h-8 rounded-lg bg-blue-50 p-1.5 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.hoursToday.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500">{formatDateDisplay(todayISO)}</p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Hours This Week</p>
            <CalendarDays className="w-8 h-8 rounded-lg bg-blue-50 p-1.5 text-blue-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.hoursThisWeek.toFixed(1)}h
          </p>
          <p className="text-xs text-slate-500">
            {formatDateDisplay(weekRange.start)} – {formatDateDisplay(weekRange.end)}
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Completed This Week</p>
            <CheckCircle2 className="w-8 h-8 rounded-lg bg-emerald-50 p-1.5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {metrics.projectsCompletedThisWeek}
          </p>
          <p className="text-xs text-slate-500">
            {metrics.projectsCompletedThisWeek === 1 ? 'project' : 'projects'} finished
          </p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Unbilled Hours Value</p>
            <CircleDollarSign className="w-8 h-8 rounded-lg bg-amber-50 p-1.5 text-amber-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(metrics.unbilledAmount, profile.defaultCurrency)}
          </p>
          <p className="text-xs text-slate-500">Ready to invoice</p>
        </div>

        <div className="p-5 space-y-1">
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium text-slate-500">Monthly Earnings</p>
            <TrendingUp className="w-8 h-8 rounded-lg bg-emerald-50 p-1.5 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-2xl font-bold text-slate-900 tabular-nums">
            {formatCurrency(metrics.monthlyPaid, profile.defaultCurrency)}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            +{formatCurrency(metrics.monthlyPending, profile.defaultCurrency)} pending
          </p>
        </div>
      </section>

      {errorMsg && (
        <div role="alert" className="p-3 bg-red-50 border border-red-200 rounded-lg text-xs text-red-700">
          {errorMsg}
        </div>
      )}

      {/* Forms Row: Create Project & Log Work Hours */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Log Daily Hours + Create Project */}
        <div className="lg:col-span-5 space-y-6">
          <form
            onSubmit={handleAddLog}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Log Daily Work Hours
            </h2>

            {projects.length === 0 ? (
              <p className="text-xs text-slate-500">
                Create a project below first to start logging billable hours.
              </p>
            ) : (
              <>
                <div>
                  <label htmlFor="log-project" className="block text-xs font-medium text-slate-600 mb-1">
                    Project
                  </label>
                  <select
                    id="log-project"
                    value={activeLogProject?.id ?? ''}
                    onChange={(e) => setLogProjectId(e.target.value)}
                    className={`${inputClass} cursor-pointer`}
                  >
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name} ({formatCurrency(p.hourlyRate, p.currency)}/hr)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="log-date" className="block text-xs font-medium text-slate-600 mb-1">
                      Date
                    </label>
                    <input
                      id="log-date"
                      type="date"
                      value={logDate}
                      onChange={(e) => setLogDate(e.target.value)}
                      className={`${inputClass} font-mono`}
                    />
                  </div>
                  <div>
                    <label htmlFor="log-hours" className="block text-xs font-medium text-slate-600 mb-1">
                      Hours (max 24)
                    </label>
                    <input
                      id="log-hours"
                      type="number"
                      min="0.1"
                      max="24"
                      step="0.25"
                      value={logHours}
                      onChange={(e) =>
                        setLogHours(e.target.value === '' ? 0 : parseFloat(e.target.value))
                      }
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="log-notes" className="block text-xs font-medium text-slate-600 mb-1">
                    Work Summary (appears on invoice item)
                  </label>
                  <input
                    id="log-notes"
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.MAX_TIME_LOG_NOTES}
                    value={logNotes}
                    onChange={(e) => setLogNotes(e.target.value)}
                    placeholder="e.g. API auth endpoints & responsive invoice layout"
                    className={inputClass}
                  />
                </div>

                {activeLogProject && (
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-mono text-xs text-slate-600 tabular-nums">
                      Billable: {formatCurrency(logHours * activeLogProject.hourlyRate, activeLogProject.currency)}
                    </span>
                    <button
                      type="submit"
                      disabled={creatingLog}
                      className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{creatingLog ? 'Logging...' : 'Log Hours'}</span>
                    </button>
                  </div>
                )}
              </>
            )}
          </form>

          <form
            onSubmit={handleAddProject}
            className="bg-white border border-slate-200 rounded-lg p-5 space-y-4"
          >
            <h2 className="font-display text-sm font-semibold text-slate-900">
              Add Project
            </h2>

            <div>
              <label htmlFor="proj-name" className="block text-xs font-medium text-slate-600 mb-1">
                Project Name *
              </label>
              <input
                id="proj-name"
                type="text"
                required
                maxLength={BLUEPRINT_LIMITS.MAX_PROJECT_NAME}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. Q1 Web Platform Redesign"
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-1">
                <label htmlFor="proj-client" className="block text-xs font-medium text-slate-600 mb-1">
                  Client (optional)
                </label>
                <select
                  id="proj-client"
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="">No client linked</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="proj-rate" className="block text-xs font-medium text-slate-600 mb-1">
                  Hourly Rate
                </label>
                <input
                  id="proj-rate"
                  type="number"
                  min="0"
                  step="any"
                  value={projectRate}
                  onChange={(e) =>
                    setProjectRate(
                      e.target.value === '' ? 0 : Math.max(0, parseFloat(e.target.value))
                    )
                  }
                  className={`${inputClass} font-mono tabular-nums`}
                />
              </div>

              <div>
                <label htmlFor="proj-currency" className="block text-xs font-medium text-slate-600 mb-1">
                  Currency
                </label>
                <select
                  id="proj-currency"
                  value={projectCurrency}
                  onChange={(e) => setProjectCurrency(e.target.value as CurrencyCode)}
                  className={`${inputClass} cursor-pointer`}
                >
                  {CURRENCY_OPTIONS.map((c) => (
                    <option key={c.code} value={c.code}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={creatingProject}
                className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{creatingProject ? 'Creating...' : 'Create Project'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Right: Projects Overview & Time Logs Ledger */}
        <div className="lg:col-span-7 space-y-6">
          {/* Projects Breakdown */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Projects & Unbilled Hours ({projects.length})
              </h2>
            </div>

            {projectSummaries.length === 0 ? (
              <div className="py-10 px-6 text-center text-sm text-slate-500">
                No projects yet. Add your first project on the left to start tracking hours.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {projectSummaries.map(
                  ({ project, totalHours, unbilledHours, unbilledValue, unbilledLogs }) => (
                    <div
                      key={project.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-slate-50/70"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-semibold text-sm text-slate-900 truncate">
                            {project.name}
                          </span>
                          <span className="text-xs text-slate-400" aria-hidden="true">
                            ·
                          </span>
                          <span
                            className={`text-xs font-medium ${
                              project.status === 'completed'
                                ? 'text-emerald-700'
                                : 'text-blue-700'
                            }`}
                          >
                            {project.status === 'completed' ? 'Completed' : 'Active'}
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          {project.clientName && (
                            <>
                              <span>{project.clientName}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span className="font-mono tabular-nums">
                            {formatCurrency(project.hourlyRate, project.currency)}/hr
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {totalHours.toFixed(1)}h total
                          </span>
                          {unbilledHours > 0 && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono tabular-nums text-amber-700 font-medium">
                                {unbilledHours.toFixed(1)}h unbilled (
                                {formatCurrency(unbilledValue, project.currency)})
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0">
                        {unbilledLogs.length > 0 && (
                          <button
                            type="button"
                            disabled={convertingProjectId === project.id}
                            onClick={() => void handleConvert(project, unbilledLogs)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                          >
                            <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {convertingProjectId === project.id
                                ? 'Creating...'
                                : 'Convert to Invoice'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            void onToggleProjectStatus(
                              project.id,
                              project.status === 'completed' ? 'active' : 'completed'
                            )
                          }
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-md transition-colors whitespace-nowrap cursor-pointer"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                          <span>
                            {project.status === 'completed' ? 'Reopen' : 'Mark Complete'}
                          </span>
                        </button>

                        <button
                          type="button"
                          onClick={() => void onDeleteProject(project.id)}
                          aria-label={`Delete project ${project.name}`}
                          className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  )
                )}
              </div>
            )}
          </section>

          {/* Work Logs History Table */}
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-sm font-semibold text-slate-900">
                Work Hour Logs
              </h2>

              <div
                role="tablist"
                aria-label="Filter time logs"
                className="inline-flex items-center p-0.5 bg-slate-100 border border-slate-200 rounded-lg"
              >
                {(
                  [
                    { id: 'week', label: 'This Week' },
                    { id: 'today', label: 'Today' },
                    { id: 'all', label: 'All' },
                  ] as { id: LogRangeFilter; label: string }[]
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={logFilter === tab.id}
                    onClick={() => setLogFilter(tab.id)}
                    className={`px-3 py-1 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      logFilter === tab.id
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {visibleLogs.length === 0 ? (
              <div className="py-10 px-6 text-center text-sm text-slate-500">
                No time logs recorded for this period.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Project & Notes</th>
                      <th className="py-2.5 px-4 text-right">Hours</th>
                      <th className="py-2.5 px-4 text-right">Billable</th>
                      <th className="py-2.5 px-4 text-right">Billing</th>
                      <th className="py-2.5 px-4 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-sm">
                    {visibleLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70">
                        <td className="py-2.5 px-4 font-mono text-xs text-slate-600 whitespace-nowrap tabular-nums">
                          {formatDateDisplay(log.date)}
                        </td>
                        <td className="py-2.5 px-4 min-w-[180px]">
                          <p className="font-medium text-slate-900 text-xs sm:text-sm">
                            {log.projectName}
                          </p>
                          {log.notes && (
                            <p className="text-xs text-slate-500 truncate max-w-xs">
                              {log.notes}
                            </p>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs text-slate-800 tabular-nums whitespace-nowrap">
                          {log.hours.toFixed(2)}h
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono text-xs font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(log.hours * log.hourlyRate, profile.defaultCurrency)}
                        </td>
                        <td className="py-2.5 px-4 text-right text-xs whitespace-nowrap">
                          {log.billedInvoiceId ? (
                            <span className="text-emerald-700 font-medium">Invoiced</span>
                          ) : (
                            <span className="text-amber-700 font-medium">Unbilled</span>
                          )}
                        </td>
                        <td className="py-2.5 px-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void onDeleteTimeLog(log.id)}
                            aria-label="Delete time log"
                            className="p-1.5 text-slate-400 hover:text-red-600 rounded transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
