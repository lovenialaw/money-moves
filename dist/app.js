(() => {
  const STORE_KEY = 'money-moves-v1';
  const categories = [
    { id: 'food', name: 'Food', color: '#8ed8b8', icon: 'food' },
    { id: 'transport', name: 'Transport', color: '#aaaaf0', icon: 'transport' },
    { id: 'academic', name: 'Academic', color: '#f4cb70', icon: 'academic' },
    { id: 'transfer', name: 'Transfer', color: '#f3aa95', icon: 'transfer' },
    { id: 'touchngo', name: "Touch 'n Go", color: '#8ec5e9', icon: 'card' },
    { id: 'other', name: 'Other', color: '#c8c8bf', icon: 'tag' },
  ];
  const categoryColors = ['#c3adf3', '#f3b4a5', '#99dac1', '#f3d27e', '#91c8ee', '#e6a9c3', '#b7ca91'];
  const merchantSeeds = {
    food: ['starbucks', 'cama', 'louisa', 'cafe', 'coffee', 'restaurant', 'mcdonald', 'mcdonalds', 'kfc', 'subway', 'ubereats', 'foodpanda', 'deliveroo', 'food mart', '7-eleven', '7 eleven', '711', 'familymart', 'e-mart', 'emart', 'tao bin', '鼎泰豐', '麥當勞', '星巴克', '路易莎', '全家餐', '全家', '全聯', '餐廳', '小吃', '便當', '飲料', '咖啡', '早餐', '火鍋', '夜市'],
    transport: ['uber', 'grab', 'grabpay', 'taxi', 'yoxi', '55688', 'metro', 'mrt', 'bus', 'railway', 'rapid rail', 'thsr', 'train', '交通', '捷運', '台鐵', '高鐵', '停車', '加油'],
    academic: ['gumroad', 'miomath', 'oxbridge', 'cam.ac.uk', 'cambridge', 'exam', 'exam centre', 'peperiksaan', 'scribd', 'math camp', '學費', '考試'],
    transfer: ['duitnow qr', 'qr payment', 'bank transfer', 'weekly allowance'],
    touchngo: ['touch n go', 'touchngo', 'tng transfer'],
  };
  const icons = { food: 'food', transport: 'transport', academic: 'academic', transfer: 'transfer', touchngo: 'card', other: 'tag' };
  const iconPaths = {
    food: '<path d="M7 3v7m4-7v7M7 7h4m-2 3v11M17 3c-2 2-3 4-3 7h3m0-7v18"/>',
    transport: '<path d="M5 17V7a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v10M5 12h14M8 17v2m8-2v2M8 8h.01M16 8h.01M8 15h.01M16 15h.01"/><path d="M8 5l1-2h6l1 2"/>',
    academic: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16H6.5A2.5 2.5 0 0 0 4 21z"/><path d="M4 5.5v13A2.5 2.5 0 0 1 6.5 16H20M8 7h8m-8 3h8"/>',
    transfer: '<path d="M4 8h15m-4-4 4 4-4 4M20 16H5m4-4-4 4 4 4"/>',
    card: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 10h18m-5 5h2"/>',
    tag: '<path d="M20 13 13 20 4 11V4h7z"/><circle cx="8" cy="8" r="1"/>',
  };
  const svgIcon = name => `<svg class="ui-icon" viewBox="0 0 24 24" aria-hidden="true">${iconPaths[name] || iconPaths.tag}</svg>`;
  const money = value => {
    const cents = Math.round(Math.abs(Number(value) || 0) * 100);
    return `RM ${(Math.floor(cents / 100)).toLocaleString('en-MY')}.${String(cents % 100).padStart(2, '0')}`;
  };
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const now = new Date();
  const monthKey = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
  const todayISO = () => `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const defaultState = () => ({ transactions: [], merchantRules: {} });
  let state;
  try { state = JSON.parse(localStorage.getItem(STORE_KEY)) || defaultState(); } catch { state = defaultState(); }
  if (!Array.isArray(state.transactions)) state.transactions = [];
  if (!state.merchantRules || typeof state.merchantRules !== 'object') state.merchantRules = {};
  if (!Array.isArray(state.customCategories)) state.customCategories = [];
  state.customCategories.forEach((custom, index) => {
    if (!custom || typeof custom.id !== 'string' || typeof custom.name !== 'string' || categories.some(c => c.id === custom.id)) return;
    categories.push({ id: custom.id, name: custom.name, color: custom.color || categoryColors[index % categoryColors.length], icon: 'tag' });
  });
  if (!Array.isArray(state.files)) state.files = [];
  if (!Array.isArray(state.removedSources)) state.removedSources = [];
  const save = () => localStorage.setItem(STORE_KEY, JSON.stringify(state));
  if (!Array.isArray(state.importedSources)) state.importedSources = [];
  const octoberStatement = window.MONEY_MOVES_STATEMENT_OCT_2026 || [];
  const octoberSource = 'bank-muamalat-2026-10';
  if (octoberStatement.length && !state.importedSources.includes(octoberSource) && !state.removedSources.includes(octoberSource)) {
    state.transactions.push(...octoberStatement.map(t => ({ ...t, id: `oct-2026-${t.sourceRow}` })));
    state.importedSources.push(octoberSource);
  }
  if (octoberStatement.length && !state.removedSources.includes(octoberSource) && !state.files.some(file => file.id === octoberSource)) {
    state.files.push({ id: octoberSource, source: octoberSource, name: 'October 2026 statement.pdf', kind: 'PDF', period: 'October 2026', importedAt: Date.now(), transactionCount: state.transactions.filter(t => t.source === octoberSource).length });
    save();
  }
  const cat = id => categories.find(c => c.id === id) || categories[categories.length - 1];
  const categoryIcon = id => svgIcon(icons[id] || cat(id).icon || 'tag');
  const byMonth = key => state.transactions.filter(t => t.date.startsWith(key));
  const sumAmount = list => list.reduce((sum, t) => sum + Math.round(Number(t.amount) * 100), 0) / 100;
  const txSort = list => [...list].sort((a, b) => b.date.localeCompare(a.date) || (b.createdAt || b.sourceRow || 0) - (a.createdAt || a.sourceRow || 0));
  const toast = message => { const el = document.getElementById('toast'); el.textContent = message; el.classList.add('show'); clearTimeout(toast.timer); toast.timer = setTimeout(() => el.classList.remove('show'), 2400); };

  const overviewMonth = document.getElementById('overview-month');
  const calendarMonth = document.getElementById('calendar-month');
  const latestMonth = state.transactions.map(t => t.date.slice(0, 7)).sort().at(-1) || monthKey(now);
  overviewMonth.value = latestMonth; calendarMonth.value = latestMonth;
  const makeCategoryOptions = selected => categories.map(c => `<option value="${esc(c.id)}" ${selected === c.id ? 'selected' : ''}>${esc(c.name)}</option>`).join('');

  function setTab(name) {
    const selectedView = document.getElementById(`view-${name}`);
    const selectedButton = document.querySelector(`.tab[data-tab="${name}"]`);
    if (!selectedView || !selectedButton) return;
    document.querySelectorAll('.tab').forEach(button => {
      const selected = button === selectedButton;
      button.classList.toggle('active', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    document.querySelectorAll('.view').forEach(view => {
      const selected = view === selectedView;
      view.classList.toggle('active', selected);
      view.hidden = !selected;
    });
    if (name === 'calendar') renderCalendar();
    if (name === 'import') { renderFiles(); renderCategoryChips(); }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
  document.querySelector('.tabs').addEventListener('click', event => {
    const button = event.target.closest('.tab[data-tab]');
    if (!button || !event.currentTarget.contains(button)) return;
    event.preventDefault();
    setTab(button.dataset.tab);
  });
  document.querySelectorAll('[data-open-tab]').forEach(button => button.addEventListener('click', () => setTab(button.dataset.openTab)));

  function renderOverview() {
    const key = overviewMonth.value || monthKey(now); const list = byMonth(key);
    const income = sumAmount(list.filter(t => t.type === 'income'));
    const spent = sumAmount(list.filter(t => t.type === 'expense'));
    document.getElementById('net-balance').textContent = `${income - spent < 0 ? '−' : ''}${money(income - spent)}`;
    document.getElementById('income-total').textContent = money(income);
    document.getElementById('spend-total').textContent = money(spent);
    const labelDate = new Date(`${key}-01T12:00:00`);
    document.getElementById('category-month-label').textContent = labelDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }).toUpperCase();
    document.getElementById('donut-total').textContent = money(spent);
    const expenses = list.filter(t => t.type === 'expense');
    const centsByCategory = new Map(); expenses.forEach(t => centsByCategory.set(t.category, (centsByCategory.get(t.category) || 0) + Math.round(Number(t.amount) * 100)));
    const sums = new Map([...centsByCategory.entries()].map(([id, cents]) => [id, cents / 100]));
    const ranked = [...sums.entries()].sort((a, b) => b[1] - a[1]);
    let angle = 0;
    const segments = ranked.map(([id, amount]) => { const start = angle; angle += spent ? amount / spent * 360 : 0; return `${cat(id).color} ${start}deg ${angle}deg`; });
    document.getElementById('donut').style.background = segments.length ? `conic-gradient(${segments.join(',')})` : 'conic-gradient(#eae9e2 0 100%)';
    document.getElementById('category-list').innerHTML = ranked.length ? ranked.slice(0, 6).map(([id, amount]) => `<div class="category-row"><i class="category-dot" style="background:${cat(id).color}"></i><span class="category-name">${esc(cat(id).name)}</span><span class="category-amount">${money(amount)}</span></div>`).join('') : '<div class="category-empty">No expenses this month.</div>';
    const recent = txSort(list).slice(0, 4);
    document.getElementById('recent-list').innerHTML = recent.length ? recent.map(renderRecent).join('') : '<div class="category-empty" style="padding:24px 0">No transactions this month.<br><button class="text-button" data-open-tab="import">Import statement <svg class="inline-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 17 17 7M8 7h9v9"/></svg></button></div>';
    document.querySelectorAll('#recent-list [data-open-tab]').forEach(button => button.addEventListener('click', () => setTab(button.dataset.openTab)));
  }
  function renderRecent(t) {
    return `<div class="recent-item"><span class="transaction-icon" style="background:${cat(t.category).color}">${categoryIcon(t.category)}</span><div class="transaction-main"><b>${esc(t.description)}</b><span>${new Date(`${t.date}T12:00:00`).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} · ${esc(cat(t.category).name)}</span></div><span class="transaction-amount ${t.type === 'income' ? 'income' : ''}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</span></div>`;
  }
  overviewMonth.addEventListener('change', renderOverview);

  let selectedDay = `${calendarMonth.value}-01`;
  function renderCalendar() {
    const key = calendarMonth.value || monthKey(now); const [year, month] = key.split('-').map(Number);
    const first = new Date(year, month - 1, 1); const offset = (first.getDay() + 6) % 7;
    const daysIn = new Date(year, month, 0).getDate(); const prevDays = new Date(year, month - 1, 0).getDate();
    document.getElementById('calendar-title').textContent = first.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
    const monthTransactions = byMonth(key); const daily = new Map(); monthTransactions.forEach(t => { const group = daily.get(t.date) || { income: 0, expense: 0 }; group[t.type] += Math.round(Number(t.amount) * 100) / 100; daily.set(t.date, group); });
    let cells = '';
    for (let index = 0; index < 42; index++) {
      let day, date, other = false;
      if (index < offset) { day = prevDays - offset + index + 1; date = new Date(year, month - 2, day); other = true; }
      else if (index >= offset + daysIn) { day = index - offset - daysIn + 1; date = new Date(year, month, day); other = true; }
      else { day = index - offset + 1; date = new Date(year, month - 1, day); }
      const dateKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const totals = daily.get(dateKey); const hasIn = totals?.income > 0, hasOut = totals?.expense > 0;
      const dayAmount = value => Math.abs(Number(value) || 0).toLocaleString('en-MY', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
      const amounts = totals ? `${hasIn ? `<span class="day-amount income">+${dayAmount(totals.income)}</span>` : ''}${hasOut ? `<span class="day-amount expense">−${dayAmount(totals.expense)}</span>` : ''}` : '';
      cells += `<button class="day-cell ${other ? 'other-month' : ''} ${dateKey === selectedDay ? 'selected' : ''} ${dateKey === todayISO() ? 'today' : ''}" data-date="${dateKey}" aria-label="${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}${totals ? `, money in ${money(totals.income)}, money out ${money(totals.expense)}` : ''}"><span class="day-number">${day}</span>${amounts}</button>`;
    }
    document.getElementById('calendar-days').innerHTML = cells;
    document.querySelectorAll('.day-cell').forEach(button => button.addEventListener('click', () => { selectedDay = button.dataset.date; if (selectedDay.slice(0, 7) !== calendarMonth.value) calendarMonth.value = selectedDay.slice(0, 7); renderCalendar(); }));
    renderDayDetail(selectedDay);
  }
  function renderDayDetail(dateKey) {
    const list = txSort(state.transactions.filter(t => t.date === dateKey));
    const inTotal = sumAmount(list.filter(t => t.type === 'income'));
    const outTotal = sumAmount(list.filter(t => t.type === 'expense'));
    const date = new Date(`${dateKey}T12:00:00`);
    const box = document.getElementById('day-detail'); box.classList.toggle('empty-day', !list.length);
    box.innerHTML = `<span class="day-kicker">${dateKey === todayISO() ? 'TODAY · ' : ''}${date.toLocaleDateString('en-US', { weekday: 'long' }).toUpperCase()}</span><h3>${date.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}</h3><div class="day-total-grid"><div class="day-total in"><span>MONEY IN</span><b>+${money(inTotal)}</b></div><div class="day-total"><span>MONEY OUT</span><b>−${money(outTotal)}</b></div></div>${list.length ? `<div class="day-entries">${list.map(t => `<div class="day-entry"><span class="transaction-icon" style="background:${cat(t.category).color}">${categoryIcon(t.category)}</span><div class="transaction-main"><b>${esc(t.description)}</b><span>${esc(cat(t.category).name)}</span></div><span class="transaction-amount ${t.type === 'income' ? 'income' : ''}">${t.type === 'income' ? '+' : '−'}${money(t.amount)}</span></div>`).join('')}</div>` : '<div class="day-empty-note">No transactions on this day.</div>'}`;
  }
  calendarMonth.addEventListener('change', () => { selectedDay = `${calendarMonth.value}-01`; renderCalendar(); });
  document.getElementById('prev-month').addEventListener('click', () => { const d = new Date(`${calendarMonth.value}-01T12:00:00`); d.setMonth(d.getMonth() - 1); calendarMonth.value = monthKey(d); selectedDay = `${calendarMonth.value}-01`; renderCalendar(); });
  document.getElementById('next-month').addEventListener('click', () => { const d = new Date(`${calendarMonth.value}-01T12:00:00`); d.setMonth(d.getMonth() + 1); calendarMonth.value = monthKey(d); selectedDay = `${calendarMonth.value}-01`; renderCalendar(); });

  function parseCSV(text) {
    const rows = []; let row = [], field = '', quoted = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (quoted) { if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; } else if (ch === '"') quoted = false; else field += ch; }
      else if (ch === '"') quoted = true;
      else if (ch === ',') { row.push(field); field = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(field); if (row.some(x => x.trim())) rows.push(row); row = []; field = ''; }
      else field += ch;
    }
    row.push(field); if (row.some(x => x.trim())) rows.push(row);
    return rows;
  }
  const normalizeHeader = s => s.trim().toLowerCase().replace(/[\s_\-()（）]/g, '');
  function parseAmount(value) {
    const raw = String(value || '').trim(); const negativeParens = /^\(.*\)$/.test(raw);
    const number = Number(raw.replace(/MYR|RM/gi, '').replace(/[,$NTWD￥¥元\s]/gi, '').replace(/[()]/g, ''));
    return Number.isFinite(number) ? (negativeParens ? -number : number) : 0;
  }
  function parseDate(value) {
    let s = String(value || '').trim().replace(/[年月]/g, '/').replace(/[日.]/g, '').replace(/-/g, '/');
    const m = s.match(/^(\d{2,4})\/(\d{1,2})\/(\d{1,2})/);
    if (!m) return '';
    let y = Number(m[1]); const month = Number(m[2]), day = Number(m[3]);
    if (y < 100) y += y >= 70 ? 1900 : 2000;
    if (y < 1911) y += 1911;
    const date = new Date(y, month - 1, day);
    return date.getMonth() === month - 1 && date.getDate() === day ? `${y}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}` : '';
  }
  const normalizeMerchantKey = value => String(value || '').normalize('NFKC').toLowerCase().replace(/\b[a-f0-9]{8,}\b/gi, ' ').replace(/\b\d{6,}\b/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').replace(/\s+/g, ' ').trim();
  function guessCategory(description, type, merchantName = '') {
    const name = String(description).toLowerCase().replace(/\s+/g, ' ').trim();
    const learned = state.merchantRules[normalizeMerchantKey(merchantName)] || state.merchantRules[name]; if (learned) return learned;
    if (/tngdmy|touch\s*'?n?\s*go|touchngo/.test(name)) return 'touchngo';
    for (const [category, words] of Object.entries(merchantSeeds)) if (words.some(word => name.includes(word))) return category;
    return 'other';
  }
  function mapRows(rows) {
    const normalized = rows.map(r => r.map(normalizeHeader));
    const known = /date|日期|交易日|transactiondate|postingdate|交易日期|tarikh/;
    let headerIndex = normalized.findIndex(r => r.some(c => known.test(c)) && r.some(c => /amount|金額|支出|存入|debit|credit|withdrawal|deposit|pengeluaran|simpanan|描述|摘要|商店|merchant/.test(c)));
    if (headerIndex < 0 && rows.length && rows[0].length >= 3 && parseDate(rows[0][0])) headerIndex = -1;
    else if (headerIndex < 0) throw new Error('Could not find a header row. Add columns for date, description and amount.');
    const headers = headerIndex < 0 ? ['date', 'description', 'amount'] : normalized[headerIndex];
    const dateCol = headers.findIndex(h => /date|日期|交易日|tarikh/.test(h));
    let descriptionCol = headers.findIndex(h => /description|merchant|payee|商店|摘要|說明|交易說明|交易商店|perkara/.test(h));
    const amountCol = headers.findIndex(h => /amount|金額/.test(h));
    const debitCol = headers.findIndex(h => /debit|withdrawal|支出|扣款|pengeluaran/.test(h));
    const creditCol = headers.findIndex(h => /credit|deposit|存入|存款|收入|simpanan/.test(h));
    const detailsCol = headers.findIndex(h => /additionaldetails|details|keterangan|butirbutir|butirtambahan/.test(h));
    const referenceCol = headers.findIndex(h => /refno|referenceno|chequeref|rujukan/.test(h));
    if (dateCol < 0 || (amountCol < 0 && debitCol < 0 && creditCol < 0)) throw new Error('Please include a date and an amount column (or debit and credit columns).');
    if (descriptionCol < 0) descriptionCol = headers.findIndex((_, i) => i !== dateCol && i !== amountCol && i !== debitCol && i !== creditCol && i !== detailsCol && i !== referenceCol);
    if (descriptionCol < 0) throw new Error('Could not find a description or merchant column.');
    const data = rows.slice(headerIndex + 1).map((r, i) => {
      const date = parseDate(r[dateCol]); const baseDescription = (r[descriptionCol] || '').trim();
      const details = String(r[detailsCol] || '').replace(/\bQR Payment\b/gi, '').replace(/\bFund Transfer\b/gi, '').replace(/\s+/g, ' ').trim();
      const reference = String(r[referenceCol] || '').trim();
      let amount, type;
      if (debitCol >= 0 || creditCol >= 0) { const debit = Math.abs(parseAmount(r[debitCol])); const credit = Math.abs(parseAmount(r[creditCol])); if (debit > 0) { amount = debit; type = 'expense'; } else if (credit > 0) { amount = credit; type = 'income'; } else return null; }
      else { const raw = parseAmount(r[amountCol]); if (!raw) return null; amount = Math.abs(raw); type = raw < 0 ? 'expense' : 'income'; }
      if (!date || (!baseDescription && !details)) return null;
      const description = /tngdmy/i.test(reference) ? "Touch 'n Go transfer" : details || baseDescription;
      const merchantName = details || baseDescription;
      const merchantKey = normalizeMerchantKey(merchantName);
      const category = guessCategory(`${baseDescription} ${details} ${reference}`, type, merchantName);
      return { id: `import-${i}-${Date.now()}`, date, description, amount, type, category, _originalCategory: category, _merchantKey: merchantKey, createdAt: Date.now(), _confidence: category === 'other' ? 'Please choose' : 'Suggested' };
    }).filter(Boolean);
    if (!data.length) throw new Error('We couldn’t find any usable transactions. Check that the dates and amounts are filled in.');
    return data;
  }
  const fileInput = document.getElementById('statement-file');
  const uploadCard = document.querySelector('.upload-card');
  uploadCard.addEventListener('dragover', event => { event.preventDefault(); uploadCard.classList.add('drag-over'); });
  uploadCard.addEventListener('dragleave', event => { if (!uploadCard.contains(event.relatedTarget)) uploadCard.classList.remove('drag-over'); });
  uploadCard.addEventListener('drop', event => { event.preventDefault(); uploadCard.classList.remove('drag-over'); const file = event.dataTransfer.files?.[0]; if (file) handleStatementFile(file); });
  fileInput.addEventListener('change', async () => {
    const file = fileInput.files?.[0]; if (!file) return;
    await handleStatementFile(file);
    fileInput.value = '';
  });
  async function handleStatementFile(file) {
    if (!/\.(csv|txt|pdf)$/i.test(file.name)) { toast('Choose a PDF, CSV, or TXT statement.'); return; }
    try {
      pendingFileName = file.name;
      if (/\.pdf$/i.test(file.name)) {
        const readPdfRows = await window.pdfReaderReady;
        if (!readPdfRows) throw new Error('The PDF reader could not load. Reopen the app while connected to the internet, then try again.');
        pendingImport = mapRows(await readPdfRows(file));
      }
      else { const contents = await file.text(); pendingImport = mapRows(parseCSV(contents.replace(/^\uFEFF/, ''))); }
      renderReview(file.name); document.getElementById('review-area').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    catch (error) { toast(error.message || 'Could not read that file.'); }
  }
  let pendingImport = []; let pendingFileName = '';
  const categoryDialog = document.getElementById('category-dialog');
  document.getElementById('new-category-button').addEventListener('click', () => { document.querySelector('#category-form [name="name"]').value = ''; categoryDialog.showModal(); });
  document.querySelectorAll('[data-close-category]').forEach(button => button.addEventListener('click', () => categoryDialog.close()));
  categoryDialog.addEventListener('click', event => { if (event.target === categoryDialog) categoryDialog.close(); });
  document.getElementById('category-form').addEventListener('submit', event => {
    event.preventDefault();
    const name = new FormData(event.currentTarget).get('name').trim();
    if (!name) { toast('Enter a category name.'); return; }
    if (categories.some(category => category.name.toLowerCase() === name.toLowerCase())) { toast('That category already exists.'); return; }
    const base = `custom-${name.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}`;
    let id = base === 'custom-' ? `custom-${crypto.randomUUID()}` : base; let suffix = 2;
    while (categories.some(category => category.id === id)) id = `${base}-${suffix++}`;
    const custom = { id, name, color: categoryColors[state.customCategories.length % categoryColors.length], icon: 'tag' };
    categories.push(custom); state.customCategories.push(custom); save(); categoryDialog.close(); event.currentTarget.reset(); renderCategoryChips(); renderFiles();
    if (pendingImport.length) renderReview(pendingFileName);
    toast(`“${name}” added.`);
  });
  function renderCategoryChips() {
    document.getElementById('category-chip-list').innerHTML = categories.map(category => `<span class="category-chip" style="--chip-color:${category.color}"><i></i>${esc(category.name)}</span>`).join('');
  }
  function renderFiles() {
    const container = document.getElementById('uploaded-files-list');
    if (!state.files.length) { container.innerHTML = '<p class="file-empty">No imported files.</p>'; return; }
    const files = [...state.files].sort((a, b) => (b.importedAt || 0) - (a.importedAt || 0));
    container.innerHTML = files.map(file => {
      const linked = state.transactions.filter(t => t.source === file.source || t.source === file.id);
      const incoming = sumAmount(linked.filter(t => t.type === 'income'));
      const outgoing = sumAmount(linked.filter(t => t.type === 'expense'));
      return `<div class="file-row"><div class="file-summary"><span class="file-icon">${esc(file.kind || 'CSV')}</span><div class="file-meta"><b>${esc(file.name)}</b><span>${esc(file.period || 'Statement')} · ${linked.length} transactions</span></div><button class="remove-file" data-remove-file="${esc(file.id)}" aria-label="Remove ${esc(file.name)}">Remove</button></div><details class="file-details"><summary>View transactions <span>+${money(incoming)} in · −${money(outgoing)} out</span></summary><div class="file-table-wrap"><table class="review-table"><thead><tr><th>Date</th><th>Description</th><th>Amount</th><th>Category</th></tr></thead><tbody>${txSort(linked).map(t => `<tr><td>${esc(t.date)}</td><td>${esc(t.description)}</td><td>${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td><td><select data-file-transaction-id="${esc(t.id)}" aria-label="Category for ${esc(t.description)}">${makeCategoryOptions(t.category)}</select></td></tr>`).join('')}</tbody></table></div></details></div>`;
    }).join('');
    container.querySelectorAll('[data-file-transaction-id]').forEach(select => select.addEventListener('change', () => {
      const transaction = state.transactions.find(t => t.id === select.dataset.fileTransactionId);
      if (!transaction) return;
      transaction.category = select.value;
      const key = transaction.merchantKey || normalizeMerchantKey(transaction.description);
      if (key) state.merchantRules[key] = transaction.category;
      save(); renderOverview(); renderCalendar();
    }));
    container.querySelectorAll('[data-remove-file]').forEach(button => button.addEventListener('click', () => {
      const file = state.files.find(item => item.id === button.dataset.removeFile);
      if (!file) return;
      const linked = state.transactions.filter(t => t.source === file.source || t.source === file.id).length;
      if (!window.confirm(`Remove “${file.name}” and its ${linked} transactions?`)) return;
      const source = file.source || file.id;
      state.transactions = state.transactions.filter(t => t.source !== source && t.source !== file.id);
      state.files = state.files.filter(item => item.id !== file.id);
      if (!state.removedSources.includes(source)) state.removedSources.push(source);
      save(); renderAll(); toast('File and transactions removed.');
    }));
  }
  function renderReview(fileName) {
    const area = document.getElementById('review-area'); area.hidden = false;
    area.dataset.filename = fileName;
    area.innerHTML = `<div class="review-header"><div><h3>Review ${pendingImport.length} transactions</h3><span class="step-badge">${esc(fileName)}</span></div><button class="text-button" id="new-category-from-review">+ New category</button></div><p class="section-subtitle" style="margin:0 0 12px">Change any category before saving.</p><div class="review-table-wrap"><table class="review-table"><thead><tr><th>Date</th><th>Description</th><th>Amount</th><th>Category</th></tr></thead><tbody>${pendingImport.map((t, i) => `<tr><td>${esc(t.date)}</td><td><b>${esc(t.description)}</b></td><td>${t.type === 'income' ? '+' : '−'}${money(t.amount)}</td><td><select data-review-index="${i}" aria-label="Category for ${esc(t.description)}">${makeCategoryOptions(t.category)}</select></td></tr>`).join('')}</tbody></table></div><div class="review-actions"><button class="button button-light" id="cancel-import">Cancel</button><button class="button button-dark" id="confirm-import">Save ${pendingImport.length} transactions</button></div>`;
    document.getElementById('new-category-from-review').addEventListener('click', () => categoryDialog.showModal());
    area.querySelectorAll('[data-review-index]').forEach(select => select.addEventListener('change', () => { pendingImport[Number(select.dataset.reviewIndex)].category = select.value; pendingImport[Number(select.dataset.reviewIndex)]._confidence = 'Checked by you'; }));
    document.getElementById('cancel-import').addEventListener('click', () => { pendingImport = []; pendingFileName = ''; area.hidden = true; area.innerHTML = ''; });
    document.getElementById('confirm-import').addEventListener('click', () => {
      const known = new Set(state.transactions.map(t => `${t.date}|${t.description.toLowerCase()}|${t.amount}|${t.type}`)); let added = 0, skipped = 0; const fileId = crypto.randomUUID(); const createdAt = Date.now();
      const period = [...new Set(pendingImport.map(t => t.date.slice(0, 7)))].sort().join(', ');
      pendingImport.forEach(t => { const key = `${t.date}|${t.description.toLowerCase()}|${t.amount}|${t.type}`; if (known.has(key)) { skipped++; return; } known.add(key); if (t.category !== t._originalCategory) state.merchantRules[t._merchantKey || normalizeMerchantKey(t.description)] = t.category; state.transactions.push({ id: crypto.randomUUID(), source: fileId, merchantKey: t._merchantKey, date: t.date, description: t.description, amount: t.amount, type: t.type, category: t.category, createdAt }); added++; });
      if (added) state.files.push({ id: fileId, source: fileId, name: pendingFileName || fileName, kind: (pendingFileName || fileName).split('.').pop().toUpperCase(), period: period || 'Statement', importedAt: createdAt, transactionCount: added });
      save(); pendingImport = []; pendingFileName = ''; area.hidden = true; area.innerHTML = ''; renderAll(); toast(`${added} transactions saved${skipped ? ` · ${skipped} duplicates skipped` : ''}.`);
    });
  }
  let deferredInstallPrompt = null;
  const installButton = document.getElementById('install-app');
  const alreadyInstalled = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
  if (alreadyInstalled) installButton.hidden = true;
  window.addEventListener('beforeinstallprompt', event => { event.preventDefault(); deferredInstallPrompt = event; installButton.hidden = false; });
  window.addEventListener('appinstalled', () => { installButton.hidden = true; deferredInstallPrompt = null; toast('App installed.'); });
  installButton.addEventListener('click', async () => {
    const secureOrigin = location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1';
    if (!secureOrigin) { toast('Host this app at an HTTPS address before installing it.'); return; }
    if (deferredInstallPrompt) {
      await deferredInstallPrompt.prompt();
      const choice = await deferredInstallPrompt.userChoice;
      if (choice.outcome === 'accepted') installButton.hidden = true;
      deferredInstallPrompt = null;
      return;
    }
    const ios = /iphone|ipad|ipod/i.test(navigator.userAgent);
    toast(ios ? 'Tap Share, then Add to Home Screen.' : 'Open your browser menu and choose Install app or Add to Home Screen.');
  });
  document.getElementById('backup-data').addEventListener('click', () => {
    const backup = { format: 'money-moves-backup', version: 1, exportedAt: new Date().toISOString(), transactions: state.transactions, customCategories: state.customCategories, merchantRules: state.merchantRules, files: state.files, importedSources: state.importedSources, removedSources: state.removedSources };
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' }));
    const link = document.createElement('a'); link.href = url; link.download = `money-moves-backup-${todayISO()}.json`; link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });
  const backupFileInput = document.getElementById('backup-file');
  document.getElementById('restore-data').addEventListener('click', () => backupFileInput.click());
  backupFileInput.addEventListener('change', async () => {
    const file = backupFileInput.files?.[0]; if (!file) return;
    try {
      const backup = JSON.parse(await file.text());
      if (backup.format !== 'money-moves-backup' || !Array.isArray(backup.transactions)) throw new Error('This is not a Money Moves backup.');
      const signatures = new Set(state.transactions.map(t => `${t.date}|${t.description.toLowerCase()}|${t.amount}|${t.type}`)); let added = 0;
      for (const transaction of backup.transactions) {
        if (!transaction || typeof transaction.date !== 'string' || typeof transaction.description !== 'string' || !Number.isFinite(Number(transaction.amount)) || !['income', 'expense'].includes(transaction.type) || typeof transaction.category !== 'string') continue;
        const signature = `${transaction.date}|${transaction.description.toLowerCase()}|${transaction.amount}|${transaction.type}`;
        if (signatures.has(signature)) continue;
        signatures.add(signature); state.transactions.push(transaction); added++;
      }
      for (const custom of Array.isArray(backup.customCategories) ? backup.customCategories : []) {
        if (!custom || typeof custom.id !== 'string' || typeof custom.name !== 'string' || categories.some(category => category.id === custom.id)) continue;
        const restored = { id: custom.id, name: custom.name, color: custom.color || categoryColors[state.customCategories.length % categoryColors.length], icon: 'tag' };
        categories.push(restored); state.customCategories.push(restored);
      }
      state.merchantRules = { ...(backup.merchantRules || {}), ...state.merchantRules };
      for (const fileRecord of Array.isArray(backup.files) ? backup.files : []) if (fileRecord?.id && !state.files.some(item => item.id === fileRecord.id)) state.files.push(fileRecord);
      state.importedSources = [...new Set([...state.importedSources, ...(backup.importedSources || [])])];
      state.removedSources = [...new Set([...state.removedSources, ...(backup.removedSources || [])])];
      const latestMonth = state.transactions.map(t => t.date.slice(0, 7)).sort().at(-1);
      if (latestMonth) { overviewMonth.value = latestMonth; calendarMonth.value = latestMonth; selectedDay = `${latestMonth}-01`; }
      save(); renderAll(); toast(`${added} transactions restored.`);
    } catch (error) { toast(error.message || 'Could not restore that backup.'); }
    backupFileInput.value = '';
  });
  function renderAll() { renderOverview(); renderCalendar(); renderFiles(); renderCategoryChips(); }
  renderAll();
})();
