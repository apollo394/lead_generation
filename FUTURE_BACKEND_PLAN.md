# Future Backend Plan

## Goals

Evolve the frontend-only POC into a multi-tenant production system without redesigning the product workflow.

## Proposed database entities (Supabase / PostgreSQL)

- `organizations`
- `users`
- `organization_members` (role: owner/admin/member)
- `integrations` (provider, status, encrypted credentials reference)
- `lead_sources`
- `icp_profiles`
- `icp_filters`
- `companies`
- `leads`
- `lead_qualification_records`
- `lead_verifications`
- `lead_intelligence`
- `lead_evidence`
- `lead_activities`
- `email_templates`
- `email_drafts`
- `outreach_records`
- `follow_ups`
- `suppression_list`

All tenant-owned tables should include `organization_id` and timestamps.

## Supabase approach

1. Auth via Supabase Auth (email magic link / SSO later).
2. Postgres as system of record.
3. Row Level Security keyed on `organization_id` membership.
4. Storage for attachment/export artifacts if needed.
5. Edge Functions or Route Handlers for privileged provider calls.

Frontend talks only to first-party APIs. Provider secrets never ship to the browser.

## Authentication & multi-tenancy

- Users belong to one or more organizations.
- Active organization context determines data visibility.
- Roles gate settings/integrations vs operator workflows.
- Audit activity history for verification and outreach decisions.

## Lead source integrations

Adapter pattern already established:

- PhantomBuster (optional)
- Apollo
- Google Business Profile sources
- Hunter
- Public directories / manual import

Each adapter:

1. Authenticate with vaulted credentials
2. Fetch provider payload
3. Normalize into internal `Lead` / `Company` / `Contact`
4. Persist source attribution (`source_type`, reference URL, discovered_at)

## Enrichment & AI services

- Company enrichment APIs
- Website research crawlers (respect robots/ToS)
- Funding / hiring / growth providers
- AI summarization for intelligence and draft suggestions

Requirements:

- Label evidence kind: observed vs inferred
- Persist evidence URLs and retrieval dates
- Never present illustrative POC content as verified fact in production without disclosure controls

## Email provider integration

Allowed only with explicit human approval:

- Draft generation and template management can be automated
- Sending requires a human action (and preferably a confirmation step)
- No bulk autonomous campaigns in v1
- LinkedIn remains manual (open profile links)

## Background processing

Introduce a worker (Railway / queue) for:

- Scheduled source imports
- Enrichment fan-out
- Intelligence regeneration
- Follow-up reminders
- CSV import jobs

UI should poll or subscribe to job status without blocking verification.

## Security considerations

- Encrypt provider secrets at rest
- RLS on every tenant table
- Rate-limit outbound provider calls
- Suppression list for do-not-contact
- Minimize PII retention; define deletion workflows
- Separate environments for demo vs production data
- Log access to verification notes and outreach content

## Migration path from POC

1. Replace Zustand persist with repository-backed React Query / server actions.
2. Keep domain types stable.
3. Implement real adapters behind existing interfaces.
4. Move KPI/filter computations server-side as datasets grow.
5. Preserve the three-screen workflow UX.
