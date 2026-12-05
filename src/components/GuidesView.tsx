import { Check, Download, FileText } from 'lucide-react';
import { useState } from 'react';
import {
  ENGINEERING_DOC_SECTIONS,
  FREELANCER_GUIDE_SECTIONS,
  downloadEngineeringDocPdf,
  downloadFreelancerGuidePdf,
} from '../utils/exportDocsPdf';

export function GuidesView() {
  const [downloadedDoc, setDownloadedDoc] = useState<'eng' | 'freelancer' | null>(null);

  const handleDownload = (kind: 'eng' | 'freelancer') => {
    if (kind === 'eng') {
      downloadEngineeringDocPdf();
    } else {
      downloadFreelancerGuidePdf();
    }
    setDownloadedDoc(kind);
    window.setTimeout(() => {
      setDownloadedDoc((prev) => (prev === kind ? null : prev));
    }, 2000);
  };

  return (
    <div className="animate-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
      <div>
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900">
          Documentation & Guides
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Download PDF documentation for engineering reviews or share the quick-start guide with freelancers.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-start">
        {/* Software Engineering Documentation */}
        <section
          aria-labelledby="eng-doc-heading"
          className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Technical Reference</span>
                <span aria-hidden="true">·</span>
                <span>React + TypeScript + Vite</span>
              </div>
              <h2
                id="eng-doc-heading"
                className="font-display text-lg font-bold text-slate-900"
              >
                Software Engineering Documentation
              </h2>
              <p className="text-sm text-slate-600">
                Full architecture, module map, calculation formulas, storage keys, and email integration options.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleDownload('eng')}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {downloadedDoc === 'eng' ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF Downloaded</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-5 text-sm text-slate-700">
            {ENGINEERING_DOC_SECTIONS.map((sec) => (
              <div key={sec.heading} className="space-y-2">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {sec.heading}
                </h3>
                {sec.paragraphs?.map((p, idx) => (
                  <p key={idx} className="text-xs leading-relaxed text-slate-600">
                    {p}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 list-disc pl-4">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
                {sec.codeBlock && (
                  <pre className="p-3 bg-slate-50 border border-slate-200 rounded-md font-mono text-xs text-slate-800 overflow-x-auto">
                    {sec.codeBlock.join('\n')}
                  </pre>
                )}
              </div>
            ))}
          </div>
        </section>

        {/* Freelancer User Guide */}
        <section
          aria-labelledby="freelancer-doc-heading"
          className="card-interactive bg-white border border-slate-200 rounded-xl shadow-xs p-6 space-y-6"
        >
          <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
                <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                <span>User Guide</span>
                <span aria-hidden="true">·</span>
                <span>Shareable with Freelancers</span>
              </div>
              <h2
                id="freelancer-doc-heading"
                className="font-display text-lg font-bold text-slate-900"
              >
                Freelancer Quick-Start Guide
              </h2>
              <p className="text-sm text-slate-600">
                Step-by-step instructions to create bills, export PDFs, email clients, and track payment statuses.
              </p>
            </div>

            <button
              type="button"
              onClick={() => handleDownload('freelancer')}
              className="btn-press inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {downloadedDoc === 'freelancer' ? (
                <>
                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>PDF Downloaded</span>
                </>
              ) : (
                <>
                  <Download className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Download PDF</span>
                </>
              )}
            </button>
          </div>

          <div className="space-y-5 text-sm text-slate-700">
            {FREELANCER_GUIDE_SECTIONS.map((sec) => (
              <div key={sec.heading} className="space-y-2">
                <h3 className="font-display text-sm font-semibold text-slate-900">
                  {sec.heading}
                </h3>
                {sec.paragraphs?.map((p, idx) => (
                  <p key={idx} className="text-xs leading-relaxed text-slate-600">
                    {p}
                  </p>
                ))}
                {sec.bullets && (
                  <ul className="space-y-1.5 text-xs leading-relaxed text-slate-600 list-disc pl-4">
                    {sec.bullets.map((b, idx) => (
                      <li key={idx}>{b}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
