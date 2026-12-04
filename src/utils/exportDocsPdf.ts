import { jsPDF } from 'jspdf';

interface DocSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  codeBlock?: string[];
}

function renderDocumentPdf(
  title: string,
  subtitle: string,
  metaLine: string,
  sections: DocSection[]
): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;
  let y = 56;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 56) {
      doc.addPage();
      y = 54;
    }
  };

  // Document Header
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.setTextColor(15, 23, 42);
  const titleLines = doc.splitTextToSize(title, contentWidth) as string[];
  doc.text(titleLines, marginX, y);
  y += titleLines.length * 22 + 4;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(71, 85, 105);
  const subLines = doc.splitTextToSize(subtitle, contentWidth) as string[];
  doc.text(subLines, marginX, y);
  y += subLines.length * 15 + 6;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(100, 116, 139);
  doc.text(metaLine, marginX, y);
  y += 14;

  doc.setDrawColor(203, 213, 225);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 22;

  for (const section of sections) {
    ensureSpace(48);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12.5);
    doc.setTextColor(15, 23, 42);
    doc.text(section.heading, marginX, y);
    y += 16;

    if (section.paragraphs) {
      for (const para of section.paragraphs) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(10);
        doc.setTextColor(51, 65, 85);
        const lines = doc.splitTextToSize(para, contentWidth) as string[];
        ensureSpace(lines.length * 14 + 8);
        doc.text(lines, marginX, y);
        y += lines.length * 14 + 8;
      }
    }

    if (section.bullets) {
      for (const bullet of section.bullets) {
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(9.75);
        doc.setTextColor(51, 65, 85);
        const bulletTextWidth = contentWidth - 16;
        const lines = doc.splitTextToSize(bullet, bulletTextWidth) as string[];
        ensureSpace(lines.length * 13.5 + 6);
        doc.text('•', marginX + 2, y);
        doc.text(lines, marginX + 14, y);
        y += lines.length * 13.5 + 5;
      }
      y += 4;
    }

    if (section.codeBlock && section.codeBlock.length > 0) {
      const boxHeight = section.codeBlock.length * 13 + 16;
      ensureSpace(boxHeight + 10);
      doc.setFillColor(248, 250, 252);
      doc.setDrawColor(226, 232, 240);
      doc.rect(marginX, y - 4, contentWidth, boxHeight, 'FD');

      doc.setFont('courier', 'normal');
      doc.setFontSize(8.75);
      doc.setTextColor(30, 41, 59);
      let codeY = y + 10;
      for (const codeLine of section.codeBlock) {
        doc.text(codeLine, marginX + 10, codeY);
        codeY += 13;
      }
      y += boxHeight + 10;
    }

    y += 8;
  }

  // Page numbers footer
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p++) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Clearledger Documentation · Page ${p} of ${totalPages}`,
      pageWidth / 2,
      pageHeight - 26,
      { align: 'center' }
    );
  }

  return doc;
}

export const ENGINEERING_DOC_SECTIONS: DocSection[] = [
  {
    heading: '1. Tech Stack Overview',
    paragraphs: [
      'Clearledger is a client-side Single Page Application (SPA) built with React 19, TypeScript, Vite 8, and Tailwind CSS v4. Although express is present in package.json for optional future backend expansion, the current architecture runs 100% in the browser with no external database or API server required (not a MEAN stack app).',
    ],
    bullets: [
      'UI Framework: React 19.0.1 + React DOM 19.0.1',
      'Language & Type Safety: TypeScript 7.0.2 (tsc --noEmit)',
      'Bundler & Dev Server: Vite 8.3.0 with @vitejs/plugin-react (port 3000)',
      'Styling & Print Layout: Tailwind CSS 4.3.3 (@tailwindcss/vite) + custom @media print CSS',
      'PDF Engine: jsPDF 4.2.1 for client-side multi-page vector PDF generation',
      'Icons & Fonts: lucide-react 0.546.0; Google Fonts (Plus Jakarta Sans, DM Sans, JetBrains Mono)',
      'Persistence: Browser localStorage (invoices and default sender profile)',
    ],
  },
  {
    heading: '2. Project Structure & Module Responsibilities',
    bullets: [
      'index.html & metadata.json: Application shell, SEO/OG tags, Google Fonts, and app manifest.',
      'src/index.css: Tailwind v4 configuration, font tokens, tabular-nums helper, and @media print rules.',
      'src/App.tsx: Root state container (invoices, senderProfile, activeView, activeInvoiceId) and localStorage sync.',
      'src/types/invoice.ts: TypeScript interfaces (Invoice, LineItem, PartyDetails, InvoiceTotals, CurrencyCode).',
      'src/data/defaultInvoices.ts: DEFAULT_SENDER_PROFILE, createSeedInvoices(), createBlankInvoice(), and ID/sequence helpers.',
      'src/utils/invoiceCalculations.ts: Subtotal, discount, tax, balance due formulas, currency/date formatting, and overdue check.',
      'src/utils/exportPdf.ts: Vector PDF builder (exportInvoiceToPdf) with automatic multi-page pagination.',
      'src/components/TopBar.tsx: Sticky 3-zone header (Clearledger brand, Editor/Invoices/Clients/Guides tabs, New Invoice CTA).',
      'src/components/InvoiceEditor.tsx: Left-column form for invoice metadata, sender profile, client details, line items, discount, tax, and notes.',
      'src/components/InvoicePreview.tsx: Right-column live A4 preview, status switcher, Print button, and Export PDF button.',
      'src/components/InvoiceTracker.tsx: Multi-currency summary strip, segmented status filters, search, sort, inline status updates, and CRUD actions.',
      'src/components/ClientsView.tsx: Client directory aggregated from invoices with one-click Bill Client shortcut.',
    ],
  },
  {
    heading: '3. Data Model & Financial Calculation Pipeline',
    paragraphs: [
      'All invoice totals are computed deterministically from the Invoice state by calculateInvoiceTotals(invoice) in src/utils/invoiceCalculations.ts:',
    ],
    bullets: [
      'subtotal = sum of max(0, item.quantity) * max(0, item.rate) across all line items.',
      'discountAmount = percent clamped to [0, 100] of subtotal, or fixed currency amount capped at subtotal.',
      'taxableAmount = max(0, subtotal - discountAmount).',
      'taxAmount = taxableAmount * (max(0, taxRate) / 100).',
      'total = taxableAmount + taxAmount; balanceDue = 0 when status === "paid", otherwise total.',
      'isInvoiceOverdue(invoice) returns true when status === "sent" and dueDate < current YYYY-MM-DD.',
    ],
  },
  {
    heading: '4. State Persistence, Multi-Currency & PDF Rendering',
    bullets: [
      'Storage Keys: clearledger.invoices.v1 (array of invoices, seeded with 4 sample records on first load) and clearledger.sender.v1 (reusable sender profile).',
      'Multi-Currency Aggregation: InvoiceTracker.tsx groups totals by CurrencyCode via summarizeByCurrency() rather than summing mixed currencies together.',
      'Vector PDF Export: exportInvoiceToPdf() draws an A4 portrait document with jsPDF, wraps long line-item descriptions, paginates automatically, and saves <invoiceNumber>.pdf.',
      'Browser Print Isolation: .no-print hides navigation and form controls under @media print so only .print-invoice-sheet prints.',
    ],
  },
  {
    heading: '5. Email Sending Architecture (Current & Extension Options)',
    paragraphs: [
      'Currently, Clearledger does not send emails automatically from inside the browser. Freelancers export the PDF and send it via their own email client, then mark the invoice as Sent.',
      'To add direct email delivery, engineers can choose one of two extension paths:',
    ],
    bullets: [
      'Client-Side Quick Draft (No Backend): Add a "Draft Email" button using a mailto: link in InvoicePreview.tsx pre-populated with invoice.to.email, subject, and total due.',
      'Full-Stack Automated Email (Express): Create server.ts with Express (already in package.json), expose POST /api/invoices/send, attach the generated PDF buffer via Nodemailer/Resend/Postmark, and transition status to "sent".',
    ],
  },
  {
    heading: '6. Local Setup & Verification Commands',
    codeBlock: [
      'npm install        # Install project dependencies',
      'npm run dev        # Start Vite dev server on http://localhost:3000',
      'npm run lint       # Run TypeScript type check (tsc --noEmit)',
      'npm run build      # Build production bundle into dist/',
    ],
  },
];

export const FREELANCER_GUIDE_SECTIONS: DocSection[] = [
  {
    heading: 'Welcome to Clearledger',
    paragraphs: [
      'Clearledger helps freelancers create professional client invoices, preview them in real time, download clean PDFs, and track payments across Draft, Sent, and Paid statuses—all saved automatically in your browser.',
    ],
  },
  {
    heading: 'Step 1: Set Up Your Business Profile',
    bullets: [
      'Open the Editor tab and click Edit in the "From (Your Business)" section.',
      'Enter your studio or personal name, email, phone, address, and optional Tax ID / EIN.',
      'Click "Save as default for future invoices" so your details automatically appear on every new bill.',
    ],
  },
  {
    heading: 'Step 2: Enter Client Details & Line Items',
    bullets: [
      'Click New Invoice in the top bar (or edit the current draft).',
      'Fill in your client details under "Bill To", or pick an existing client from "Fill from saved client...".',
      'Select your currency (USD, EUR, GBP, CAD, AUD), Issue Date, and Due Date.',
      'Add services or deliverables under Line Items with Quantity and Rate—totals update live on the right preview.',
    ],
  },
  {
    heading: 'Step 3: Apply Discounts, Tax & Payment Terms',
    bullets: [
      'Under Discounts & Tax, switch between percentage (%) or fixed amount discounts.',
      'Enter your Tax Label (e.g., Sales Tax, VAT, GST) and Rate (%).',
      'Add custom Notes to Client and Payment Instructions (bank/ACH/wire details) at the bottom.',
    ],
  },
  {
    heading: 'Step 4: Export PDF & Email to Your Client',
    paragraphs: [
      'Note: Clearledger does not automatically send emails directly from inside the app. Use this quick workflow to bill your client:',
    ],
    bullets: [
      'Click the blue Export PDF button above the live preview to download your invoice (e.g., INV-2026-004.pdf), or click Print to print a physical copy.',
      'Open your email app (Gmail, Outlook, etc.), attach the downloaded PDF, and send it to your client.',
      'Change the invoice Status toggle at the top of the preview from Draft to Sent.',
    ],
  },
  {
    heading: 'Step 5: Track Payments & Manage Clients',
    bullets: [
      'Open the Invoices tab to view Total Billed, Paid, Sent (Awaiting), and Draft totals at a glance.',
      'Filter by All, Draft, Sent, or Paid, search by client or invoice number, and spot Overdue bills.',
      'Update any invoice status directly from the table dropdown when a client pays.',
      'Open the Clients tab to review client billing history and click "Bill Client" to start a pre-filled invoice in one click.',
    ],
  },
];

export function buildEngineeringDocPdf(): jsPDF {
  return renderDocumentPdf(
    'Clearledger — Software Engineering Documentation',
    'Technical Architecture, Data Model, Calculation Pipeline & Code Review Reference',
    'Version 1.0 · React 19 + TypeScript + Vite 8 + Tailwind CSS v4 + jsPDF',
    ENGINEERING_DOC_SECTIONS
  );
}

export function buildFreelancerGuidePdf(): jsPDF {
  return renderDocumentPdf(
    'Clearledger — Freelancer Quick-Start Guide',
    'How to Create Client Invoices, Export PDFs, Send Bills & Track Payments',
    'User Guide · Draft, Sent & Paid Invoice Workflow',
    FREELANCER_GUIDE_SECTIONS
  );
}

export function downloadEngineeringDocPdf(): void {
  const doc = buildEngineeringDocPdf();
  doc.save('Clearledger_Engineering_Documentation.pdf');
}

export function downloadFreelancerGuidePdf(): void {
  const doc = buildFreelancerGuidePdf();
  doc.save('Clearledger_Freelancer_Guide.pdf');
}
