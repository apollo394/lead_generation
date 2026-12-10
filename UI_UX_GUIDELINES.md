# UI / UX Guidelines — SimpliCreative Lead Intelligence

## Design direction

Premium light SaaS inspired by Linear, Attio and Clay: clean, data-rich, restrained. It should feel like a focused intelligence workflow, not a generic CRM.

The product is **human-controlled**. The platform never sends emails or contacts anyone. Every discovery job, import and contact suggestion lands in a human review step, and the UI should make that obvious (copy such as "Nothing is sent", "Review in Verification").

The five steps, in order: **Dashboard → ICP Builder → Lead Verification → Qualified Leads → Outreach**.

## Visual tokens

### Color

- Canvas background: `#F6F6F4`; surface / card: `#FFFFFF`
- Foreground `#18181B`, muted `#71717A`, border `#E4E4E7`
- Accent: `#0F766E` (teal). Primary actions use teal; `Button variant="success"` is the teal CTA
- Status colors: emerald = verified/valid, amber = pending/needs attention, rose = rejected/invalid, sky = in review, indigo = in outreach, violet = suggestion

Avoid purple-on-white AI tropes, heavy gradients, glassmorphism and multi-accent chaos.

### Typography

- UI / body: DM Sans; occasional display emphasis: Fraunces (company research header)
- Prefer `text-sm` / `text-xs` for operational UI

### Surfaces

- `.bento-tile`: white card, hairline border, 1rem radius, subtle shadow, on the soft canvas
- Prefer borders over elevation; consistent 4/8 rhythm
- Scrollbars are hidden (`.scrollbar-none`) but scrolling works
- Sticky bars sit in **opaque canvas-coloured wrappers** so scrolled content never shows behind them

## Page header pattern

Every page uses `PageHeader` (`components/shared/page-header.tsx`):

- Large teal title with the description beside it, thin rule underneath, no card
- Optional `aside` on the right (a `CountPill`, action buttons). The header wraps, so nothing overlaps at 390px

## Sidebar

- Group "Workflow": Dashboard, ICP Builder, Lead Verification, Qualified Leads, Outreach Workspace, with live count badges (pending verification, qualified needing a contact, outreach needing action)
- Group "System": Settings
- Collapsed sidebar expands on hover and stays open until the collapse button is clicked. Below 1024px it is forced icon-only so content keeps its width
- The logo links to `/dashboard`

## Responsive rules

- Verified at 390 / 768 / 1024 / 1440 / 1920px: no horizontal overflow outside intentional scroll containers
- Use **container queries** (`@container` + `@2xl`, `@4xl`, `@7xl`) for layouts that sit next to a variable-width sidebar; use viewport breakpoints only for page-level splits
- Grids that must never overflow use `grid-cols-[repeat(auto-fit,minmax(Npx,1fr))]` and `min-w-0` on children
- Long text truncates with a `title` tooltip; numbers use `clamp()` sizing and `tabular-nums`
- Tables sit in an `overflow-x-auto` wrapper with a `min-w`
- Dialogs are viewport-safe (`w-[calc(100vw-2rem)]`, `max-h`, internal scroll)

## Component standards

- Status badges use shared label maps (`src/lib/labels.ts`): `LeadStatusBadge`, `VerificationBadge`, `OutreachBadge`
- Tables support search, sort, pagination and a helpful empty state
- Dialog forms are **mounted only while open** so state resets without effects
- Destructive or irreversible actions (delete section/schedule/contact, reset data) use `ConfirmDialog`
- Dropdowns use the custom `SelectMenu`; never a native `<select>`
- Evidence and intelligence are labelled `observed` / `inferred` / `illustrative`
- Toasts (`useToastStore.push`) confirm cross-page handoffs and link to the next step
- Focus rings stay visible on every control

## Screen notes

### Dashboard
- KPIs and charts only: Discovered, Pending verification, Verified, Contacts identified, Ready for outreach
- No tables, no ICP builder. KPI numbers and chart labels must not overflow at any width

### ICP Builder
- Sections are user-defined (add, rename, collapse, delete); filters are added from the catalog or fully custom, with custom options per filter
- "Est. results" stays visible at the top
- Below the builder: tabs for **Manual job** and **Cron job**, then Run history
- Copy must say discovered leads go to Verification as pending

### Lead Verification
- Two panes: queue (status + source filters, search) and detail (research, checklist, notes, decision)
- Review starts when a human first works the checklist, not when a lead is merely viewed
- Approve shows a toast and moves the lead to Qualified; it does not navigate away
- "Upload leads" opens a 4-step wizard (Upload → Map columns → Review → Done)

### Qualified Leads
- Left: table (company, score, contacts, primary contact, status, view). Right: contact panel
- Candidate cards are radio-like; "Suggested" is a hint only, the human chooses
- A candidate without email cannot be primary unless explicitly marked "LinkedIn only"
- "Move to outreach" is disabled until a primary exists and states that nothing is sent

### Outreach Workspace
- Never imply autonomous sending. Primary actions: save draft, copy, open LinkedIn/website, **mark as sent manually**
- Recipient, greeting and "Copy contact" always come from the primary contact; "Change contact" returns to Qualified
- Follow-up quick picks come from the cadence set in Settings

### Settings
- Channels (Email, LinkedIn enabled; Phone, WhatsApp "Coming soon"), follow-up configuration, discovery provider cards with links to the ICP cron section
