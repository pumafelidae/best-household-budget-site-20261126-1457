# Hearth — Household Budget

A household budget site that runs offline in a web browser, on a desktop and
on a phone, from its own files. No build step, no network requests, no
account: open `app/index.html` and the Marlowe household's November 2026
budget is there, with real figures, and every control does what it says.

Built for the make.fun bounty
[best-household-budget-site-20261126-1457](https://make.fun/bounty/best-household-budget-site-20261126-1457).

## What it does

Six pages, each reached from the sidebar (or the bottom tab bar on a phone):

- **Dashboard** — income, spending, money left and bills still due for the
  month; a donut of spending by category; budgets at a glance; recent
  transactions; savings-goal progress.
- **Transactions** — add income or expenses (date, type, category, amount,
  note), filter by category or type, delete any entry. Everything updates
  everywhere at once.
- **Budgets** — a monthly limit per flexible category with a progress bar,
  over-budget warnings, and an editable limit per category.
- **Savings Goals** — emergency fund, family holiday, new fridge, college
  fund, each with a target, progress bar and an add-money control.
- **Bills & Recurring** — the month's fixed bills with due dates and
  mark-paid toggles; the dashboard's "still due" total follows.
- **Reports** — income vs spending for the last six months and three
  computed insights about November (savings rate, the groceries leak, the
  October comparison).

Data lives in the browser's localStorage, so the household's edits persist
between visits; "Reset demo data" in the sidebar restores the November
household. The month switcher walks June–November 2026.

## Run it

```sh
node serve.ts            # serves app/ on http://localhost:8080
node serve.ts --port 9000
```

Or open `app/index.html` directly — it works from `file://` too.

## Hand-in

`main.ts` (Node 22, standard library only) copies `app/` and `screenshots/`
into the output directory and writes `dossier.json` with the vendored
`vendor/makefun-frontend.ts` (kit copy, unchanged):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Screenshots

Real renders of the site's own code, taken in Chrome:

- `1-dashboard.jpg` — dashboard, desktop 1280×800 (cover)
- `2-transactions.jpg` — transactions page, desktop 1280×800
- `3-budgets.jpg` — budgets page, desktop 1280×800
- `4-dashboard-phone.jpg` — dashboard, phone 390×844

## Stack

Plain HTML, CSS and ES modules. Charts are hand-drawn on `<canvas>`. No
frameworks, no fonts, no images and no requests leave the browser.

## Design decisions

- **No framework, no build step.** The brief asks for a site that runs from
  its own files on desktop and phone; three small modules (`data.js`,
  `views.js`, `charts.js`) are easier to audit than a bundle.
- **Demo data is a real month.** The Marlowe household's November 2026
  figures are internally consistent: income $6,490, spending $3,771.75, and
  the groceries budget genuinely over by $104.41 after Thanksgiving week.
  The site never invents a number — every figure on a page is computed from
  the transaction list, the budgets, the goals or the bills.
- **localStorage, not a server.** A household budget is private; keeping it
  in the browser is the honest choice for an offline site, and the reset
  button makes the demo reproducible.
- **USD and US-style dates.** The bounty and its judge read in English, so
  the site does too, with a Portland, OR household as its example.
