# SimpliCreative Lead Generation POC — Progress Summary

A frontend-only proof of concept for a human-controlled lead generation platform. It uses mock data and persists state in `localStorage`. No emails are sent automatically.

**Stack:** Next.js 16 (App Router, Turbopack), React 19, Tailwind 4, Zustand (`persist`), TanStack Table v8, Recharts, Radix Dialog, lucide-react.

---

## 1. Product scope (built)

| Screen | Route | Purpose |
| --- | --- | --- |
| Qualified Leads | `/leads` | Discovery: KPIs, charts, ICP builder, leads table |
| Lead Verification | `/verification` | Human review of research and approve / reject / needs-info |
| Outreach Workspace | `/outreach` | Draft, copy, preview, follow-ups, response tracking |
| Settings & Integrations | `/settings` | Integration and configuration placeholders |

Supporting pieces: mock data adapters and services, typed domain models, CSV export, and docs (`ARCHITECTURE.md`, `UI_UX_GUIDELINES.md`, `FUTURE_BACKEND_PLAN.md`).

---

## 2. Design system

- **Bento UI theme:** `.bento-tile` cards (hairline border, 1rem radius, white card, subtle shadow) on a soft canvas (`--background: #f6f6f4`). Defined in `@layer components` so Tailwind utilities can override it.
- **Palette:** teal as the primary accent, with semantic colors for status badges, KPIs and warnings.
- **Hidden scrollbars:** the `.scrollbar-none` utility hides scrollbars while scrolling still works.
- **Sticky layering:** sticky bars sit in opaque canvas-colored wrappers so scrolled content never shows behind them.

---

## 3. Global shell and sidebar

- App shell: `p-3 gap-3` bento layout (`app-shell.tsx`).
- Sidebar (`app-sidebar.tsx`):
  - Colored, larger icons and live count badges.
  - **Collapsed:** hovering expands it, and it stays expanded when the cursor leaves. It collapses only when you click the collapse button. The button shows only when expanded.
  - Expanded width is 288px, with no truncated labels.
  - The active item has a subtle teal background and no dark left border.
- Profile area:
  - Name and full email are visible at the bottom-left.
  - Clicking opens a profile dialog (`profile-dialog.tsx`) with name, email, workspace, access, and Edit account / Sign out.
  - Signed-out users get a login dialog (`login-dialog.tsx`).
  - State is held in `auth-store.ts` and `ui-store.ts`.

---

## 4. Page headers (all pages)

- Large green (teal-700) title with the description beside it.
- The "Step N · …" labels were removed.
- The card background was removed, and the header now sits on the canvas with a thin horizontal rule beneath it.
- The count pill on the right ("Showing X of Y leads for active ICP", "N in current queue") is vertically centered.
- Applied to Qualified Leads, Lead Verification, Outreach Workspace and Settings.

---

## 5. Qualified Leads

- **KPI cards:** icon-led, in bento style.
- **Charts** (`lead-charts.tsx`):
  - Content-weighted column widths, so Top Industries gets more width and Leads by Source gets less.
  - Industry labels stay on a single line, with a clear gap before the bars.
  - The Leads by Source donut is larger and centered, with the legend split (Hunter, Google Business, PhantomBuster on the left; Apollo, Public Directory, Manual on the right).
- **ICP builder** (`icp-builder.tsx`):
  - Categories sit on the left, then a vertical divider, then the selected options in a single horizontal line.
  - Category headings are bold, uppercase and prominent.
- Leads table with filters and CSV export.

---

## 6. Lead Verification

- **Two-pane layout:** a 340px queue on the left and a scrolling detail pane on the right.
- **Queue** (`verification-queue.tsx`):
  - Names, contacts and locations are no longer truncated and wrap if needed.
  - Thin dividers sit between leads.
  - The selected card has a strong teal outline, tinted background and soft shadow, with no left bar.
  - Status filter uses a custom `SelectMenu`.
- **Detail pane:**
  - A sticky lead title bar with an opaque canvas-colored wrapper.
  - Company research is split into bento cards: Company snapshot (bullets), Key contact, Services & challenges, Relevant website pages, and Technology signals.
  - A sticky "Manual verification" actions section, including:
    - ICP match.
    - A checklist with required items highlighted.
    - A jump-link message.
    - A notes field with a mic button (UI only).
    - Compact, centered Approve, Reject and Needs more info buttons.
- The status label "In review" was renamed to **Manual Verification**.

---

## 7. Outreach Workspace

- Five KPI cards with icons and hints.
- **Layout:**
  - A narrower tabular list of verified leads on the left (about 43% of the width), with Company, Contact, Outreach status, Next follow-up and an Open button.
  - A wider right pane (about 57%) for the email and follow-up work.
- **Right pane** (`email-composer.tsx`):
  - A sticky teal lead bar showing the company, contact and outreach status.
  - A prominent draft card with a teal outline, a mail icon, and a taller email body.
  - A template selector and an AI suggestion context block.
  - One button row: Draft and Regenerate with AI on the left, Copy email and Preview on the right.
  - A Preview dialog with To, Subject and an editable email body, plus Copy email, Save draft and Done.
  - Manual outreach actions, Follow-up scheduling, Record response, and Activity history.

---

## 8. Deployment readiness (Railway)

- Node version pinned via `engines` (`>=20.9.0`).
- Build tooling (`tailwindcss`, `@tailwindcss/turbopack`, `typescript`, `@types/*`) moved into `dependencies` so production installs build correctly.
- `package-lock.json` regenerated, and `npm ci` and `npm run build` verified.

---

## 9. Notes and open items

- All UI changes were typechecked (`npx tsc --noEmit`). Hover-expand on the sidebar and several recent visual tweaks have not been verified visually by me.
- **Uncommitted work:** new files such as `login-dialog.tsx`, `profile-dialog.tsx`, `select-menu.tsx`, `auth-store.ts` and `ui-store.ts` still need to be committed and pushed before a Railway deploy.
- The sticky lead bars on the Verification and Outreach right panes still carry a teal accent. Say so if you want them flattened like the queue card.
- This is a POC: no backend, no real email sending, mock integrations only. See `FUTURE_BACKEND_PLAN.md` for the path to production.
