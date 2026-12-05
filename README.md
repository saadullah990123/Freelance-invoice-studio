<div align="center">

# 🧾 Clearledger

### Invoicing, time tracking & client billing — built for freelancers.

Create professional invoices, log billable hours, convert them into invoices in one click, email them to clients, and track your monthly earnings — all in a fast, secure, cloud-synced app.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-Netlify-00C7B7?style=for-the-badge&logo=netlify&logoColor=white)](https://freelance-invoice-studio.netlify.app/)
[![GitHub Repo](https://img.shields.io/badge/Source-GitHub-181717?style=for-the-badge&logo=github&logoColor=white)](https://github.com/saadullah990123/Freelance-invoice-studio)

![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=black)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Firebase](https://img.shields.io/badge/Firebase-Auth%20%2B%20Firestore-FFCA28?style=flat-square&logo=firebase&logoColor=black)
![jsPDF](https://img.shields.io/badge/jsPDF-4.x-E34F26?style=flat-square)
![Deployed on Netlify](https://img.shields.io/badge/Deployed-Netlify-00C7B7?style=flat-square&logo=netlify&logoColor=white)

[**🚀 Live Demo**](https://freelance-invoice-studio.netlify.app/) · [**📦 Repository**](https://github.com/saadullah990123/Freelance-invoice-studio) · [**🐞 Report a Bug**](https://github.com/saadullah990123/Freelance-invoice-studio/issues)

</div>

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Features](#-features)
- [Screenshots](#-screenshots)
- [Tech Stack](#-tech-stack)
- [Project Structure](#-project-structure)
- [Data Model & Calculation Pipeline](#-data-model--calculation-pipeline)
- [Authentication, Data & Security](#-authentication-data--security)
- [PDF Export & Print](#-pdf-export--print)
- [Email Delivery](#-email-delivery)
- [Getting Started](#-getting-started)
- [Available Scripts](#-available-scripts)
- [Documentation](#-documentation)
- [Roadmap](#-roadmap)
- [Author](#-author)

---

## 🔍 Overview

**Clearledger** gives freelancers one place to manage the full billing lifecycle: **log work → convert to an invoice → export a PDF or email it → track payment status → review monthly earnings.**

| Principle | What it means |
|---|---|
| **Accuracy** | Every total is computed deterministically from invoice state by a single, pure calculation module. |
| **Security** | Sign-in is required, and each user's data is protected by Firestore security rules. |
| **Professional output** | Invoices render in a live A4 preview and export as crisp, multi-page vector PDFs. |

---

## ✨ Features

### 🔐 Authentication
- Sign-in gate (`AuthGateView`) powered by Firebase Authentication
- Per-user workspace — "Signed in as …" footer and Sign out from Settings
- Error boundary for graceful failure handling

### 🧮 Invoice Editor
- Live **A4 invoice preview** that updates as you type
- Invoice number, issue / due dates, and **multi-currency** support
- Reusable **freelancer branding** block (name, company, email, logo)
- **Bill To** client form with *Fill from saved client* shortcut
- Up to **50 dynamic line items** (description, quantity/hours, rate, auto amount)
- **Discount** as percentage *or* fixed amount, plus a customizable **tax label & rate**
- Notes to client and payment instructions / terms
- One-click **Duplicate** invoice, with input validation

### 📊 Invoice Tracker & Monthly Earnings
- Summary cards: *Total Billed*, *Paid Revenue*, *Pending & Overdue*, *Cancelled*
- Status workflow: **Draft → Pending → Paid / Overdue / Cancelled**
- Segmented filters with live counts, **search** by invoice # or client, and sort options
- Inline status updates, plus per-row actions (edit, email, download PDF, delete)
- **Monthly Earnings & Billing Breakdown** table, grouped by month

### ⏱️ Time & Project Tracker
- Create projects with client, hourly rate, and currency
- Log daily work hours with a work summary (max 24h/day)
- Live dashboard: *Hours Today*, *Hours This Week*, *Completed This Week*, *Unbilled Hours Value*, *Monthly Earnings*
- **Convert to Invoice** — turns unbilled hours into invoice line items instantly
- Work-hour log with *This Week / Today / All* views and billing state (Unbilled / Billed)

### 👥 Clients, Settings & Guides
- Client directory aggregated from your invoices, with a one-click **Bill Client** shortcut
- Freelancer profile & branding: logo upload (PNG/JPG), display name, company, billing email, phone, tax ID / VAT / NTN, default currency, default hourly rate, business address
- Built-in **Documentation & Guides** view, exportable as PDF

### 📄 Export, Print & Email
- **Vector PDF export** with automatic pagination for long invoices
- Print-optimized stylesheet — only the invoice sheet prints
- **Send invoices by email** from inside the app

---

## 🖼️ Screenshots

<table>
  <tr>
    <td align="center" width="50%">
      <b>Invoice Editor</b><br/>
      <br>
      <img width="2048" height="3448" alt="freelance-invoice-studio netlify app_ (2)" src="https://github.com/user-attachments/assets/0c1f44d4-8dff-4950-88be-4fe8d4fdd547" />

    </td>
      <b>Invoices & Monthly Earnings</b><br/>
      <br>
<img width="2048" height="1624" alt="freelance-invoice-studio netlify app_ (3)" src="https://github.com/user-attachments/assets/9604350c-eabd-4225-9df8-26da1e33c45d" />

    </td>
  </tr>
  <tr>
    <td align="center" width="50%">
      <b>Time & Project Tracker</b><br/>
      <br>
<img width="2048" height="2082" alt="freelance-invoice-studio netlify app_ (4)" src="https://github.com/user-attachments/assets/2a7771cb-10b6-4849-b170-36804d23ef6d" />

    </td>
    <td align="center" width="50%">
      <b>Freelancer Profile & Branding</b><br/>
      <br>
<img width="2048" height="1650" alt="freelance-invoice-studio netlify app_ (5)" src="https://github.com/user-attachments/assets/8ff21fe3-5c5b-4c22-8706-5a726c1cdaa3" />

    </td>
  </tr>
</table>

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| **UI Framework** | React 19 + React DOM |
| **Language** | TypeScript (`tsc --noEmit` type checking) |
| **Bundler / Dev Server** | Vite 8 + `@vitejs/plugin-react` (port `3000`) |
| **Styling** | Tailwind CSS v4 (`@tailwindcss/vite`) + custom `@media print` CSS |
| **Auth & Database** | Firebase Authentication + Cloud Firestore (with security rules) |
| **Server** | Express (`server.ts`) with Firebase Admin SDK |
| **PDF Engine** | jsPDF — client-side multi-page vector PDFs |
| **Icons & Fonts** | lucide-react · Plus Jakarta Sans, DM Sans, JetBrains Mono |
| **Linting** | ESLint + TypeScript |
| **Hosting** | Netlify |

---

## 🗂️ Project Structure

```text
Freelancer Bill Invoice/
├── docs/
│   ├── Clearledger_Engineering_Documentation.pdf
│   └── Clearledger_Freelancer_Guide.pdf
├── src/
│   ├── components/
│   │   ├── AuthGateView.tsx          # Sign-in gate
│   │   ├── ClientsView.tsx           # Client directory aggregated from invoices
│   │   ├── ErrorBoundary.tsx         # Graceful runtime error handling
│   │   ├── GuidesView.tsx            # In-app documentation & guides
│   │   ├── InvoiceEditor.tsx         # Invoice form: metadata, sender, client, items, discount, tax, notes
│   │   ├── InvoicePreview.tsx        # Live A4 preview, status switcher, Print & Export PDF
│   │   ├── InvoiceTracker.tsx        # Summary strip, filters, search, sort, inline status, CRUD
│   │   ├── ProfileSettingsView.tsx   # Freelancer profile & branding
│   │   ├── SendEmailModal.tsx        # Email an invoice to a client
│   │   ├── TimeTrackerView.tsx       # Projects, work-hour logs, convert-to-invoice
│   │   └── TopBar.tsx                # Sticky header & navigation
│   ├── context/
│   │   └── AuthContext.tsx           # Auth state provider
│   ├── data/
│   │   └── defaultInvoices.ts        # Default sender profile, blank invoice factory, ID helpers
│   ├── lib/
│   │   ├── firebase.ts               # Firebase client setup
│   │   └── firebase-admin.ts         # Firebase Admin setup (server side)
│   ├── services/
│   │   └── firestoreService.ts       # Firestore read/write layer
│   ├── types/
│   │   └── invoice.ts                # Invoice, LineItem, PartyDetails, InvoiceTotals, CurrencyCode
│   ├── utils/
│   │   ├── exportDocsPdf.ts          # Guides → PDF
│   │   ├── exportPdf.ts              # Invoice vector PDF builder
│   │   ├── invoiceCalculations.ts    # Subtotal, discount, tax, balance due, formatting, overdue check
│   │   └── validation.ts             # Input validation helpers
│   ├── App.tsx                       # Root state & view routing
│   ├── index.css                     # Tailwind v4 config, font tokens, @media print rules
│   └── main.tsx                      # App entry point
├── firestore.rules                   # Firestore security rules
├── security_spec.md                  # Security specification
├── server.ts                         # Express server
├── netlify.toml                      # Netlify build configuration
├── vite.config.ts
├── tsconfig.json
├── eslint.config.js
├── index.html
├── metadata.json
└── package.json
```

---

## 🧠 Data Model & Calculation Pipeline

All invoice totals are derived from the `Invoice` state by one pure function — `calculateInvoiceTotals(invoice)` in `src/utils/invoiceCalculations.ts`. No totals are stored; they are always recomputed, so the UI, tracker, and PDF can never disagree.

```text
subtotal        = Σ ( max(0, quantity) × max(0, rate) )            // across all line items
discountAmount  = percent  → subtotal × clamp(value, 0, 100) / 100
                  fixed    → min(value, subtotal)                   // never exceeds subtotal
taxableAmount   = max(0, subtotal − discountAmount)
taxAmount       = taxableAmount × ( max(0, taxRate) / 100 )
total           = taxableAmount + taxAmount
balanceDue      = status === "paid" ? 0 : total
```

**Overdue logic:** `isInvoiceOverdue(invoice)` returns `true` when `status === "sent"` and `dueDate` is earlier than today's `YYYY-MM-DD`.

**Defensive design:** negative quantities, rates, and tax rates are clamped to zero; percent discounts are clamped to `[0, 100]`; fixed discounts are capped at the subtotal.

**Multi-currency aggregation:** the tracker groups totals by `CurrencyCode` via `summarizeByCurrency()` — mixed currencies are **never** added into one misleading number.

---

## 🔐 Authentication, Data & Security

- **Authentication:** `AuthContext` + `AuthGateView` gate the app behind Firebase Authentication.
- **Data layer:** all reads and writes go through `src/services/firestoreService.ts`, keeping Firestore access in one place.
- **Security rules:** `firestore.rules` defines access control; the reasoning and threat model are documented in [`security_spec.md`](security_spec.md).
- **Validation:** user input is checked by `src/utils/validation.ts` before it is saved.

---

## 📄 PDF Export & Print

- **`exportInvoiceToPdf()`** draws an **A4 portrait** document with jsPDF, wraps long line-item descriptions, paginates automatically, and saves as `<invoiceNumber>.pdf`.
- **Browser print isolation:** the `.no-print` class hides navigation and form controls under `@media print`, so only `.print-invoice-sheet` is printed.

---

## ✉️ Email Delivery

Invoices can be emailed straight from the app using the **Send Email** modal (`SendEmailModal.tsx`), available from the invoice tracker and the preview. The server-side logic lives in `server.ts`.

---

## 🚀 Getting Started

### Prerequisites
- **Node.js** 18+ and **npm**
- A **Firebase project** (Authentication + Firestore enabled)

### Installation

```bash
# 1. Clone the repository
git clone https://github.com/saadullah990123/Freelance-invoice-studio.git

# 2. Move into the project
cd Freelance-invoice-studio

# 3. Install dependencies
npm install

# 4. Add your Firebase configuration (see below)

# 5. Start the dev server
npm run dev
```

Open **http://localhost:3000** in your browser.

### Firebase setup

1. Create a project in the [Firebase Console](https://console.firebase.google.com/).
2. Enable **Authentication** and **Cloud Firestore**.
3. Add your web app configuration (`firebase-applet-config.json` / `src/lib/firebase.ts`).
4. Deploy the rules from `firestore.rules`.

> ⚠️ Never commit service-account keys or private credentials. Keep them in environment variables or ignored files.

---

## 📜 Available Scripts

| Command | Description |
|---|---|
| `npm install` | Install project dependencies |
| `npm run dev` | Start the dev server on `http://localhost:3000` |
| `npm run lint` | Run the TypeScript type check (`tsc --noEmit`) |
| `npm run build` | Build the production bundle into `dist/` |

---

## 📚 Documentation

| Document | Description |
|---|---|
| [`docs/Clearledger_Engineering_Documentation.pdf`](docs/Clearledger_Engineering_Documentation.pdf) | Technical architecture, data model, calculation pipeline & code review reference |
| [`docs/Clearledger_Freelancer_Guide.pdf`](docs/Clearledger_Freelancer_Guide.pdf) | End-user guide for freelancers |
| [`security_spec.md`](security_spec.md) | Security specification |

---

## 🗺️ Roadmap

- [ ] Recurring invoices
- [ ] Payment links / online payment integration
- [ ] CSV / Excel export of earnings reports
- [ ] Automatic payment reminders for overdue invoices

---

## 👤 Author

**Saad Ullah**

- GitHub: [@saadullah990123](https://github.com/saadullah990123)
- Live project: [freelance-invoice-studio.netlify.app](https://freelance-invoice-studio.netlify.app/)

---

<div align="center">

⭐ If you found this project useful, consider giving it a star!

**Developed with ❤️ by Saad Ullah**

</div>
