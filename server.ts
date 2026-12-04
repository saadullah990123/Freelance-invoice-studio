import 'dotenv/config';
import express, { NextFunction, Request, Response } from 'express';
import fs from 'fs';
import path from 'path';
import nodemailer from 'nodemailer';
import { createServer as createViteServer } from 'vite';
import { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from './src/lib/firebase-admin.ts';

interface AuthRequest extends Request {
  user?: DecodedIdToken;
}

interface InvoiceEmailLineItem {
  description: string;
  quantity: number;
  rate: number;
  amountFormatted: string;
}

interface SendInvoiceEmailBody {
  toEmail: string;
  clientName: string;
  senderName: string;
  companyName?: string;
  replyToEmail?: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  totalFormatted: string;
  subtotalFormatted: string;
  discountFormatted?: string;
  taxFormatted?: string;
  notes?: string;
  terms?: string;
  items: InvoiceEmailLineItem[];
  pdfBase64?: string;
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 160;
}

function isSmtpConfigured(): boolean {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

async function requireAuth(req: AuthRequest, res: Response, next: NextFunction) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in again.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Missing authentication token.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    if (!decoded.email_verified) {
      res.status(403).json({ error: 'Verified email required to send invoices.' });
      return;
    }
    req.user = decoded;
    next();
  } catch {
    res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

function buildSafeEmailHtml(payload: SendInvoiceEmailBody): string {
  const heading = payload.companyName?.trim()
    ? `${escapeHtml(payload.senderName)} (${escapeHtml(payload.companyName)})`
    : escapeHtml(payload.senderName);

  const itemRows = payload.items
    .slice(0, 50)
    .map(
      (item) => `
      <tr>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #0f172a;">${escapeHtml(item.description || 'Service')}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #475569; text-align: right;">${Number(item.quantity) || 0}</td>
        <td style="padding: 8px 10px; border-bottom: 1px solid #e2e8f0; font-size: 13px; color: #0f172a; text-align: right; font-weight: 600;">${escapeHtml(item.amountFormatted)}</td>
      </tr>`
    )
    .join('');

  return `
    <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 620px; margin: 0 auto; color: #0f172a; padding: 24px;">
      <div style="border-bottom: 1px solid #e2e8f0; padding-bottom: 16px; margin-bottom: 20px;">
        <p style="margin: 0; font-size: 13px; color: #64748b;">Invoice from</p>
        <h2 style="margin: 4px 0 0; font-size: 18px; color: #0f172a;">${heading}</h2>
      </div>
      <p style="font-size: 14px; line-height: 1.6; color: #334155;">
        Hello ${escapeHtml(payload.clientName || 'there')},<br/><br/>
        Please find attached invoice <strong>${escapeHtml(payload.invoiceNumber)}</strong> issued on ${escapeHtml(payload.issueDate)} and due on <strong>${escapeHtml(payload.dueDate)}</strong>.
      </p>
      <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
        <thead>
          <tr style="background: #f8fafc;">
            <th style="padding: 8px 10px; text-align: left; font-size: 12px; color: #64748b; border-bottom: 1px solid #cbd5e1;">Description</th>
            <th style="padding: 8px 10px; text-align: right; font-size: 12px; color: #64748b; border-bottom: 1px solid #cbd5e1;">Qty</th>
            <th style="padding: 8px 10px; text-align: right; font-size: 12px; color: #64748b; border-bottom: 1px solid #cbd5e1;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
      </table>
      <div style="text-align: right; margin-top: 12px;">
        <p style="margin: 4px 0; font-size: 13px; color: #475569;">Subtotal: ${escapeHtml(payload.subtotalFormatted)}</p>
        ${payload.discountFormatted ? `<p style="margin: 4px 0; font-size: 13px; color: #15803d;">Discount: -${escapeHtml(payload.discountFormatted)}</p>` : ''}
        ${payload.taxFormatted ? `<p style="margin: 4px 0; font-size: 13px; color: #475569;">Tax: ${escapeHtml(payload.taxFormatted)}</p>` : ''}
        <p style="margin: 8px 0 0; font-size: 16px; font-weight: 700; color: #0f172a;">Total Due: ${escapeHtml(payload.totalFormatted)}</p>
      </div>
      ${payload.notes ? `<p style="margin-top: 20px; font-size: 13px; color: #475569;"><strong>Notes:</strong> ${escapeHtml(payload.notes)}</p>` : ''}
      ${payload.terms ? `<p style="margin-top: 8px; font-size: 13px; color: #475569;"><strong>Payment Terms:</strong> ${escapeHtml(payload.terms)}</p>` : ''}
    </div>
  `;
}

function buildPlainTextEmail(payload: SendInvoiceEmailBody): string {
  const sender = payload.companyName?.trim()
    ? `${payload.senderName} (${payload.companyName})`
    : payload.senderName;
  const lines = [
    `Hello ${payload.clientName || 'there'},`,
    '',
    `Please find attached invoice ${payload.invoiceNumber} from ${sender}.`,
    `Issued: ${payload.issueDate}`,
    `Due: ${payload.dueDate}`,
    '',
    'Items:',
    ...payload.items.slice(0, 50).map(
      (i) => `- ${i.description || 'Service'} (Qty ${i.quantity}): ${i.amountFormatted}`
    ),
    '',
    `Total Due: ${payload.totalFormatted}`,
  ];
  if (payload.notes) lines.push('', `Notes: ${payload.notes}`);
  if (payload.terms) lines.push('', `Payment Terms: ${payload.terms}`);
  return lines.join('\n');
}

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '5mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.get('/api/email/status', (_req: Request, res: Response) => {
    res.json({ smtpConfigured: isSmtpConfigured() });
  });

  app.post('/api/invoices/send-email', requireAuth, async (req: AuthRequest, res: Response) => {
    const body = req.body as Partial<SendInvoiceEmailBody> | undefined;
    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request payload.' });
      return;
    }

    const toEmail = typeof body.toEmail === 'string' ? body.toEmail.trim() : '';
    const invoiceNumber = typeof body.invoiceNumber === 'string' ? body.invoiceNumber.trim() : '';
    const senderName = typeof body.senderName === 'string' ? body.senderName.trim() : '';
    const totalFormatted = typeof body.totalFormatted === 'string' ? body.totalFormatted.trim() : '';

    if (!isValidEmail(toEmail)) {
      res.status(400).json({ error: 'Please provide a valid client email address.' });
      return;
    }
    if (!invoiceNumber || invoiceNumber.length > 40) {
      res.status(400).json({ error: 'Invalid invoice number.' });
      return;
    }
    if (!senderName || senderName.length > 120) {
      res.status(400).json({ error: 'Sender name is required.' });
      return;
    }
    if (!Array.isArray(body.items) || body.items.length > 50) {
      res.status(400).json({ error: 'Invalid line items.' });
      return;
    }

    if (!isSmtpConfigured()) {
      res.status(503).json({
        code: 'SMTP_NOT_CONFIGURED',
        error:
          'Server SMTP email delivery is not configured yet. Configure SMTP_HOST, SMTP_USER, and SMTP_PASS in Secrets or use Open in Gmail.',
      });
      return;
    }

    const safePayload: SendInvoiceEmailBody = {
      toEmail,
      clientName: typeof body.clientName === 'string' ? body.clientName.slice(0, 120) : '',
      senderName: senderName.slice(0, 120),
      companyName: typeof body.companyName === 'string' ? body.companyName.slice(0, 120) : '',
      replyToEmail:
        typeof body.replyToEmail === 'string' && isValidEmail(body.replyToEmail.trim())
          ? body.replyToEmail.trim()
          : req.user?.email,
      invoiceNumber,
      issueDate: typeof body.issueDate === 'string' ? body.issueDate.slice(0, 20) : '',
      dueDate: typeof body.dueDate === 'string' ? body.dueDate.slice(0, 20) : '',
      totalFormatted: totalFormatted.slice(0, 40),
      subtotalFormatted:
        typeof body.subtotalFormatted === 'string' ? body.subtotalFormatted.slice(0, 40) : '',
      discountFormatted:
        typeof body.discountFormatted === 'string' ? body.discountFormatted.slice(0, 40) : '',
      taxFormatted: typeof body.taxFormatted === 'string' ? body.taxFormatted.slice(0, 40) : '',
      notes: typeof body.notes === 'string' ? body.notes.slice(0, 2000) : '',
      terms: typeof body.terms === 'string' ? body.terms.slice(0, 2000) : '',
      items: body.items.map((item) => ({
        description: typeof item.description === 'string' ? item.description.slice(0, 300) : '',
        quantity: Number(item.quantity) || 0,
        rate: Number(item.rate) || 0,
        amountFormatted:
          typeof item.amountFormatted === 'string' ? item.amountFormatted.slice(0, 40) : '',
      })),
    };

    try {
      const port = Number(process.env.SMTP_PORT || 587);
      const secure = process.env.SMTP_SECURE === 'true' || port === 465;

      const transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port,
        secure,
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASS,
        },
      });

      const safeFilename = invoiceNumber.replace(/[^a-zA-Z0-9_-]/g, '_') + '.pdf';
      const attachments: { filename: string; content: Buffer; contentType: string }[] = [];

      if (typeof body.pdfBase64 === 'string' && body.pdfBase64.length > 0) {
        const cleanedBase64 = body.pdfBase64.replace(/^data:application\/pdf;base64,/, '');
        if (/^[A-Za-z0-9+/=]+$/.test(cleanedBase64)) {
          attachments.push({
            filename: safeFilename,
            content: Buffer.from(cleanedBase64, 'base64'),
            contentType: 'application/pdf',
          });
        }
      }

      const senderHeaderName = safePayload.companyName
        ? `${safePayload.senderName} · ${safePayload.companyName}`
        : safePayload.senderName;
      const fromAddress = process.env.SMTP_FROM?.trim() || process.env.SMTP_USER?.trim();

      const info = await transporter.sendMail({
        from: `"${senderHeaderName.replace(/"/g, '')}" <${fromAddress}>`,
        to: safePayload.toEmail,
        replyTo: safePayload.replyToEmail,
        subject: `Invoice ${safePayload.invoiceNumber} from ${senderHeaderName} (${safePayload.totalFormatted})`,
        text: buildPlainTextEmail(safePayload),
        html: buildSafeEmailHtml(safePayload),
        attachments,
      });

      res.json({ ok: true, messageId: info.messageId });
    } catch (error) {
      console.error('Failed to send invoice email:', error);
      res.status(502).json({
        error: 'Unable to send email through SMTP server. Please check SMTP credentials or use Open in Gmail.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(import.meta.dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Clearledger server listening on port ${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup failed:', err);
  process.exit(1);
});
