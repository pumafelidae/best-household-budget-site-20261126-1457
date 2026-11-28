// Hearth data layer: categories, seed data for the Marlowe household and a
// tiny localStorage store. Everything runs offline; nothing leaves the browser.

export const STORE_KEY = 'hearth-budget-v1';

export const CATEGORIES = [
  { id: 'groceries', name: 'Groceries', icon: '\u{1F6D2}', color: '#1d7a4f' },
  { id: 'rent', name: 'Rent & Housing', icon: '\u{1F3E0}', color: '#5b4a8a' },
  { id: 'utilities', name: 'Utilities', icon: '\u{1F4A1}', color: '#b8860b' },
  { id: 'transport', name: 'Transport', icon: '\u{1F697}', color: '#2f5d8a' },
  { id: 'dining', name: 'Dining Out', icon: '\u{1F37D}\uFE0F', color: '#c25e3a' },
  { id: 'entertainment', name: 'Entertainment', icon: '\u{1F3AC}', color: '#8a4b9e' },
  { id: 'health', name: 'Health', icon: '\u{1FA7A}', color: '#2e7d6b' },
  { id: 'kids', name: 'Kids & School', icon: '\u{1F393}', color: '#a3546b' },
  { id: 'shopping', name: 'Shopping', icon: '\u{1F6CD}\uFE0F', color: '#7a6a2f' },
  { id: 'subscriptions', name: 'Subscriptions', icon: '\u{1F4FA}', color: '#4a6b8a' },
  { id: 'income', name: 'Income', icon: '\u{1F4B5}', color: '#1d4d3b' },
  { id: 'other', name: 'Other', icon: '\u{1F4E6}', color: '#6b7a72' },
];

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function money(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function money0(n) {
  const sign = n < 0 ? '-' : '';
  return `${sign}$${Math.abs(Math.round(n)).toLocaleString('en-US')}`;
}

export function monthLabel(key) {
  const [y, m] = key.split('-').map(Number);
  return `${MONTH_NAMES[m - 1]} ${y}`;
}

export function categoryById(id) {
  return CATEGORIES.find((c) => c.id === id) || CATEGORIES[CATEGORIES.length - 1];
}

// Six months of history for the trend chart. November is computed live from
// the transaction list; the earlier months are the household's real totals.
export const HISTORY = [
  { key: '2026-06', income: 6490, out: 4312 },
  { key: '2026-07', income: 6490, out: 4489 },
  { key: '2026-08', income: 6850, out: 4721 },
  { key: '2026-09', income: 6490, out: 4108 },
  { key: '2026-10', income: 6490, out: 4255 },
];

function tx(id, date, kind, category, name, amount) {
  return { id, date, kind, category, name, amount };
}

export function seedTransactions() {
  return [
    tx('t01', '2026-11-01', 'income', 'income', 'Salary — Dana Marlowe', 2925.00),
    tx('t02', '2026-11-01', 'expense', 'rent', 'Monthly rent — Maple St apartment', 1850.00),
    tx('t03', '2026-11-02', 'expense', 'groceries', 'Whole Foods weekly shop', 148.62),
    tx('t04', '2026-11-03', 'expense', 'transport', 'Gas — Shell, 11.4 gal', 42.18),
    tx('t05', '2026-11-04', 'expense', 'subscriptions', 'Netflix + Spotify', 32.98),
    tx('t06', '2026-11-05', 'expense', 'dining', 'Pizza night — Domino\u2019s', 34.50),
    tx('t07', '2026-11-06', 'expense', 'kids', 'School lunch money — Mia & Leo', 60.00),
    tx('t08', '2026-11-07', 'expense', 'groceries', 'Trader Joe\u2019s weekly shop', 121.44),
    tx('t09', '2026-11-08', 'expense', 'entertainment', 'Movie tickets — family of 4', 52.00),
    tx('t10', '2026-11-09', 'expense', 'health', 'Pharmacy — inhaler refill', 28.40),
    tx('t11', '2026-11-10', 'expense', 'utilities', 'Electric bill — PGE', 142.30),
    tx('t12', '2026-11-11', 'expense', 'groceries', 'Costco bulk run', 186.90),
    tx('t13', '2026-11-12', 'expense', 'transport', 'TriMet monthly passes x2', 100.00),
    tx('t14', '2026-11-13', 'expense', 'shopping', 'Winter coats — Mia & Leo', 118.00),
    tx('t15', '2026-11-14', 'expense', 'dining', 'Anniversary dinner — Le Pigeon', 86.00),
    tx('t16', '2026-11-15', 'income', 'income', 'Salary — Dana Marlowe', 2925.00),
    tx('t17', '2026-11-15', 'income', 'income', 'Freelance design — Sam Marlowe', 640.00),
    tx('t18', '2026-11-16', 'expense', 'groceries', 'Whole Foods weekly shop', 132.75),
    tx('t19', '2026-11-17', 'expense', 'health', 'Dentist copay — Leo', 45.00),
    tx('t20', '2026-11-18', 'expense', 'utilities', 'Water & sewer — City of Portland', 64.20),
    tx('t21', '2026-11-19', 'expense', 'kids', 'Soccer registration — Mia', 95.00),
    tx('t22', '2026-11-20', 'expense', 'transport', 'Gas — Chevron, 10.2 gal', 38.65),
    tx('t23', '2026-11-21', 'expense', 'dining', 'Takeout Thai — Friday treat', 48.20),
    tx('t24', '2026-11-22', 'expense', 'entertainment', 'Board game — Catan expansion', 32.99),
    tx('t25', '2026-11-23', 'expense', 'groceries', 'Trader Joe\u2019s weekly shop', 118.30),
    tx('t26', '2026-11-24', 'expense', 'shopping', 'Batteries + light bulbs — Target', 41.20),
    tx('t27', '2026-11-25', 'expense', 'subscriptions', 'iCloud storage 200 GB', 2.99),
    tx('t28', '2026-11-26', 'expense', 'kids', 'School field trip — Mia', 28.00),
    tx('t29', '2026-11-27', 'expense', 'dining', 'Thanksgiving pie + coffee', 24.75),
    tx('t30', '2026-11-27', 'expense', 'groceries', 'Thanksgiving groceries', 96.40),
  ];
}

export function seedBudgets() {
  return [
    { category: 'groceries', limit: 700 },
    { category: 'dining', limit: 250 },
    { category: 'transport', limit: 320 },
    { category: 'utilities', limit: 350 },
    { category: 'entertainment', limit: 150 },
    { category: 'health', limit: 200 },
    { category: 'kids', limit: 300 },
    { category: 'shopping', limit: 220 },
    { category: 'subscriptions', limit: 95 },
  ];
}

export function seedGoals() {
  return [
    { id: 'g1', name: 'Emergency fund', target: 8000, saved: 5400, note: '3 months of essentials' },
    { id: 'g2', name: 'Family holiday — Oregon coast', target: 2400, saved: 1150, note: 'July 2027, 5 nights' },
    { id: 'g3', name: 'New fridge', target: 1100, saved: 620, note: 'Current one is 14 years old' },
    { id: 'g4', name: 'Kids\u2019 college fund', target: 25000, saved: 6300, note: '$150/mo auto-transfer' },
  ];
}

export function seedBills() {
  return [
    { id: 'b1', name: 'Rent — Maple St apartment', amount: 1850.00, due: '2026-11-01', repeat: 'Monthly', paid: true },
    { id: 'b2', name: 'Electric — PGE', amount: 142.30, due: '2026-11-10', repeat: 'Monthly', paid: true },
    { id: 'b3', name: 'Internet — Comcast 300 Mbps', amount: 79.99, due: '2026-11-15', repeat: 'Monthly', paid: true },
    { id: 'b4', name: 'Water & sewer', amount: 64.20, due: '2026-11-18', repeat: 'Monthly', paid: true },
    { id: 'b5', name: 'Car insurance — Geico', amount: 118.50, due: '2026-11-20', repeat: 'Monthly', paid: true },
    { id: 'b6', name: 'Phone — T-Mobile, 2 lines', amount: 96.00, due: '2026-11-22', repeat: 'Monthly', paid: true },
    { id: 'b7', name: 'Gym — 24 Hour Fitness', amount: 45.00, due: '2026-11-28', repeat: 'Monthly', paid: false },
    { id: 'b8', name: 'Credit card — Chase Sapphire', amount: 312.40, due: '2026-11-30', repeat: 'Monthly', paid: false },
  ];
}

export function seedState() {
  return {
    month: '2026-11',
    transactions: seedTransactions(),
    budgets: seedBudgets(),
    goals: seedGoals(),
    bills: seedBills(),
  };
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.transactions)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function saveState(state) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked: the page still works for this visit.
  }
}
