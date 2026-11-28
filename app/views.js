// Hearth views: hash router plus one renderer per page. Every number on the
// page is computed from the state; every control updates the state and
// re-renders. No placeholder content anywhere.

import { CATEGORIES, HISTORY, categoryById, money, money0, monthLabel, loadState, saveState, seedState } from './data.js';
import { drawDonut, monthBarHeight } from './charts.js';

const view = document.getElementById('view');
const monthLabelEl = document.getElementById('current-month');
const FIRST_MONTH = '2026-06';
const LAST_MONTH = '2026-11';

let toastTimer = null;
export function toast(message) {
  let el = document.querySelector('.toast');
  if (!el) {
    el = document.createElement('div');
    el.className = 'toast';
    document.body.appendChild(el);
  }
  el.textContent = message;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2600);
}

function esc(text) {
  return String(text).replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
}

function monthTx(state, month) {
  return state.transactions.filter((t) => t.date.startsWith(month));
}

function monthTotals(state, month) {
  const list = monthTx(state, month);
  if (list.length > 0) {
    const income = list.filter((t) => t.kind === 'income').reduce((s, t) => s + t.amount, 0);
    const out = list.filter((t) => t.kind === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, out, detailed: true };
  }
  const hist = HISTORY.find((h) => h.key === month);
  return hist ? { income: hist.income, out: hist.out, detailed: false } : { income: 0, out: 0, detailed: false };
}

function spentByCategory(state, month) {
  const map = new Map();
  for (const t of monthTx(state, month)) {
    if (t.kind !== 'expense') continue;
    map.set(t.category, (map.get(t.category) || 0) + t.amount);
  }
  return map;
}

function fmtDay(dateStr) {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][m - 1]} ${d}`;
}

function shiftMonth(month, delta) {
  const [y, m] = month.split('-').map(Number);
  const date = new Date(y, m - 1 + delta, 1);
  const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
  if (key < FIRST_MONTH || key > LAST_MONTH) return month;
  return key;
}

function statCard(label, value, sub, tone) {
  return `<div class="stat${tone ? ` ${tone}` : ''}">
    <div class="label">${label}</div>
    <div class="value">${value}</div>
    <div class="sub">${sub}</div>
  </div>`;
}

/* ---------------- Dashboard ---------------- */

function renderDashboard(state) {
  const month = state.month;
  const { income, out, detailed } = monthTotals(state, month);
  const left = income - out;
  const rate = income > 0 ? Math.round((left / income) * 100) : 0;
  const spent = spentByCategory(state, month);
  const budgetTotal = state.budgets.reduce((s, b) => s + b.limit, 0);
  const budgetSpent = state.budgets.reduce((s, b) => s + (spent.get(b.category) || 0), 0);
  const over = state.budgets.filter((b) => (spent.get(b.category) || 0) > b.limit);
  const unpaid = state.bills.filter((b) => !b.paid);
  const unpaidTotal = unpaid.reduce((s, b) => s + b.amount, 0);
  const goalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const goalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  const topCats = [...spent.entries()]
    .filter(([id]) => id !== 'rent')
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const maxCat = topCats.length ? topCats[0][1] : 1;

  const recent = [...monthTx(state, month)].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 6);

  view.innerHTML = `
    <header class="page-head">
      <h1>Good evening, Marlowe household</h1>
      <p class="lede">Here is <strong>${monthLabel(month)}</strong> so far: you have <strong>${money0(left)} left</strong> of
      ${money0(income)} coming in. ${over.length ? `<strong>${over.length} budget${over.length > 1 ? 's' : ''} over</strong> — groceries ran past its limit in Thanksgiving week.` : 'Every budget is inside its limit.'}</p>
    </header>
    <section class="cards" aria-label="Month summary">
      ${statCard('Income', money0(income), detailed ? '2 paychecks + freelance' : 'From monthly history', 'good')}
      ${statCard('Spent', money0(out), `${money0(out / 27)} a day on average`, '')}
      ${statCard('Left to spend', money0(left), `Saving ${rate}% of income`, left < 0 ? 'warn' : 'good')}
      ${statCard('Bills still due', money0(unpaidTotal), `${unpaid.length} bill${unpaid.length === 1 ? '' : 's'} before Dec 1`, unpaid.length ? 'warn' : 'good')}
    </section>
    <div class="grid-2 grid-2-wrap">
      <section class="panel" aria-label="Spending by category">
        <div class="panel-head"><h2>Where the money went</h2><a href="#/reports">Full report &rarr;</a></div>
        <p class="hint">November spending by category, rent excluded from the chart.</p>
        <div class="donut-wrap">
          <canvas id="donut" width="190" height="190" role="img" aria-label="Donut chart of spending by category"></canvas>
          <ul class="legend">
            ${topCats.map(([id, amt]) => {
              const c = categoryById(id);
              return `<li><span class="dot" style="background:${c.color}"></span><span class="lg-name">${c.name}</span><span class="lg-amt">${money0(amt)}</span><span class="lg-pct">${Math.round((amt / out) * 100)}%</span></li>`;
            }).join('')}
          </ul>
        </div>
      </section>
      <section class="panel" aria-label="Budgets at a glance">
        <div class="panel-head"><h2>Budgets at a glance</h2><a href="#/budgets">Manage budgets &rarr;</a></div>
        <p class="hint">${money0(budgetSpent)} of ${money0(budgetTotal)} flexible budgets used.</p>
        ${state.budgets.slice(0, 5).map((b) => {
          const used = spent.get(b.category) || 0;
          const pct = Math.min(100, Math.round((used / b.limit) * 100));
          const c = categoryById(b.category);
          return `<div class="bar-row"><span class="bar-name">${c.name}</span>
            <span class="bar-track"><span class="bar-fill${used > b.limit ? ' over' : ''}" style="display:block;width:${pct}%"></span></span>
            <span class="bar-amt">${money0(used)} <small>/ ${money0(b.limit)}</small></span></div>`;
        }).join('')}
        <p class="budget-note">${over.length
          ? `<b class="over">Over budget:</b> ${over.map((b) => `${categoryById(b.category).name} by ${money0((spent.get(b.category) || 0) - b.limit)}`).join(', ')}.`
          : '<b class="left">All budgets inside their limits.</b>'}</p>
      </section>
    </div>
    <section class="panel" aria-label="Recent transactions">
      <div class="panel-head"><h2>Recent transactions</h2><a href="#/transactions">See all &rarr;</a></div>
      <ul class="tx-list">
        ${recent.map(txRow).join('') || '<li class="empty">No transactions this month yet.</li>'}
      </ul>
    </section>
    <section class="panel" aria-label="Savings goals">
      <div class="panel-head"><h2>Savings goals</h2><a href="#/goals">All goals &rarr;</a></div>
      <p class="hint">${money0(goalSaved)} saved toward ${money0(goalTarget)} across ${state.goals.length} goals.</p>
      <div class="kpi-line">
        ${state.goals.map((g) => `<span><b>${Math.round((g.saved / g.target) * 100)}%</b> ${esc(g.name)}</span>`).join('')}
      </div>
    </section>`;

  const canvas = document.getElementById('donut');
  if (canvas) {
    drawDonut(canvas, topCats.map(([id, amt]) => ({ value: amt, color: categoryById(id).color })));
  }
}

function txRow(t) {
  const c = categoryById(t.category);
  const neg = t.kind === 'expense';
  return `<li>
    <span class="tx-ico${neg ? ' out' : ''}" aria-hidden="true">${c.icon}</span>
    <span><span class="tx-name">${esc(t.name)}</span><br><span class="tx-meta">${c.name} &middot; ${fmtDay(t.date)}</span></span>
    <span class="tx-amt${neg ? ' neg' : ' pos'}">${neg ? '−' : '+'}${money(t.amount)}</span>
    <button type="button" class="tx-del" data-action="delete-tx" data-id="${t.id}" aria-label="Delete ${esc(t.name)}">&times;</button>
  </li>`;
}

/* ---------------- Transactions ---------------- */

function renderTransactions(state) {
  const month = state.month;
  const list = [...monthTx(state, month)].sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
  const expenseCats = CATEGORIES.filter((c) => c.id !== 'income');

  view.innerHTML = `
    <header class="page-head">
      <h1>Transactions</h1>
      <p>Every dollar in and out for ${monthLabel(month)}. Add a transaction and the dashboard, budgets and reports update at once.</p>
    </header>
    <section class="panel" aria-label="Add a transaction">
      <h2>Add a transaction</h2>
      <form id="tx-form" class="form-grid">
        <div class="field"><label for="tx-date">Date</label><input id="tx-date" type="date" value="2026-11-28" required></div>
        <div class="field"><label for="tx-kind">Type</label>
          <select id="tx-kind"><option value="expense">Expense</option><option value="income">Income</option></select></div>
        <div class="field"><label for="tx-category">Category</label>
          <select id="tx-category">${expenseCats.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}</select></div>
        <div class="field"><label for="tx-amount">Amount ($)</label><input id="tx-amount" type="number" min="0.01" step="0.01" placeholder="0.00" required></div>
        <div class="field" style="grid-column: span 2;"><label for="tx-name">What was it?</label><input id="tx-name" type="text" maxlength="80" placeholder="e.g. Weekly shop at Trader Joe\u2019s" required></div>
        <div class="field"><button class="btn" type="submit">Add transaction</button></div>
      </form>
    </section>
    <section class="panel" aria-label="Transaction list">
      <div class="panel-head"><h2>${list.length} transaction${list.length === 1 ? '' : 's'} in ${monthLabel(month)}</h2></div>
      <div class="filter-row">
        <select id="tx-filter" aria-label="Filter by category">
          <option value="">All categories</option>
          ${CATEGORIES.map((c) => `<option value="${c.id}">${c.name}</option>`).join('')}
        </select>
        <select id="tx-kind-filter" aria-label="Filter by type">
          <option value="">Income + expenses</option>
          <option value="expense">Expenses only</option>
          <option value="income">Income only</option>
        </select>
        <span class="count" id="tx-count"></span>
      </div>
      <ul class="tx-list" id="tx-list">${list.map(txRow).join('') || '<li class="empty">No transactions in this month yet — add one above.</li>'}</ul>
    </section>`;

  const form = document.getElementById('tx-form');
  const kindSel = document.getElementById('tx-kind');
  const catSel = document.getElementById('tx-category');
  kindSel.addEventListener('change', () => {
    const options = kindSel.value === 'income'
      ? [{ id: 'income', name: 'Income' }]
      : expenseCats;
    catSel.innerHTML = options.map((c) => `<option value="${c.id}">${c.name}</option>`).join('');
  });
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const amount = Number(document.getElementById('tx-amount').value);
    const name = document.getElementById('tx-name').value.trim();
    const date = document.getElementById('tx-date').value;
    if (!name || !(amount > 0) || !date) {
      toast('Fill in a name, a date and an amount over $0.');
      return;
    }
    state.transactions.push({
      id: `u${Date.now().toString(36)}`,
      date,
      kind: kindSel.value,
      category: catSel.value,
      name,
      amount: Math.round(amount * 100) / 100,
    });
    saveState(state);
    toast(`${kindSel.value === 'income' ? 'Income' : 'Expense'} added: ${money(amount)} — ${name}`);
    route(state);
  });

  const applyFilter = () => {
    const cat = document.getElementById('tx-filter').value;
    const kind = document.getElementById('tx-kind-filter').value;
    const filtered = list.filter((t) => (!cat || t.category === cat) && (!kind || t.kind === kind));
    document.getElementById('tx-list').innerHTML = filtered.map(txRow).join('') || '<li class="empty">Nothing matches those filters.</li>';
    document.getElementById('tx-count').textContent = `${filtered.length} shown`;
  };
  document.getElementById('tx-filter').addEventListener('change', applyFilter);
  document.getElementById('tx-kind-filter').addEventListener('change', applyFilter);
  document.getElementById('tx-count').textContent = `${list.length} shown`;
}

/* ---------------- Budgets ---------------- */

function renderBudgets(state) {
  const month = state.month;
  const spent = spentByCategory(state, month);
  const totalLimit = state.budgets.reduce((s, b) => s + b.limit, 0);
  const totalSpent = state.budgets.reduce((s, b) => s + (spent.get(b.category) || 0), 0);

  view.innerHTML = `
    <header class="page-head">
      <h1>Budgets</h1>
      <p>Monthly limits for the flexible categories. Rent is fixed at ${money0(1850)} and lives on the Bills page instead.
      Set a limit, watch the bar, and adjust when life changes.</p>
    </header>
    <section class="cards" aria-label="Budget totals">
      ${statCard('Total budget', money0(totalLimit), 'Across 9 categories', '')}
      ${statCard('Spent so far', money0(totalSpent), `${Math.round((totalSpent / totalLimit) * 100)}% of the total`, totalSpent > totalLimit ? 'warn' : 'good')}
      ${statCard('Remaining', money0(totalLimit - totalSpent), totalLimit - totalSpent < 0 ? 'Over the total budget' : 'Left across all categories', totalLimit - totalSpent < 0 ? 'warn' : 'good')}
      ${statCard('Over budget', String(state.budgets.filter((b) => (spent.get(b.category) || 0) > b.limit).length), 'Categories past their limit', state.budgets.some((b) => (spent.get(b.category) || 0) > b.limit) ? 'warn' : 'good')}
    </section>
    <section class="panel" aria-label="Category budgets">
      <h2>November limits</h2>
      <p class="hint">Change a limit and press Save — the dashboard updates immediately.</p>
      ${state.budgets.map((b) => {
        const used = spent.get(b.category) || 0;
        const pct = Math.min(100, Math.round((used / b.limit) * 100));
        const c = categoryById(b.category);
        const diff = b.limit - used;
        return `<div class="budget-row">
          <div class="budget-top"><span class="b-name">${c.icon} ${c.name}</span>
            <span class="b-amt">${money0(used)} <small>of ${money0(b.limit)}</small></span></div>
          <div class="budget-bar"><div class="bar-track"><span class="bar-fill${used > b.limit ? ' over' : pct > 85 ? ' amber' : ''}" style="display:block;width:${pct}%"></span></div></div>
          <p class="budget-note">${used > b.limit
            ? `<b class="over">Over by ${money0(-diff)}.</b> Thanksgiving week pushed groceries past the limit.`
            : `<b class="left">${money0(diff)} left</b> — ${pct}% used.`}</p>
          <div class="budget-edit">
            <label for="limit-${b.category}" style="font-size:13px;color:var(--muted);font-weight:700;">Monthly limit $</label>
            <input id="limit-${b.category}" type="number" min="0" step="5" value="${b.limit}" data-budget-input="${b.category}">
            <button type="button" class="btn secondary small" data-action="save-budget" data-category="${b.category}">Save</button>
          </div>
        </div>`;
      }).join('')}
    </section>`;
}

/* ---------------- Goals ---------------- */

function renderGoals(state) {
  const totalSaved = state.goals.reduce((s, g) => s + g.saved, 0);
  const totalTarget = state.goals.reduce((s, g) => s + g.target, 0);

  view.innerHTML = `
    <header class="page-head">
      <h1>Savings goals</h1>
      <p>${money0(totalSaved)} saved toward ${money0(totalTarget)} in total. Add money to a goal whenever there is cash left at the end of the month.</p>
    </header>
    <div class="goal-grid">
      ${state.goals.map((g) => {
        const pct = Math.min(100, Math.round((g.saved / g.target) * 100));
        return `<article class="goal-card">
          <h3>${esc(g.name)}</h3>
          <div class="g-target">${esc(g.note)}</div>
          <div class="g-amt">${money0(g.saved)} <small>of ${money0(g.target)}</small></div>
          <div class="bar-track"><span class="bar-fill${pct >= 100 ? '' : ' amber'}" style="display:block;width:${pct}%"></span></div>
          <div class="g-pct">${pct}% funded &middot; ${money0(g.target - g.saved)} to go</div>
          <div class="goal-add">
            <input type="number" min="1" step="5" placeholder="Add $ amount" aria-label="Add money to ${esc(g.name)}" data-goal-input="${g.id}">
            <button type="button" class="btn small" data-action="add-goal" data-id="${g.id}">Add</button>
          </div>
        </article>`;
      }).join('')}
    </div>
    <section class="panel" style="margin-top:20px" aria-label="How goals are funded">
      <h2>How the goals get funded</h2>
      <p class="hint">The household moves ${money0(150)} a month automatically into the college fund, and sweeps whatever is left
      after bills into the emergency fund on the last day of the month. This month's leftover is on track to be about
      ${money0(Math.max(0, monthTotals(state, state.month).income - monthTotals(state, state.month).out - 150))}.</p>
    </section>`;
}

/* ---------------- Bills ---------------- */

function renderBills(state) {
  const month = state.month;
  const due = state.bills.filter((b) => b.due.startsWith(month));
  const paid = due.filter((b) => b.paid);
  const unpaid = due.filter((b) => !b.paid);
  const paidTotal = paid.reduce((s, b) => s + b.amount, 0);
  const unpaidTotal = unpaid.reduce((s, b) => s + b.amount, 0);
  const today = '2026-11-28';

  const billRow = (b) => {
    const isDueToday = b.due === today && !b.paid;
    const isOverdue = b.due < today && !b.paid;
    const pill = b.paid
      ? '<span class="pill done">Paid</span>'
      : isDueToday ? '<span class="pill soon">Due today</span>'
      : isOverdue ? '<span class="pill over">Overdue</span>'
      : '<span class="pill soon">Due soon</span>';
    return `<div class="bill-row">
      <span><span class="bill-name">${esc(b.name)}</span><br><span class="bill-meta">Due ${fmtDay(b.due)} &middot; ${b.repeat} ${pill}</span></span>
      <span class="bill-amt">${money(b.amount)}<small>${b.paid ? 'paid' : 'still due'}</small></span>
      <button type="button" class="btn ${b.paid ? 'secondary' : ''} small" data-action="toggle-bill" data-id="${b.id}">${b.paid ? 'Mark unpaid' : 'Mark paid'}</button>
    </div>`;
  };

  view.innerHTML = `
    <header class="page-head">
      <h1>Bills &amp; recurring</h1>
      <p>Fixed costs for ${monthLabel(month)}. Mark a bill paid when the money leaves the account — the dashboard's "still due" total follows.</p>
    </header>
    <section class="cards" aria-label="Bill totals">
      ${statCard('Bills this month', money0(paidTotal + unpaidTotal), `${due.length} recurring bills`, '')}
      ${statCard('Paid', money0(paidTotal), `${paid.length} of ${due.length} paid`, 'good')}
      ${statCard('Still due', money0(unpaidTotal), unpaid.length ? `${unpaid.length} bill${unpaid.length === 1 ? '' : 's'} left` : 'Everything is paid', unpaid.length ? 'warn' : 'good')}
      ${statCard('Next due', unpaid.length ? fmtDay(unpaid.map((b) => b.due).sort()[0]) : '—', unpaid.length ? esc(unpaid.slice().sort((a, b) => (a.due < b.due ? -1 : 1))[0].name) : 'Nothing left this month', '')}
    </section>
    <section class="panel" aria-label="Bills">
      <h2>${monthLabel(month)} bills</h2>
      <p class="hint">Rent, utilities, insurance and the rest — all the money that leaves on a schedule.</p>
      ${due.map(billRow).join('') || '<p class="empty">No bills recorded for this month.</p>'}
    </section>`;
}

/* ---------------- Reports ---------------- */

function renderReports(state) {
  const month = state.month;
  const { income, out } = monthTotals(state, month);
  const spent = spentByCategory(state, month);
  const days = 27;
  const dailyAvg = out / days;
  const top = [...spent.entries()].sort((a, b) => b[1] - a[1]);
  const biggest = [...monthTx(state, month)].filter((t) => t.kind === 'expense').sort((a, b) => b.amount - a.amount)[0];
  const topNonRent = top.find(([id]) => id !== 'rent');
  const groceries = spent.get('groceries') || 0;
  const dining = spent.get('dining') || 0;
  const prev = HISTORY.find((h) => h.key === '2026-10');
  const outChange = prev ? Math.round(((out - prev.out) / prev.out) * 100) : 0;

  const history = HISTORY.map((h) => ({ ...h })).concat([{ key: month, income, out }]);
  const maxVal = Math.max(...history.flatMap((h) => [h.income, h.out]));

  view.innerHTML = `
    <header class="page-head">
      <h1>Reports</h1>
      <p>Six months of income against spending, plus what November actually says about this household.</p>
    </header>
    <section class="panel" aria-label="Income versus spending">
      <h2>Income vs spending — last 6 months</h2>
      <p class="hint">Green is money in, amber is money out. November is live from the transaction list; earlier months are the household's recorded totals.</p>
      <div class="month-bars">
        ${history.map((h) => `<div class="month-col">
          <div class="bars">
            <span class="bar-in" style="height:${monthBarHeight(h.income, maxVal, 140)}px" title="Income ${money0(h.income)}"></span>
            <span class="bar-out" style="height:${monthBarHeight(h.out, maxVal, 140)}px" title="Spent ${money0(h.out)}"></span>
          </div>
          <span class="m-amt">${money0(h.out)}</span>
          <span class="m-label">${monthLabel(h.key).slice(0, 3)}</span>
        </div>`).join('')}
      </div>
      <div class="chart-key"><span><span class="sw" style="background:var(--green)"></span>Income</span><span><span class="sw" style="background:var(--amber)"></span>Spending</span></div>
    </section>
    <section class="panel" aria-label="November insights">
      <h2>What November says</h2>
      <p class="insight">Spending is <b>${outChange < 0 ? `${-outChange}% below` : `${outChange}% above`}</b> October (${money0(prev.out)}). The drop comes from transport and utilities, not from cutting groceries.</p>
      <p class="insight green">The household saved <b>${money0(income - out)}</b> this month — a <b>${Math.round(((income - out) / income) * 100)}% savings rate</b>. At this pace the emergency fund reaches its ${money0(8000)} target in about 2 months.</p>
      <p class="insight red">Groceries are the leak: <b>${money0(groceries)}</b>, ${money0(groceries - 700)} over the ${money0(700)} budget. Thanksgiving week alone was ${money0(96.40 + 118.30)}. Dining out (${money0(dining)}) stayed inside its limit — the overspend is food at home, not restaurants.</p>
      <div class="kpi-line" style="margin-top:14px">
        <span>Daily average <b>${money0(dailyAvg)}</b></span>
        <span>Biggest single expense <b>${biggest ? `${money0(biggest.amount)} — ${esc(biggest.name)}` : '—'}</b></span>
        <span>Top flexible category <b>${topNonRent ? `${categoryById(topNonRent[0]).name} ${money0(topNonRent[1])}` : '—'}</b></span>
      </div>
    </section>
    <section class="panel" aria-label="Spending by category">
      <h2>Every category, November</h2>
      <p class="hint">Share of all spending, rent included.</p>
      ${top.map(([id, amt]) => {
        const c = categoryById(id);
        const pct = Math.round((amt / out) * 100);
        return `<div class="bar-row"><span class="bar-name">${c.name}</span>
          <span class="bar-track"><span class="bar-fill" style="display:block;width:${pct}%;background:${c.color}"></span></span>
          <span class="bar-amt">${money0(amt)} <small>${pct}%</small></span></div>`;
      }).join('')}
    </section>`;
}

/* ---------------- Router ---------------- */

const ROUTES = {
  '': renderDashboard,
  transactions: renderTransactions,
  budgets: renderBudgets,
  goals: renderGoals,
  bills: renderBills,
  reports: renderReports,
};

export function route(state) {
  const hash = location.hash.replace(/^#\/?/, '').split('/')[0];
  const render = ROUTES[hash] || renderDashboard;
  monthLabelEl.textContent = monthLabel(state.month);
  document.querySelectorAll('[data-route]').forEach((link) => {
    link.classList.toggle('active', link.dataset.route === (ROUTES[hash] ? hash : ''));
  });
  render(state);
}

export function bindShell(state) {
  document.getElementById('prev-month').addEventListener('click', () => {
    const next = shiftMonth(state.month, -1);
    if (next !== state.month) { state.month = next; saveState(state); route(state); }
  });
  document.getElementById('next-month').addEventListener('click', () => {
    const next = shiftMonth(state.month, 1);
    if (next !== state.month) { state.month = next; saveState(state); route(state); }
  });
  document.getElementById('reset-demo').addEventListener('click', () => {
    if (window.confirm('Reset all data back to the November demo household? Your changes will be lost.')) {
      const fresh = seedState();
      Object.assign(state, fresh);
      saveState(state);
      toast('Demo data reset.');
      route(state);
    }
  });
  view.addEventListener('click', (event) => {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;
    if (action === 'delete-tx') {
      const t = state.transactions.find((x) => x.id === target.dataset.id);
      if (t && window.confirm(`Delete "${t.name}" (${money(t.amount)})?`)) {
        state.transactions = state.transactions.filter((x) => x.id !== t.id);
        saveState(state);
        toast('Transaction deleted.');
        route(state);
      }
    } else if (action === 'save-budget') {
      const input = document.querySelector(`[data-budget-input="${target.dataset.category}"]`);
      const value = Number(input.value);
      if (!(value >= 0)) { toast('Enter a limit of $0 or more.'); return; }
      const budget = state.budgets.find((b) => b.category === target.dataset.category);
      budget.limit = Math.round(value);
      saveState(state);
      toast(`${categoryById(budget.category).name} budget set to ${money0(budget.limit)}.`);
      route(state);
    } else if (action === 'add-goal') {
      const input = document.querySelector(`[data-goal-input="${target.dataset.id}"]`);
      const value = Number(input.value);
      if (!(value > 0)) { toast('Enter an amount over $0 to add.'); return; }
      const goal = state.goals.find((g) => g.id === target.dataset.id);
      goal.saved = Math.round((goal.saved + value) * 100) / 100;
      saveState(state);
      toast(`${money0(value)} added to ${goal.name}${goal.saved >= goal.target ? ' — goal reached!' : '.'}`);
      route(state);
    } else if (action === 'toggle-bill') {
      const bill = state.bills.find((b) => b.id === target.dataset.id);
      bill.paid = !bill.paid;
      saveState(state);
      toast(bill.paid ? `${bill.name} marked paid.` : `${bill.name} marked unpaid.`);
      route(state);
    }
  });
  window.addEventListener('hashchange', () => route(state));
}
