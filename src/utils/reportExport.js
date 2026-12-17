import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from 'docx';
import { CURRENCIES } from './constants';
import { formatCurrency } from './formatters';

/**
 * Formats numbers in PDF-safe ASCII (avoids missing ₹/€ glyphs in built-in PDF Helvetica).
 */
function formatPdfMoney(amount, currencyCode = 'INR') {
  const cfg = CURRENCIES[currencyCode] || CURRENCIES.INR;
  const num = Number.isFinite(Number(amount)) ? Number(amount) : 0;
  const formattedNumber = new Intl.NumberFormat(cfg.locale, {
    minimumFractionDigits: cfg.decimals,
    maximumFractionDigits: cfg.decimals,
  }).format(num);
  return `${cfg.code} ${formattedNumber}`;
}

function triggerBlobDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Generates and downloads a formatted A4 PDF report (Weekly, Monthly, or Yearly).
 */
export function exportReportToPdf(report, currencyCode = 'INR') {
  const doc = new jsPDF({ orientation: 'portrait', unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const margin = 40;

  // Header Banner
  doc.setFillColor(11, 14, 20); // #0B0E14
  doc.rect(0, 0, pageWidth, 86, 'F');

  doc.setTextColor(16, 185, 129); // Emerald
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10);
  doc.text('LEDGR FINANCIAL STATEMENT', margin, 28);

  doc.setTextColor(248, 250, 252);
  doc.setFontSize(18);
  doc.text(`${report.periodType.toUpperCase()} REPORT: ${report.periodLabel}`, margin, 50);

  doc.setTextColor(148, 163, 184);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(
    `Range: ${report.startDate} to ${report.endDate}   |   Generated: ${new Date().toLocaleDateString('en-IN')}`,
    margin,
    68
  );

  // Executive KPI Cards
  const cardGap = 10;
  const cardWidth = (pageWidth - margin * 2 - cardGap * 3) / 4;
  const cardY = 104;
  const cardHeight = 54;

  const kpiBoxes = [
    {
      label: 'Total Income',
      value: `+${formatPdfMoney(report.totalIncome, currencyCode)}`,
      color: [16, 185, 129],
    },
    {
      label: 'Total Expense',
      value: `-${formatPdfMoney(report.totalExpense, currencyCode)}`,
      color: [244, 63, 94],
    },
    {
      label: 'Net Balance',
      value: `${report.netBalance >= 0 ? '+' : '-'}${formatPdfMoney(
        Math.abs(report.netBalance),
        currencyCode
      )}`,
      color: report.netBalance >= 0 ? [16, 185, 129] : [244, 63, 94],
    },
    {
      label: 'Savings Rate',
      value: `${report.savingsRate}% (${report.transactions.length} txns)`,
      color: [99, 102, 241],
    },
  ];

  kpiBoxes.forEach((box, idx) => {
    const x = margin + idx * (cardWidth + cardGap);
    doc.setFillColor(248, 250, 252);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(x, cardY, cardWidth, cardHeight, 6, 6, 'FD');

    doc.setTextColor(100, 116, 139);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.text(box.label, x + 10, cardY + 18);

    doc.setTextColor(...box.color);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10.5);
    doc.text(box.value, x + 10, cardY + 38, { maxWidth: cardWidth - 18 });
  });

  let nextY = cardY + cardHeight + 22;

  // Category Breakdown Table
  if (report.categorySummary.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Expense Breakdown by Category', margin, nextY);

    autoTable(doc, {
      startY: nextY + 8,
      margin: { left: margin, right: margin },
      head: [['Category', 'Entries', 'Share', 'Amount']],
      body: report.categorySummary.map((cat) => [
        cat.label,
        String(cat.count),
        `${cat.percentage.toFixed(1)}%`,
        formatPdfMoney(cat.amount, currencyCode),
      ]),
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [19, 24, 34], textColor: [248, 250, 252] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
      },
    });

    nextY = doc.lastAutoTable.finalY + 20;
  }

  // Payment Mode Breakdown Table
  const activeModes = report.paymentModeSummary.filter((m) => m.amount > 0);
  if (activeModes.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Payment Mode Split', margin, nextY);

    autoTable(doc, {
      startY: nextY + 8,
      margin: { left: margin, right: margin },
      head: [['Mode', 'Entries', 'Share', 'Amount']],
      body: activeModes.map((m) => [
        m.label,
        String(m.count),
        `${m.percentage.toFixed(1)}%`,
        formatPdfMoney(m.amount, currencyCode),
      ]),
      styles: { fontSize: 9, cellPadding: 6 },
      headStyles: { fillColor: [30, 41, 59], textColor: [248, 250, 252] },
      columnStyles: {
        1: { halign: 'right' },
        2: { halign: 'right' },
        3: { halign: 'right', fontStyle: 'bold' },
      },
    });

    nextY = doc.lastAutoTable.finalY + 20;
  }

  // Pending Receivables Snapshot
  if (report.pendingReceivables.length > 0) {
    doc.setTextColor(15, 23, 42);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text(
      `Pending Dues to Receive (${formatPdfMoney(report.pendingDuesTotal, currencyCode)})`,
      margin,
      nextY
    );

    autoTable(doc, {
      startY: nextY + 8,
      margin: { left: margin, right: margin },
      head: [['Person', 'Phone', 'Note', 'Due Date', 'Amount']],
      body: report.pendingReceivables.map((r) => [
        r.personName,
        r.phone || '-',
        r.note || '-',
        r.dueDate || '-',
        formatPdfMoney(r.amount, currencyCode),
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [79, 70, 229], textColor: [255, 255, 255] },
      columnStyles: { 4: { halign: 'right', fontStyle: 'bold' } },
    });

    nextY = doc.lastAutoTable.finalY + 20;
  }

  // Itemized Ledger Table
  doc.setTextColor(15, 23, 42);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('Itemized Transactions', margin, nextY);

  if (report.transactions.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(100, 116, 139);
    doc.text('No transactions recorded during this period.', margin, nextY + 18);
  } else {
    autoTable(doc, {
      startY: nextY + 8,
      margin: { left: margin, right: margin },
      head: [['Date', 'Type', 'Category', 'Mode', 'Note', 'Amount']],
      body: report.transactions.map((tx) => [
        tx.date,
        tx.typeLabel,
        tx.categoryLabel,
        tx.modeLabel,
        tx.note || '-',
        `${tx.type === 'income' ? '+' : '-'}${formatPdfMoney(tx.amount, currencyCode)}`,
      ]),
      styles: { fontSize: 8.5, cellPadding: 5 },
      headStyles: { fillColor: [11, 14, 20], textColor: [248, 250, 252] },
      columnStyles: {
        5: { halign: 'right', fontStyle: 'bold' },
      },
      didParseCell(data) {
        if (data.section === 'body' && data.column.index === 5) {
          const text = String(data.cell.raw || '');
          data.cell.styles.textColor = text.startsWith('+') ? [5, 150, 105] : [15, 23, 42];
        }
      },
    });
  }

  // Page numbers
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(148, 163, 184);
    doc.text(
      `Ledgr Expense & Cashflow OS · Page ${p} of ${totalPages}`,
      pageWidth / 2,
      doc.internal.pageSize.getHeight() - 20,
      { align: 'center' }
    );
  }

  doc.save(`${report.filenameSlug}.pdf`);
}

function makeCell(text, { bold = false, align = AlignmentType.LEFT, fill, color = '0F172A' } = {}) {
  return new TableCell({
    shading: fill ? { type: ShadingType.SOLID, color: fill, fill } : undefined,
    margins: { top: 90, bottom: 90, left: 120, right: 120 },
    children: [
      new Paragraph({
        alignment: align,
        children: [
          new TextRun({
            text: String(text ?? ''),
            bold,
            color,
            size: 19,
            font: 'Calibri',
          }),
        ],
      }),
    ],
  });
}

function buildStyledTable(headers, rows, rightAlignCols = []) {
  const borderStyle = { style: BorderStyle.SINGLE, size: 1, color: 'CBD5E1' };
  const borders = {
    top: borderStyle,
    bottom: borderStyle,
    left: borderStyle,
    right: borderStyle,
    insideHorizontal: borderStyle,
    insideVertical: borderStyle,
  };

  const headerRow = new TableRow({
    tableHeader: true,
    children: headers.map((h, idx) =>
      makeCell(h, {
        bold: true,
        fill: '131822',
        color: 'F8FAFC',
        align: rightAlignCols.includes(idx) ? AlignmentType.RIGHT : AlignmentType.LEFT,
      })
    ),
  });

  const dataRows = rows.map(
    (row, rIdx) =>
      new TableRow({
        children: row.map((cell, cIdx) =>
          makeCell(cell, {
            fill: rIdx % 2 === 1 ? 'F8FAFC' : undefined,
            bold: rightAlignCols.includes(cIdx) && cIdx === row.length - 1,
            align: rightAlignCols.includes(cIdx) ? AlignmentType.RIGHT : AlignmentType.LEFT,
          })
        ),
      })
  );

  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    borders,
    rows: [headerRow, ...dataRows],
  });
}

/**
 * Generates and downloads a formatted Microsoft Word (.docx) report (Weekly, Monthly, or Yearly).
 */
export async function exportReportToWord(report, currencyCode = 'INR') {
  const children = [
    new Paragraph({
      children: [
        new TextRun({
          text: 'LEDGR FINANCIAL STATEMENT',
          bold: true,
          color: '059669',
          size: 18,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 80, after: 80 },
      children: [
        new TextRun({
          text: `${report.periodType.charAt(0).toUpperCase() + report.periodType.slice(1)} Report — ${report.periodLabel}`,
          bold: true,
          color: '0F172A',
          size: 32,
          font: 'Calibri',
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 240 },
      children: [
        new TextRun({
          text: `Period: ${report.startDate} to ${report.endDate}  |  Generated: ${new Date().toLocaleDateString('en-IN')}`,
          color: '475569',
          size: 20,
          font: 'Calibri',
        }),
      ],
    }),

    // Executive Summary Table
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 120, after: 100 },
      children: [
        new TextRun({
          text: 'Executive Cashflow Summary',
          bold: true,
          size: 24,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    }),
    buildStyledTable(
      ['Total Income', 'Total Expense', 'Net Balance', 'Savings Rate'],
      [
        [
          `+${formatCurrency(report.totalIncome, currencyCode)}`,
          `-${formatCurrency(report.totalExpense, currencyCode)}`,
          `${report.netBalance >= 0 ? '+' : '-'}${formatCurrency(
            Math.abs(report.netBalance),
            currencyCode
          )}`,
          `${report.savingsRate}% (${report.transactions.length} entries)`,
        ],
      ]
    ),
  ];

  // Expense Category Breakdown
  if (report.categorySummary.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 260, after: 100 },
        children: [
          new TextRun({
            text: 'Expense Breakdown by Category',
            bold: true,
            size: 24,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      }),
      buildStyledTable(
        ['Category', 'Entries', 'Share', 'Amount'],
        report.categorySummary.map((cat) => [
          cat.label,
          String(cat.count),
          `${cat.percentage.toFixed(1)}%`,
          formatCurrency(cat.amount, currencyCode),
        ]),
        [1, 2, 3]
      )
    );
  }

  // Payment Mode Breakdown
  const activeModes = report.paymentModeSummary.filter((m) => m.amount > 0);
  if (activeModes.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 260, after: 100 },
        children: [
          new TextRun({
            text: 'Payment Mode Split',
            bold: true,
            size: 24,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      }),
      buildStyledTable(
        ['Payment Mode', 'Entries', 'Share', 'Amount'],
        activeModes.map((m) => [
          m.label,
          String(m.count),
          `${m.percentage.toFixed(1)}%`,
          formatCurrency(m.amount, currencyCode),
        ]),
        [1, 2, 3]
      )
    );
  }

  // Pending Dues
  if (report.pendingReceivables.length > 0) {
    children.push(
      new Paragraph({
        heading: HeadingLevel.HEADING_2,
        spacing: { before: 260, after: 100 },
        children: [
          new TextRun({
            text: `Pending Receivables (${formatCurrency(report.pendingDuesTotal, currencyCode)})`,
            bold: true,
            size: 24,
            color: '0F172A',
            font: 'Calibri',
          }),
        ],
      }),
      buildStyledTable(
        ['Person', 'Phone', 'Note', 'Due Date', 'Amount'],
        report.pendingReceivables.map((r) => [
          r.personName,
          r.phone || '-',
          r.note || '-',
          r.dueDate || '-',
          formatCurrency(r.amount, currencyCode),
        ]),
        [4]
      )
    );
  }

  // Itemized Ledger
  children.push(
    new Paragraph({
      heading: HeadingLevel.HEADING_2,
      spacing: { before: 260, after: 100 },
      children: [
        new TextRun({
          text: 'Itemized Transactions',
          bold: true,
          size: 24,
          color: '0F172A',
          font: 'Calibri',
        }),
      ],
    })
  );

  if (report.transactions.length === 0) {
    children.push(
      new Paragraph({
        children: [
          new TextRun({
            text: 'No transactions recorded during this period.',
            color: '64748B',
            size: 20,
            font: 'Calibri',
          }),
        ],
      })
    );
  } else {
    children.push(
      buildStyledTable(
        ['Date', 'Type', 'Category', 'Mode', 'Note', 'Amount'],
        report.transactions.map((tx) => [
          tx.date,
          tx.typeLabel,
          tx.categoryLabel,
          tx.modeLabel,
          tx.note || '-',
          `${tx.type === 'income' ? '+' : '-'}${formatCurrency(tx.amount, currencyCode)}`,
        ]),
        [5]
      )
    );
  }

  const doc = new Document({
    sections: [
      {
        properties: {},
        children,
      },
    ],
  });

  const blob = await Packer.toBlob(doc);
  triggerBlobDownload(blob, `${report.filenameSlug}.docx`);
}
