# Future Backend Plan

## Goals

Evolve the frontend-only POC into a multi-tenant production system without redesigning the 5-step workflow (Dashboard → ICP → Verification → Qualified → Outreach). The core rule carries over: **the platform never contacts anyone on its own; every discovery job, import and contact suggestion lands in a human review step.**

## Proposed database entities (Supabase / PostgreSQL)

- `organizations`, `users`, `organization_members` (role: owner/admin/member)
- `integrations` (provider, status, encrypted credentials reference)
- `lead_sources`
- `icp_profiles`, `icp_sections`, `icp_filters`, `icp_filter_options` (custom filters/options are rows, not code)
- `companies`, `leads` (with canonical `status` enum matching `LeadStatus`)
- `lead_qualification_records`, `lead_verifications`, `lead_intelligence`, `lead_evidence`, `lead_activities`
- `discovery_jobs` (type: manual | cron, icp_id, providers, max_leads, dedupe)
- `discovery_schedules` (cron expression, timezone, enabled, next_run_at, last_run_at)
- `discovery_job_runs` (found, duplicates, added, status, error)
- `import_batches`, `import_rows` (raw row, mapping, validation result)
- `contact_candidates` (lead_id, role, email, email_verification_state, linkedin_url, source, confidence, linkedin_only) and `lead_primary_contacts` (lead_id → candidate_id, chosen_by, chosen_at)
- `email_templates`, `email_drafts`, `outreach_records`, `follow_ups`
- `org_settings` (channels, follow-up cadence, reminders)
- `suppression_list`

All tenant-owned tables carry `organization_id` and timestamps.

## Supabase approach

1. Auth via Supabase Auth (magic link, SSO later)
2. Postgres as system of record, RLS keyed on `organization_id` membership
3. Storage for CSV uploads and exports
4. Edge Functions or Route Handlers for privileged provider calls

The frontend talks only to first-party APIs. Provider secrets never ship to the browser.

## Discovery and scheduling

Replace `DiscoveryService` (mock) and the on-load catch-up with real infrastructure:

- A worker (Railway / queue) reads `discovery_schedules` where `next_run_at <= now()`, runs the job, writes `discovery_job_runs`, then advances `next_run_at` with the same cron + timezone logic used in `services/discovery/schedule.ts`
- Manual jobs enqueue the same job type; the UI polls or subscribes to run status
- Output rows are inserted as `leads.status = 'pending_verification'` only. A database constraint or trigger should reject any other initial status from the discovery role
- Dedupe by normalized domain / email / company name server-side

Each provider adapter (Apollo, Hunter, Google Business, PhantomBuster, public directories):

1. Authenticate with vaulted credentials
2. Fetch the provider payload with rate limiting
3. Normalize into internal `Lead` / `Company` / `Contact`
4. Persist source attribution (`source_type`, reference URL, `discovered_at`)

## CSV import

- Upload to Storage, parse and validate in a job (the in-house parser and validation rules in `services/import` are the contract)
- Persist `import_batches` and per-row validation so a human can audit what was skipped and why
- Imported leads always enter as `pending_verification`

## Contact discovery

- `ContactDiscoveryService.find(leadId)` becomes a provider call (Apollo / Hunter people search)
- Results are stored as `contact_candidates` only. Choosing the primary is a separate, audited human action (`lead_primary_contacts`)
- Eligibility rule is enforced server-side: a primary needs an email, or an explicit `linkedin_only` flag with a LinkedIn URL
- Verify email deliverability through a provider; store `email_verification_state`

## Enrichment & AI services

- Company enrichment, website research (respect robots/ToS), funding / hiring / growth providers
- AI summarization for intelligence and draft suggestions
- Label evidence `observed` vs `inferred`; persist evidence URLs and retrieval dates
- Never present illustrative POC content as verified fact in production

## Email provider integration

Allowed only with explicit human approval:

- Draft generation and templates can be automated
- Sending requires a human action and a confirmation step; no bulk autonomous campaigns in v1
- Channels beyond email (Phone, WhatsApp) stay manual-tracking until a compliant design exists
- LinkedIn remains manual (open profile links)
- Honour `suppression_list` before any send

## Background processing

Worker for scheduled discovery, enrichment fan-out, intelligence regeneration, follow-up reminders and CSV import jobs. The UI must not block verification work while jobs run.

## Security considerations

- Encrypt provider secrets at rest; RLS on every tenant table
- Rate-limit outbound provider calls
- Suppression list for do-not-contact; minimize PII retention with deletion workflows
- Separate demo and production data
- Audit log for verification decisions, primary-contact changes and outreach content

## Migration path from POC

1. Replace each Zustand store with repository-backed server state (React Query / server actions). Keep the store action names as the repository interface
2. Keep domain types stable (`LeadStatus`, `IcpProfile`, `ContactCandidate`, `DiscoveryJobRun`)
3. Implement real adapters behind the existing service functions
4. Move KPI/filter computations server-side as datasets grow (`computeDashboardKpis`, `filterLeadsByIcp`)
5. Preserve the 5-step workflow UX and its human-review gates
