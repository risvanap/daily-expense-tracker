import { ALL_CATEGORY_MAP, PAYMENT_MODE_MAP } from './constants';

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Exports an array of transactions to an RFC-4180 CSV file with UTF-8 BOM
 * so currency & Unicode characters open cleanly in Microsoft Excel and Google Sheets.
 */
export function exportTransactionsToCsv(transactions, currencyCode = 'INR', filenamePrefix = 'expenses') {
  const headers = ['Date', 'Type', 'Category', 'Payment Mode', 'Amount', 'Currency', 'Note', 'ID'];
  const rows = transactions.map((tx) => {
    const isIncome = tx.type === 'income';
    const catLabel = ALL_CATEGORY_MAP[tx.category]?.label || tx.category;
    const modeLabel = PAYMENT_MODE_MAP[tx.paymentMode]?.label || tx.paymentMode;
    return [
      escapeCsvCell(tx.date),
      escapeCsvCell(isIncome ? 'Income' : 'Expense'),
      escapeCsvCell(catLabel),
      escapeCsvCell(modeLabel),
      escapeCsvCell(Number(tx.amount).toFixed(2)),
      escapeCsvCell(currencyCode),
      escapeCsvCell(tx.note || ''),
      escapeCsvCell(tx.id),
    ].join(',');
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...rows].join('\r\n');
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);

  const link = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  link.href = url;
  link.download = `${filenamePrefix}-${stamp}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
