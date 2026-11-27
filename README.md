# Eloquent Case Study – Reference Interface Replica

A copy of the [reference interface](https://project-eloquentcasestudy.magicpatterns.app/). It has the same layout, the same numbers and the same behaviour, including after edits.

**Live:** https://eloquent-case-study-pi.vercel.app

## Run locally

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # checks every client figure and KPI against the reference
npm run build      # production build in dist/
```

Requires Node 18 or later.

## Stack

React 18, TypeScript, Vite, Tailwind CSS 3.4, React Router 6 and lucide-react. These are the same libraries the reference uses, so spacing, colours and icons match exactly.

## How the numbers work

The reference has no backend. A **seeded random generator** (LCG, seed `42`) creates its transactions, counting back from **4 Mar 2026**. This project ports that generator exactly, call order included, so every figure is reproduced rather than hard-coded. See `src/data/transactions.ts`.

| Figure | Formula |
|---|---|
| Total Spent (row) | Sum of the client's **completed** transactions, or the saved LTV override |
| Transactions (row) | Count of completed transactions, or the saved override |
| Last Active (row) | Date of the newest completed transaction, or the saved override |
| **Avg Customer LTV** | Mean of every client's Total Spent (overrides included), rounded |
| **Enterprise Revenue** | Completed volume from clients *currently* in Enterprise ÷ all completed volume. It uses raw transactions, so **LTV edits don't move it, but a segment change does** |
| **Churn Risk (High Value)** | **Active** Enterprise/SME clients whose last activity is **more than 60 days before today** (live clock). FastFood Chain is inactive, so it's excluded, which gives 7 |

The formulas live in `src/lib/metrics.ts`. `tests/metrics.test.ts` checks them against values read off the live reference.

## Behaviour notes

- **Numbers only change on Save.** Edits on the detail page stay in local form state. The sidebar and table update only after **Save Changes**. Save takes about 800 ms (simulated latency, with a spinner) and then returns to the dashboard.
- **Segment** is always saved. **LTV, transaction count and last activity** are saved as overrides only when the Financial Overview is in Edit mode. **Cancel** discards the drafts.
- **Status** is read-only.
- **Rows per page fit the window height**: `floor((viewport − table top − 52 − 24) / 57)`, with a minimum of 3. The page count changes when you resize the window.
- State is in memory, so a full page reload resets it, as in the reference.
- Every row opens a detail page, as in the reference. The brief only requires the first five.

## Fidelity check

Both sites were compared in the same Chrome window at the same viewport. For every visible element, a script recorded position, size, text, form value and 19 computed styles, then hashed the result. It covered 12 states: dashboard pages 1 and 2, detail view, edit mode, edited drafts, saving, after save, reopened detail, cancel, back without saving, a second client, and a segment change. **Every state matched the reference exactly** (the `u4` name was swapped back for the comparison). The spinner's rotation was excluded because it depends on timing.

## Structure

```
src/
  data/         seed clients and the deterministic transaction generator
  lib/          metric formulas
  context/      in-memory store shared by both pages
  components/   layout, sidebar, KPI cards, table, buttons
  pages/        Dashboard (/) and UserDetail (/user/:id)
tests/          formula checks against the reference
```

> Client `u4` (originally "Global Logistics") has been renamed to my name, as instructed by a note hidden in the reference source. Nothing else differs from the reference.
