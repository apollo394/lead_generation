# UI / UX Guidelines — SimpliCreative Lead Intelligence

## Design direction

Premium light SaaS inspired by Linear, Attio, and Clay — clean, data-rich, restrained.

This is not a generic CRM dashboard aesthetic. The product should feel like a focused intelligence workflow:

1. Discover relevant prospects
2. Verify with evidence
3. Prepare human outreach

## Visual tokens

### Color

- Background: `#F7F7F5`
- Surface / card: `#FFFFFF`
- Foreground: `#18181B`
- Muted text: `#71717A`
- Border: `#E4E4E7`
- Accent: `#0F766E` (teal)
- Status colors:
  - Success / verified: emerald
  - Warning / pending: amber
  - Danger / rejected: rose
  - Info / in review: sky

Avoid purple-on-white AI dashboard tropes, heavy gradients, glassmorphism, and multi-accent chaos.

### Typography

- UI / body: DM Sans
- Occasional display emphasis: Fraunces (company research header)
- Strong hierarchy, compact denseness over excessive whitespace
- Prefer `text-sm` / `text-xs` for operational UI

### Spacing & surfaces

- Page padding: `px-6 py-4/5`
- Cards: `rounded-xl`, hairline border, subtle shadow
- Prefer borders over heavy elevation
- Consistent 4/8 spacing rhythm

## Component standards

- Status badges always use shared label maps (`src/lib/labels.ts`)
- Tables should support search, sort, pagination, and empty states
- Drawers/dialogs for secondary tasks; primary workflow stays on-page
- Evidence and intelligence must label `observed` / `inferred` / `illustrative`
- Destructive actions require confirmation when irreversible in spirit (reject)

## Interaction & animation

- Prioritize responsiveness and clarity
- Subtle transitions for hover, panel changes, and status feedback
- Avoid animation that delays verification work
- Keyboard focus rings must remain visible (`focus-visible` ring on controls)

## Screen-specific notes

### Qualified Leads

- KPI strip first, then charts, then ICP builder, then table
- ICP filters are flexible, not mandatory
- Estimated result count should stay visible

### Lead Verification (priority)

- Three-panel desktop layout: queue / profile / actions+intelligence
- Prev/next navigation without losing checklist/notes
- Checklist + approve/reject dominate the decision moment
- Intelligence is actionable, not decorative

### Outreach Workspace

- Never imply autonomous email sending
- Primary actions: save draft, copy, open LinkedIn/website, mark sent manually
- Follow-ups and responses are first-class

## Responsive behavior

- Desktop-first (verification is information-heavy)
- Tablet: panels stack vertically while remaining usable
- Mobile: preserve workflow access; expect sequential scrolling rather than dense triple-pane use
