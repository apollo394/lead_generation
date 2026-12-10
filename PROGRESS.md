# SimpliCreative Lead Generation POC — Progress Summary

A frontend-only proof of concept for a **human-controlled** lead generation platform. It uses mock data and persists state in `localStorage`. **The platform never sends emails or contacts anyone on its own.** Every discovery job, import and contact suggestion lands in a human review step.

**Stack:** Next.js 16 (App Router, Turbopack), React 19, Tailwind 4, Zustand (`persist`), TanStack Table v8, Recharts, Radix (Dialog, Switch, Tabs, Checkbox), lucide-react. No new heavy dependencies (CSV parsing and cron math are in-house).

---

## 1. Product scope (built): 5-step workflow

| Step | Route | Purpose |
| --- | --- | --- |
| 1 | `/dashboard` | KPIs and charts only (Discovered, Pending verification, Verified, Contacts identified, Ready for outreach) |
| 2 | `/icp` | Dynamic ICP builder, **Manual** and **Cron** discovery jobs, run history |
| 3 | `/verification` | All pre-verified leads, status and source filters, CSV upload wizard, approve / reject / needs more info |
| 4 | `/qualified` | Verified leads: find / add / choose the primary contact, then "Move to outreach" |
| 5 | `/outreach` | Drafts for the primary contact, copy/open actions, manual "mark as sent", follow-ups |
| – | `/settings` | Outreach channels, follow-up config, discovery provider cards, reset sample data |

`/` and `/leads` redirect to `/dashboard`. The sidebar has a "Workflow" group with live count badges and a "System" group with Settings.

Lead lifecycle: `discovered → pending_verification → verified → contact_identified → outreach_*`.

Docs: `ARCHITECTURE.md`, `UI_UX_GUIDELINES.md`, `FUTURE_BACKEND_PLAN.md`.

---

## 2. What each step does

### Dashboard
- Five KPI cards (auto-fit grid, clamped numbers, truncation with tooltips) and responsive charts built on container queries. No horizontal overflow from 390 to 1920px.

### ICP Builder (`/icp`)
- Profiles: create, duplicate, clear, rename. "Est. results" updates as filters change.
- Sections: add, rename, collapse, delete (with confirm). Filters: add from a catalog (industry, company size, country, employee range, revenue, growth stage, services, challenges, job title, technologies, presence flags) or create a **custom filter** with custom options; options can be added or removed per filter.
- **Manual job:** pick ICP, providers and max leads, dedupe toggle, progress, result summary ("N found, D duplicates skipped, A sent to Verification").
- **Cron job:** hourly / daily / weekly / monthly / custom cron; timezone-aware next run; enable/disable, delete, "Run now". Simulated catch-up runs once on app load if a schedule was missed (a toast says so).
- **Run history:** type, ICP, providers, found / duplicates / added, status.
- Discovered leads always land in Verification as `pending_verification`.

### Lead Verification (`/verification`)
- Queue shows every pre-verified lead. Filters: Needs attention, Pending, In review, Needs more info, Rejected, All; plus a source filter and search.
- **Upload wizard** (CSV): drop / choose file, fuzzy column mapping, 20-row preview with validation (required fields, invalid email, duplicates in file and against existing leads), skip-duplicates toggle, import as source "CSV Upload", `ImportBatch` record, toast with link. `.xlsx` shows "Export your sheet as CSV". Sample at `public/sample-leads.csv`.
- Review starts when a human first works the checklist. Approve moves the lead to Qualified (toast with link).

### Qualified Leads (`/qualified`)
- TanStack table (company, score, contacts found, primary contact, status, view) with search, status and industry filters, sorting, pagination and CSV export.
- Contact panel: **Find contacts** (simulated, 2–5 seeded candidates, never auto-selects), add / edit / remove, radio-like primary, "Suggested" hint, LinkedIn-only flag for contacts without email, "Move to outreach". Deep link `?lead=`.
- Leads already in Outreach (before any draft or send) stay listed with an "In Outreach" tag so the contact can still be changed.

### Outreach (`/outreach`)
- Lists leads in outreach; recipient, greeting and contact details come from the **primary contact**. "Change contact" links back to Qualified. KPIs use the new statuses. Deep link `?lead=`.
- Nothing is auto-sent. Actions: save draft, copy, preview, open website/LinkedIn, mark as sent manually, schedule follow-up (quick picks from the Settings cadence), record response.

### Settings
- Channels (Email, LinkedIn on; Phone, WhatsApp "Coming soon"), follow-up configuration (cadence, allowed channels, reminders, max follow-ups), discovery provider cards with usage stats and a link to the ICP cron section, other integrations, product rules, confirmed reset.

---

## 3. State and migration

- One persisted store per domain: `lead`, `icp`, `job`, `contact`, `settings` (+ transient `toast`, `ui`, `auth`). Each has a `version` and `migrate`.
- Old localStorage (`simpli-lead-gen-poc`, flat ICP filters, leads without `status`) is migrated on first load; incompatible shapes reseed instead of crashing.
- Leads already in outreach get their original contact seeded as the confirmed primary.

---

## 4. Design system

- **Bento UI:** `.bento-tile` cards on a soft canvas (`#f6f6f4`), teal accent, semantic status colours.
- Shared `PageHeader` (wrap-safe, optional right-hand aside) on every page.
- Hidden scrollbars; sticky bars in opaque canvas wrappers.
- Custom `SelectMenu`, `Switch`, `Tabs`, `ConfirmDialog`; viewport-safe dialogs.
- Sidebar: hover-expand when collapsed, forced icon-only below 1024px.
- Container queries for layouts that depend on available width, not viewport.

---

## 5. Quality

- `npx tsc --noEmit`, `npm run lint` and `npm run build` are clean.
- Lint cleanups: no setState-in-effect (dialogs mount only while open, key-based resets, `ClientOnly` via `useSyncExternalStore`), TanStack incompatible-library warning documented with a targeted disable.
- Browser-verified flows: manual job → leads pending in Verification; cron create / run now / catch-up; CSV upload (map, validate, dedupe, import); approve → Qualified; find / add / edit / remove contact, LinkedIn-only primary, move to outreach; Outreach uses the primary contact and follows a contact change; settings toggles.

## 6. Deployment readiness (Railway)

- Node pinned via `engines` (`>=20.9.0`); build tooling in `dependencies`; `package-lock.json` committed.

## 7. Notes and open items

- POC only: no backend, no real email sending, mock integrations. See `FUTURE_BACKEND_PLAN.md` for the production path.
- Persisted stores hydrate on the client, so a very brief seed-data flash is possible on first paint (pre-existing pattern).
- Excel (`.xlsx`) import is intentionally unsupported to avoid a heavy dependency.
