import { Clock, FileText, MailCheck, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export function AuthGateView() {
  const { signInWithGoogle, authError } = useAuth();
  const [submitting, setSubmitting] = useState(false);

  const handleSignIn = async () => {
    setSubmitting(true);
    try {
      await signInWithGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900">
            Clearledger
          </span>
          <button
            type="button"
            disabled={submitting}
            onClick={handleSignIn}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-60 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
          >
            {submitting ? 'Signing in...' : 'Sign in'}
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 sm:px-6 py-12">
        <div className="max-w-5xl w-full grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 text-balance">
              Freelance invoicing, time tracking, and client billing in one isolated workspace
            </h1>
            <p className="text-base text-slate-600 leading-7 max-w-xl">
              Track daily and weekly project hours, convert billable time into branded print-ready PDF invoices, email clients directly, and monitor Draft, Pending, Paid, and Overdue revenue month by month.
            </p>

            <div className="pt-2 space-y-3">
              <button
                type="button"
                disabled={submitting}
                onClick={handleSignIn}
                className="inline-flex items-center gap-3 px-5 py-3 bg-white border border-slate-300 hover:bg-slate-50 active:bg-slate-100 rounded-lg shadow-xs text-sm font-semibold text-slate-800 transition-colors cursor-pointer disabled:opacity-60"
              >
                <svg className="w-5 h-5 shrink-0" viewBox="0 0 48 48" aria-hidden="true">
                  <path
                    fill="#EA4335"
                    d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                  />
                  <path
                    fill="#4285F4"
                    d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                  />
                  <path
                    fill="#34A853"
                    d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                  />
                </svg>
                <span>{submitting ? 'Connecting workspace...' : 'Sign in with Google'}</span>
              </button>

              {authError && (
                <p role="alert" className="text-xs text-red-700">
                  {authError}
                </p>
              )}
            </div>
          </div>

          <div className="lg:col-span-5 bg-white border border-slate-200/90 rounded-2xl shadow-xs divide-y divide-slate-100">
            <div className="p-5 flex items-start gap-3.5">
              <ShieldCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Isolated Freelancer Workspaces
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Each freelancer signs into their own private account with strict per-user access enforcement.
                </p>
              </div>
            </div>

            <div className="p-5 flex items-start gap-3.5">
              <Clock className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Daily & Weekly Time Billing
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Log hours per project, track weekly completions, and convert unbilled hours directly into invoices.
                </p>
              </div>
            </div>

            <div className="p-5 flex items-start gap-3.5">
              <FileText className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Branded Print-Ready PDFs
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Display your name, company, logo, and terms with live A4 preview and multi-page PDF export.
                </p>
              </div>
            </div>

            <div className="p-5 flex items-start gap-3.5">
              <MailCheck className="w-5 h-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="font-display text-sm font-semibold text-slate-900">
                  Direct Client Delivery
                </h2>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                  Send PDF invoices directly via email or open a pre-filled draft in Gmail in one click.
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
