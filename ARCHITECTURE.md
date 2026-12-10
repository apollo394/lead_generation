# Architecture — SimpliCreative Lead Intelligence POC

## Purpose

Frontend-only POC of a **human-controlled** lead workflow. The platform never sends emails or contacts anyone on its own. Every discovery job, import and contact suggestion lands in a human review step.

**ICP → Discover → Verify → Qualified (find contact) → Outreach (manual)**

The codebase is organized so Supabase, Route Handlers, enrichment APIs and background workers can be connected later without rewriting the product surfaces.

## Stack

- Next.js 16 App Router + React 19 + TypeScript
- Tailwind CSS 4 (container queries for layouts that must not depend on sidebar width)
- Radix UI primitives (Dialog, Switch, Tabs, Checkbox) + custom shadcn-style components
- Zustand with `persist` (versioned, with `migrate`)
- TanStack Table, Recharts, lucide-react
- No new heavy dependencies: the CSV parser and cron helpers are in-house

## The 5-step workflow

| # | Route | Purpose | Lead status in / out |
|---|---|---|---|
| 1 | `/dashboard` | KPIs and charts only | read-only |
| 2 | `/icp` | Dynamic ICP builder, manual and cron discovery jobs, run history | creates `pending_verification` |
| 3 | `/verification` | Review every pre-verified lead; CSV upload; approve / reject / needs more info | `pending_verification`, `in_review`, `needs_more_information`, `rejected` → `verified` |
| 4 | `/qualified` | Find, add and choose the primary contact; "Move to outreach" | `verified` → `contact_identified` |
| 5 | `/outreach` | Drafts, copy/open actions, manual "mark as sent", follow-ups | `contact_identified` → `outreach_*` |
| – | `/settings` | Outreach channels, follow-up rules, discovery providers, reset | – |

`/` and `/leads` redirect to `/dashboard`.

Lifecycle (`LeadStatus` in `src/types/index.ts`):

```text
discovered → pending_verification → in_review → verified → contact_identified
           → outreach_draft_ready → outreach_contacted → outreach_follow_up
           → outreach_responded | outreach_not_interested
(also: needs_more_information, rejected)
```

`Lead.status` is the canonical value and is kept in sync with `verification.status` and `outreachStatus` by the store actions.

## Folder structure

```text
src/
├── app/                  # Routes: dashboard, icp, verification, qualified, outreach, settings
├── components/           # UI by domain (dashboard, icp, verification, qualified, outreach, layout, shared, ui)
├── services/             # Business logic with no React
│   ├── discovery/        # discovery-service (mock), schedule (cron), run-job (orchestration)
│   ├── import/           # csv parser + ImportService (parse / validate / commit)
│   ├── contacts/         # contact-utils (ranking, eligibility), contact-discovery-service (mock)
│   ├── qualification/    # ICP filtering, result estimate, dashboard KPIs
│   └── outreach/         # draft templates
├── store/                # Zustand stores (see below)
├── mocks/                # Seed leads and ICP
├── types/                # Domain models
├── lib/                  # Utilities, labels, lead predicates
└── config/               # ICP catalog (`icp-fields.ts`)
```

## Domain models

In `src/types/index.ts`:

- `Lead` (aggregate root: company, contact, source, qualification, verification, intelligence, outreach) with `status: LeadStatus` and optional `importBatchId`
- `IcpProfile → IcpSection[] → IcpFilter[] → IcpFilterOption[]`; selection types: multi-select, range, boolean, text, tags
- `DiscoveryJobRun`, `CronSchedule`, `ImportBatch`
- `ContactCandidate` (role, email + verification state, LinkedIn, source, confidence, `linkedinOnly`)
- `EmailDraft`, `OutreachRecord`, `LeadActivity`

## State management

One store per domain. Each persists to `localStorage` with a `version` and `migrate`; an incompatible shape falls back to reseeding instead of crashing.

| Store | Key | Holds |
|---|---|---|
| `lead-store` | `simpli-lead-gen-poc-v2` (v3) | leads and lifecycle actions (verification, `moveToOutreach`) |
| `outreach-store` | – | stateless actions on a lead's draft / outreach / status |
| `icp-store` | `simpli-icp-store` | profiles, active profile, section collapse state; migrates the legacy flat-filter ICP |
| `job-store` | `simpli-job-store` | schedules, run history (max 50), import batches |
| `contact-store` | `simpli-contact-store` | candidates per lead, primary contact per lead |
| `settings-store` | `simpli-settings-store` | channels, follow-up cadence, reminders |
| `toast-store` | – | transient notifications |
| `ui-store`, `auth-store` | – | sidebar and mock auth |

Legacy key `simpli-lead-gen-poc` is migrated on first load. `resetAllDemoData()` (Settings) restores every store.

### Human-in-the-loop guarantees (enforced in code)

- `runDiscovery()` is the only path that creates discovered leads, and it always sets `pending_verification`.
- `ImportService.commit()` always creates `pending_verification` leads and an `ImportBatch`.
- `ContactDiscoveryService.find()` returns candidates only. It never selects a primary contact.
- `moveToOutreach` only succeeds from `verified` and is triggered by a human click once a primary exists. A primary must have an email, or be explicitly flagged "LinkedIn only".
- No code path sends a message. Outreach offers copy / open-link actions and a manual "Mark outreach as sent".

## Service and adapter boundaries

UI never depends on provider response shapes.

| Boundary | POC implementation | Future |
|---|---|---|
| Discovery | `DiscoveryService.run(icp, providers, max, opts)` generates seeded synthetic candidates with duplicates | Provider adapters (Apollo, Hunter, GBP, PhantomBuster) behind a worker |
| Scheduling | `schedule.ts` compiles every frequency to 5-field cron, computes next run per timezone; catch-up runs once on app load (`AppBootstrap`) | Real scheduler (queue / cron worker) |
| Import | In-house CSV parser, fuzzy header mapping, validation, dedupe | Server-side import job |
| Contacts | `ContactDiscoveryService.find(leadId)` returns 2–5 seeded candidates | Apollo / Hunter people search |
| Outreach drafting | Template substitution from the primary contact | AI provider, human approval kept |

Services contain no React and take plain data, so they can move behind Route Handlers unchanged.

## Cron and run history

- Schedule frequencies: hourly, daily, weekly, monthly and custom cron. All compile to 5 fields (`scheduleToCron`) and are shown back in plain English (`describeSchedule`).
- `computeNextRun` evaluates the expression in the schedule's IANA timezone using `Intl`.
- There is no background process in a browser POC. On app load, any enabled schedule whose `nextRun` has passed runs **once** (catch-up) and a toast says so.
- Each run records found / duplicates / added and appears in the Run history table.

## Layout notes

- `AppShell` renders sidebar + `<main>`; page content is `h-full` with its own scroller.
- Below 1024px the sidebar is forced to icon-only so the content keeps its width.
- Dashboard, Qualified and Settings use container queries (`@container`, `@2xl`, `@4xl`, `@7xl`) so columns respond to the available width, not the viewport.

## Future integration approach

1. Keep adapters as the only place that talks to third parties.
2. Move store mutations behind Route Handlers + repository implementations.
3. Supabase Auth + RLS using `organization_id`.
4. Worker for scheduled discovery, enrichment and imports; UI contract unchanged.
5. Email provider integration must remain human-gated.

See `FUTURE_BACKEND_PLAN.md` for entity and security detail.
