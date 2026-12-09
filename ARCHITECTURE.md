# Architecture — SimpliCreative Lead Intelligence POC

## Purpose

Frontend-only POC that demonstrates a continuous workflow:

**ICP → Discover → Qualify → Verify → Intelligence → Approve → Human outreach → Follow-up**

The codebase is organized so Supabase, Route Handlers, enrichment APIs, and background workers can be connected later without rewriting the product surfaces.

## Stack

- Next.js App Router + React + TypeScript
- Tailwind CSS 4
- Radix UI primitives + custom shadcn-style components
- Zustand (persisted shared client state)
- TanStack Table, Recharts, Motion-ready patterns
- React Hook Form / Zod ready for future form-heavy flows

## Folder structure

```text
src/
├── app/                  # Routes: leads, verification, outreach, settings
├── components/           # UI by domain + shared primitives
├── features/             # Reserved for larger feature modules
├── services/             # Pure business logic (filtering, drafts, KPIs)
├── adapters/             # Provider boundaries (sources, AI, persistence)
├── mocks/                # Realistic interconnected sample data
├── store/                # Zustand shared lead/ICP state
├── types/                # Domain models
├── lib/                  # Utilities + labels
└── config/               # ICP field catalog and static config
```

## Domain models

Core entities live in `src/types/index.ts`:

- `Lead` (aggregate root spanning company, contact, source, qualification, verification, intelligence, outreach)
- `Company`, `Contact`, `LeadSource`
- `QualificationRecord`
- `LeadVerification` + checklist
- `LeadIntelligence` + `EvidenceItem` + `IntelligenceInsight`
- `EmailDraft`, `OutreachRecord`, `LeadActivity`
- `IcpProfile` / `IcpFilter`

IDs, timestamps, and organization scoping (`organizationId`) are present for future multi-tenant Postgres mapping.

## Service and adapter boundaries

UI never depends on provider response shapes.

| Boundary | Interface | POC implementation |
|---|---|---|
| Lead discovery | `LeadSourceAdapter` | Mock registry by source type |
| Persistence | `LeadRepository` | LocalStorage / Zustand persist |
| Intelligence | `LeadIntelligenceService` | Returns mock research payloads |
| Outreach drafting | `OutreachDraftService` | Template + intelligence substitution |
| Enrichment | `LeadEnrichmentService` | Interface only |

Real Apollo / PhantomBuster / GBP / Hunter / AI providers should implement these interfaces and map into internal models in the adapter layer.

## State management

- Local React state for UI-only concerns (tables, drawers, selected rows).
- Zustand `useLeadStore` for shared lead lifecycle across the three screens.
- Persistence key: `simpli-lead-gen-poc` (localStorage).
- Reset demo data available in Settings.

Approving a lead in Verification updates the same record consumed by Outreach. Rejecting, editing details, drafting, and follow-ups all mutate the shared aggregate.

## Workflow screens

1. **Qualified Leads** — KPIs, charts, ICP builder, source-attributed table, export, send to verification.
2. **Lead Verification** — Three-panel workspace (queue / profile / intelligence + actions). Highest product priority.
3. **Outreach Workspace** — Verified-only list, editable drafts, copy/open actions, manual status tracking. No autonomous send.

## Future integration approach

1. Keep adapters as the only place that talks to third parties.
2. Move Zustand mutations behind Route Handlers + repository implementations.
3. Introduce Supabase Auth + RLS using `organization_id`.
4. Add a worker for scheduled imports/enrichment while keeping the UI contract stable.
5. Email provider integration must remain human-gated.

See `FUTURE_BACKEND_PLAN.md` for entity and security detail.
