import * as pdfjs from './vendor/pdfjs/pdf.min.mjs';

pdfjs.GlobalWorkerOptions.workerSrc = new URL('./vendor/pdfjs/pdf.worker.min.mjs', import.meta.url).href;

function parseStatementDate(value) {
  const match = String(value || '').trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})$/);
  if (!match) return '';
  const day = Number(match[1]); const month = Number(match[2]);
  let year = Number(match[3]);
  if (year < 100) year += year >= 70 ? 1900 : 2000;
  const parsed = new Date(year, month - 1, day);
  if (parsed.getFullYear() !== year || parsed.getMonth() !== month - 1 || parsed.getDate() !== day) return '';
  return `${year}/${String(month).padStart(2, '0')}/${String(day).padStart(2, '0')}`;
}

function findColumns(page, items) {
  const top = items.filter(item => item.y > page.view[3] * 0.45);
  const header = pattern => top.find(item => pattern.test(item.text.replace(/\s+/g, ' ').trim().toUpperCase()));
  const date = header(/^(TARIKH|DATE)$/);
  const description = header(/^(PERKARA|DESCRIPTION)$/);
  const reference = header(/RUJUKAN|CHEQUE|REF\s*NO|NO\.?\s*CEK/);
  const withdrawal = header(/^(PENGELUARAN|WITHDRAWAL)$/);
  const deposit = header(/^(SIMPANAN|DEPOSIT)$/);
  const balance = header(/^(BAKI|BALANCE)$/);
  const details = header(/BUTIR|ADDITIONAL\s+DETAILS/);
  if (!date || !description || !withdrawal || !deposit || !balance) return null;
  const columns = { date: date.x, description: description.x };
  if (reference && reference.x > description.x && reference.x < withdrawal.x) columns.reference = reference.x;
  Object.assign(columns, { withdrawal: withdrawal.x, deposit: deposit.x, balance: balance.x });
  if (details && details.x > balance.x) columns.details = details.x;
  return { columns, headerY: Math.max(date.y, description.y, withdrawal.y, deposit.y, balance.y) };
}

function columnItems(line, columns, key, pageWidth) {
  const starts = Object.entries(columns).sort((a, b) => a[1] - b[1]);
  const index = starts.findIndex(([name]) => name === key);
  if (index < 0) return [];
  const lower = starts[index][1] - 1.5;
  const upper = starts[index + 1]?.[1] - 1.5 ?? pageWidth + 1;
  return line.items.filter(item => item.x >= lower && item.x < upper).sort((a, b) => a.x - b.x);
}

function columnText(line, columns, key, pageWidth) {
  return columnItems(line, columns, key, pageWidth).map(item => item.text).join(' ').replace(/\s+/g, ' ').trim();
}

function columnMoney(line, columns, key, pageWidth) {
  const raw = columnText(line, columns, key, pageWidth).replace(/\s/g, '');
  const match = raw.match(/\(?-?(?:\d[\d,]*)?\.\d{2}\)?/);
  if (!match) return null;
  const amount = Number(match[0].replace(/[(),]/g, ''));
  return Number.isFinite(amount) ? Math.abs(amount) : null;
}

function readTransactions(lines, columns, pageWidth, headerY) {
  const candidates = lines.map(line => {
    const date = parseStatementDate(columnText(line, columns, 'date', pageWidth));
    const withdrawal = columnMoney(line, columns, 'withdrawal', pageWidth);
    const deposit = columnMoney(line, columns, 'deposit', pageWidth);
    return { line, date, withdrawal, deposit };
  }).filter(row => row.date && (row.withdrawal !== null || row.deposit !== null) && row.line.y < headerY - 2 && ((row.withdrawal || 0) > 0 || (row.deposit || 0) > 0));
  if (!candidates.length) return [];

  const lowestRowY = Math.min(...candidates.map(row => row.line.y));
  const transactions = [];
  let current = null;
  const appendText = (target, line) => {
    for (const key of ['description', 'reference', 'details']) {
      const value = columnText(line, columns, key, pageWidth);
      if (value) target[key].push(value);
    }
  };

  for (const line of lines) {
    if (line.y >= headerY - 2 || line.y < lowestRowY - 24) continue;
    const candidate = candidates.find(row => row.line === line);
    if (candidate) {
      if (current) transactions.push(current);
      current = { date: candidate.date, withdrawal: candidate.withdrawal, deposit: candidate.deposit, description: [], reference: [], details: [], y: line.y };
      appendText(current, line);
    } else if (current && current.y - line.y <= 24) appendText(current, line);
  }
  if (current) transactions.push(current);
  return transactions;
}

export async function readPdfRows(file) {
  const data = new Uint8Array(await file.arrayBuffer());
  const loadingTask = pdfjs.getDocument({
    data,
    useSystemFonts: true,
  });
  const pdf = await loadingTask.promise;
  const rows = [['Date', 'Description', 'Reference No', 'Withdrawal', 'Deposit', 'Additional Details']];
  let knownColumns = null;
  let hasSelectableText = false;
  let recognizedTable = false;
  for (let pageNumber = 1; pageNumber <= pdf.numPages; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const items = content.items.filter(item => item.str?.trim()).map(item => ({ text: item.str.trim(), x: item.transform[4], y: item.transform[5] }));
    if (items.length) hasSelectableText = true;
    const detected = findColumns(page, items);
    if (detected) { knownColumns = detected; recognizedTable = true; }
    if (!knownColumns) continue;
    const sorted = items.sort((a, b) => b.y - a.y || a.x - b.x);
    const lines = [];
    for (const item of sorted) {
      const last = lines.at(-1);
      if (!last || Math.abs(last.y - item.y) > 2) lines.push({ y: item.y, items: [item] });
      else last.items.push(item);
    }
    const transactions = readTransactions(lines, knownColumns.columns, page.view[2] - page.view[0], knownColumns.headerY);
    for (const transaction of transactions) {
      rows.push([
        transaction.date,
        transaction.description.join(' '),
        transaction.reference.join(' '),
        transaction.withdrawal > 0 ? transaction.withdrawal.toFixed(2) : '',
        transaction.deposit > 0 ? transaction.deposit.toFixed(2) : '',
        transaction.details.join(' '),
      ]);
    }
  }
  await loadingTask.destroy();
  if (!recognizedTable && hasSelectableText) throw new Error('This PDF table format is not recognized. Export the statement as CSV or TXT and import that file instead.');
  if (!hasSelectableText) throw new Error('This PDF has no selectable text. Export it as text or CSV first.');
  if (rows.length === 1) throw new Error('No selectable transaction rows were found. If this is a scanned PDF, export it as text or CSV first.');
  return rows;
}
