import { jsPDF } from 'jspdf';
import { Invoice } from '../types/invoice';
import {
  calculateInvoiceTotals,
  formatCurrency,
  formatDateDisplay,
  getEffectiveInvoiceStatus,
} from './invoiceCalculations';

function buildInvoicePdfDocument(invoice: Invoice): jsPDF {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'pt',
    format: 'a4',
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const marginX = 48;
  const contentWidth = pageWidth - marginX * 2;
  const totals = calculateInvoiceTotals(invoice);
  const effectiveStatus = getEffectiveInvoiceStatus(invoice);

  let y = 52;

  const checkPageBreak = (neededHeight: number) => {
    if (y + neededHeight > pageHeight - 54) {
      doc.addPage();
      y = 52;
    }
  };

  let leftY = y;

  // Optional freelancer logo (PNG/JPEG supported cleanly by jsPDF)
  if (
    invoice.from.logoDataUrl &&
    /^data:image\/(png|jpeg|jpg);base64,/.test(invoice.from.logoDataUrl)
  ) {
    try {
      const format = invoice.from.logoDataUrl.includes('image/png') ? 'PNG' : 'JPEG';
      doc.addImage(invoice.from.logoDataUrl, format, marginX, leftY - 8, 42, 42);
      leftY += 44;
    } catch {
      // Skip unreadable logo cleanly
    }
  }

  // Header left: Freelancer Display Name + Company/Agency Name + Contact
  const freelancerName = invoice.from.name || 'Freelancer';
  const companyName =
    invoice.from.company ||
    (invoice.from.contactName && invoice.from.contactName !== freelancerName
      ? invoice.from.contactName
      : '');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(15);
  doc.setTextColor(15, 23, 42);
  doc.text(freelancerName, marginX, leftY);
  leftY += 16;

  if (companyName) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.setTextColor(51, 65, 85);
    doc.text(companyName, marginX, leftY);
    leftY += 14;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);

  const senderLines: string[] = [];
  if (invoice.from.address) {
    senderLines.push(...invoice.from.address.split('\n').filter(Boolean));
  }
  if (invoice.from.email) senderLines.push(invoice.from.email);
  if (invoice.from.phone) senderLines.push(invoice.from.phone);
  if (invoice.from.taxId) senderLines.push(`Tax ID: ${invoice.from.taxId}`);

  for (const line of senderLines) {
    doc.text(line, marginX, leftY);
    leftY += 13;
  }

  // Header right: INVOICE title and metadata
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.setTextColor(15, 23, 42);
  doc.text('INVOICE', pageWidth - marginX, y, { align: 'right' });

  let rightY = y + 20;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.invoiceNumber || 'DRAFT', pageWidth - marginX, rightY, {
    align: 'right',
  });
  rightY += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  doc.text(`Issued: ${formatDateDisplay(invoice.issueDate)}`, pageWidth - marginX, rightY, {
    align: 'right',
  });
  rightY += 13;
  doc.text(`Due: ${formatDateDisplay(invoice.dueDate)}`, pageWidth - marginX, rightY, {
    align: 'right',
  });
  rightY += 14;

  const statusText = effectiveStatus.toUpperCase();
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  if (effectiveStatus === 'paid') {
    doc.setTextColor(22, 163, 74);
  } else if (effectiveStatus === 'overdue') {
    doc.setTextColor(220, 38, 38);
  } else if (effectiveStatus === 'pending') {
    doc.setTextColor(37, 99, 235);
  } else if (effectiveStatus === 'cancelled') {
    doc.setTextColor(148, 163, 184);
  } else {
    doc.setTextColor(100, 116, 139);
  }
  doc.text(`Status: ${statusText}`, pageWidth - marginX, rightY, { align: 'right' });

  y = Math.max(leftY, rightY) + 20;

  doc.setDrawColor(226, 232, 240);
  doc.setLineWidth(1);
  doc.line(marginX, y, pageWidth - marginX, y);
  y += 22;

  // Bill To section
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(100, 116, 139);
  doc.text('BILL TO', marginX, y);
  y += 15;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(15, 23, 42);
  doc.text(invoice.to.name || 'Client Name', marginX, y);
  y += 14;

  if (invoice.to.company) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(51, 65, 85);
    doc.text(invoice.to.company, marginX, y);
    y += 13;
  }

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(71, 85, 105);
  const clientLines: string[] = [];
  if (invoice.to.contactName) clientLines.push(`Attn: ${invoice.to.contactName}`);
  if (invoice.to.address) {
    clientLines.push(...invoice.to.address.split('\n').filter(Boolean));
  }
  if (invoice.to.email) clientLines.push(invoice.to.email);
  if (invoice.to.phone) clientLines.push(invoice.to.phone);
  if (invoice.to.taxId) clientLines.push(`Tax ID: ${invoice.to.taxId}`);

  for (const line of clientLines) {
    doc.text(line, marginX, y);
    y += 13;
  }

  y += 18;

  // Table header
  const colDescX = marginX;
  const colQtyX = pageWidth - marginX - 185;
  const colRateX = pageWidth - marginX - 95;
  const colAmtX = pageWidth - marginX;
  const descMaxWidth = colQtyX - colDescX - 24;

  const drawTableHeader = () => {
    doc.setFillColor(248, 250, 252);
    doc.rect(marginX, y - 12, contentWidth, 24, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y - 12, pageWidth - marginX, y - 12);
    doc.line(marginX, y + 12, pageWidth - marginX, y + 12);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(71, 85, 105);
    doc.text('DESCRIPTION', colDescX + 8, y + 3);
    doc.text('QTY', colQtyX, y + 3, { align: 'right' });
    doc.text('RATE', colRateX, y + 3, { align: 'right' });
    doc.text('AMOUNT', colAmtX - 8, y + 3, { align: 'right' });
    y += 26;
  };

  drawTableHeader();

  for (const item of invoice.items) {
    const desc = item.description || 'Untitled item';
    const wrappedDesc = doc.splitTextToSize(desc, descMaxWidth) as string[];
    const rowHeight = Math.max(24, wrappedDesc.length * 13 + 12);

    if (y + rowHeight > pageHeight - 100) {
      doc.addPage();
      y = 52;
      drawTableHeader();
    }

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(15, 23, 42);
    doc.text(wrappedDesc, colDescX + 8, y);

    const qty = Math.max(0, Number(item.quantity) || 0);
    const rate = Math.max(0, Number(item.rate) || 0);
    const lineAmount = qty * rate;

    doc.text(String(qty), colQtyX, y, { align: 'right' });
    doc.text(formatCurrency(rate, invoice.currency), colRateX, y, { align: 'right' });
    doc.setFont('helvetica', 'bold');
    doc.text(formatCurrency(lineAmount, invoice.currency), colAmtX - 8, y, {
      align: 'right',
    });

    y += rowHeight - 8;
    doc.setDrawColor(241, 245, 249);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 14;
  }

  y += 10;
  checkPageBreak(130);

  const labelX = pageWidth - marginX - 180;
  const valueX = pageWidth - marginX - 8;

  const drawSummaryRow = (label: string, value: string, bold = false, muted = false) => {
    doc.setFont('helvetica', bold ? 'bold' : 'normal');
    doc.setFontSize(bold ? 11 : 9.5);
    doc.setTextColor(muted ? 100 : 15, muted ? 116 : 23, muted ? 139 : 42);
    doc.text(label, labelX, y);
    doc.text(value, valueX, y, { align: 'right' });
    y += bold ? 20 : 16;
  };

  drawSummaryRow('Subtotal', formatCurrency(totals.subtotal, invoice.currency), false, true);

  if (totals.discountAmount > 0) {
    const discountLabel =
      invoice.discountType === 'percent'
        ? `Discount (${invoice.discountValue}%)`
        : 'Discount';
    drawSummaryRow(
      discountLabel,
      `-${formatCurrency(totals.discountAmount, invoice.currency)}`,
      false,
      true
    );
  }

  if (invoice.taxRate > 0 || totals.taxAmount > 0) {
    const taxTitle = `${invoice.taxLabel || 'Tax'} (${invoice.taxRate}%)`;
    drawSummaryRow(taxTitle, formatCurrency(totals.taxAmount, invoice.currency), false, true);
  }

  doc.setDrawColor(203, 213, 225);
  doc.line(labelX, y - 6, pageWidth - marginX, y - 6);
  y += 8;

  drawSummaryRow('Total', formatCurrency(totals.total, invoice.currency), true, false);

  if (effectiveStatus === 'paid' || effectiveStatus === 'cancelled') {
    drawSummaryRow('Balance Due', formatCurrency(0, invoice.currency), false, true);
  }

  if (invoice.notes.trim() || invoice.terms.trim()) {
    y += 22;
    checkPageBreak(90);
    doc.setDrawColor(226, 232, 240);
    doc.line(marginX, y, pageWidth - marginX, y);
    y += 20;

    if (invoice.notes.trim()) {
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('NOTES', marginX, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const noteLines = doc.splitTextToSize(invoice.notes.trim(), contentWidth) as string[];
      doc.text(noteLines, marginX, y);
      y += noteLines.length * 13 + 14;
    }

    if (invoice.terms.trim()) {
      checkPageBreak(50);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(8.5);
      doc.setTextColor(100, 116, 139);
      doc.text('PAYMENT TERMS', marginX, y);
      y += 13;
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(9.5);
      doc.setTextColor(51, 65, 85);
      const termLines = doc.splitTextToSize(invoice.terms.trim(), contentWidth) as string[];
      doc.text(termLines, marginX, y);
    }
  }

  return doc;
}

export function exportInvoiceToPdf(invoice: Invoice): void {
  const doc = buildInvoicePdfDocument(invoice);
  const safeFileName = (invoice.invoiceNumber || 'invoice')
    .replace(/[^a-zA-Z0-9_-]/g, '_')
    .replace(/_+/g, '_');
  doc.save(`${safeFileName}.pdf`);
}

export function getInvoicePdfBase64(invoice: Invoice): string {
  const doc = buildInvoicePdfDocument(invoice);
  const dataUri = doc.output('datauristring');
  const commaIdx = dataUri.indexOf(',');
  return commaIdx >= 0 ? dataUri.slice(commaIdx + 1) : '';
}
