import { Plus } from 'lucide-react';

export type AppView = 'editor' | 'tracker' | 'time' | 'clients' | 'settings' | 'guides';

interface TopBarProps {
  activeView: AppView;
  onSelectView: (view: AppView) => void;
  onCreateNewInvoice: () => void;
  invoiceCount: number;
  freelancerName?: string;
}

export function TopBar({
  activeView,
  onSelectView,
  onCreateNewInvoice,
  invoiceCount,
}: TopBarProps) {
  const navItems: { id: AppView; label: string }[] = [
    { id: 'editor', label: 'Editor' },
    { id: 'tracker', label: `Invoices (${invoiceCount})` },
    { id: 'time', label: 'Time' },
    { id: 'clients', label: 'Clients' },
    { id: 'settings', label: 'Settings' },
  ];

  return (
    <header className="no-print sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectView('editor')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 rounded cursor-pointer"
        >
          Clearledger
        </button>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-4 sm:gap-6 overflow-x-auto">
          {navItems.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectView(item.id)}
              className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-blue-600 cursor-pointer ${
                activeView === item.id
                  ? 'text-slate-900 after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:bg-slate-900'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Single primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onCreateNewInvoice}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 active:bg-slate-950 rounded-lg transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span className="hidden sm:inline">New Invoice</span>
            <span className="sm:hidden">New</span>
          </button>
        </div>
      </div>
    </header>
  );
}
