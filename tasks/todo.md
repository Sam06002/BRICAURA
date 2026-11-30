# FormSheet migration plan

Status **Implemented and verified**.

- [x] **Migrate all seven centered form dialogs.** Cover create and edit for properties, tenants, and owners, plus **Create visit** in `components/matching-view.tsx`. Check the dashboard New menu, list buttons, detail pages, and the owner list’s Edit action. Route the property and tenant workspace drawer’s Edit action through the same form sheet, with a single active focus trap. On return, restore the record detail view and focus to Edit. Workspace search and inline follow-up controls fall outside this migration.
- [x] **Build the shared sheet.** Add the shadcn Sheet primitive in `components/ui/sheet.tsx` using the project’s Base UI configuration. Build `components/form-sheet.tsx` on it. At 768px and above, slide in from the right at 560px wide and full height. Below 768px, slide up from the bottom and fill the viewport. Keep the title and accessible Close button in a sticky header, the fields in a scrollable body, and the actions in a sticky footer. Keep all footer actions reachable at narrow widths.
- [x] **Standardize the form layout.** Give the body 24px padding and sections 24px spacing. Use a single column throughout, pairing only rent/deposit and min/max budget on desktop. Stack those pairs on mobile. Put concise, nonwrapping 13px labels above controls. Use “Phone” for phone fields and move WhatsApp guidance and longer instructions into muted 12px help text associated with the input.
- [x] **Handle dismissal and keyboard access centrally.** Focus the first editable control when the sheet opens and restore focus to the opener when it closes. Route Cancel, Close, Escape, and backdrop dismissal through the same dirty check. Compare against the values at opening, including separately managed selects, amenities, property types, and locations. Reverting all changes should clear the guard. Declining discard should retain the draft and focus. Cmd/Ctrl+Enter should invoke the primary Save through normal form validation and submit only once.
- [x] **Connect the footer to the existing submit handlers.** Provide Cancel and primary Save on every form. On create forms also provide Save & add another. For a new property, tenant, or owner, a successful repeat save should run the existing success callback, keep the sheet open, reset all fields to their create defaults, clear dirty state, and refocus the first field. For Create visit, the current action stores one date per tenant. After a successful repeat save, return focus to the match list so the user can choose the next tenant/property. Preserve entered values and surface errors on failure. Keep validation rules, submitted payloads, business logic, and server actions intact.
- [x] **Verify through the real entry points.** Update Playwright’s submit selectors to distinguish Save from Save & add another. Cover all seven forms, including workspace edit and return, ordinary save, repeat create, validation failure, dirty and clean dismissal, keyboard save, autofocus, and focus restoration. Check widths immediately below and at 768px, plus a narrow phone viewport. Scroll a long property form to verify fixed header/footer visibility, paired-field stacking, label fit, and lack of horizontal overflow. Audit remaining Dialog uses, check the diff for server-action changes, and run lint, typecheck, regression tests, browser tests, and the production build.

## Verification results

- All seven create/edit flows use `FormSheet`. The dashboard New menu, list actions, record drawers, detail pages, and match list were exercised in Brave with a disposable in-memory Supabase fixture.
- At 320px and 767px the sheet filled the viewport. At 768px and 1440px it measured 560px and aligned with the right edge. The long property form kept its header and footer visible during scrolling.
- Lint, TypeScript, nine regression tests, five Playwright tests, and the Node.js 22 production build passed. The diff contains no server-action or validation-schema changes.

---

# BRICAURA design system plan

Status **Implemented and verified**.

## 1. Fix and verify Geist Sans

- Keep Geist Sans loaded through `next/font`. In `app/globals.css`, replace the self-referencing `--font-sans` alias with `--font-geist-sans` and a system sans fallback. Apply the resolved font to `body` in `app/layout.tsx` and make form controls inherit it.
- In the browser, wait for `document.fonts.ready`, confirm the Geist font face loaded, and inspect computed typography on body text, a form control, and a table cell.

## 2. Define Tailwind v4 tokens

- Use zinc neutrals with `#FAFAFA` page background, `#FFFFFF` surfaces, `#E4E4E7` borders, `#18181B` text, and `#71717A` muted text. Check that muted and regular text reach WCAG AA on their actual surfaces.
- Use muted indigo `#4F46A5` for primary buttons, active navigation, and links. Use neutral styling for secondary actions and keyboard focus. Give status badges low-saturation green, amber, red, and gray variants with visible labels and accessible contrast.
- Set 14px base text, 13px table text, and 1.4 line-height. Use a 4px spacing unit, 24px page padding, 16px card padding, and 6px corners for buttons, inputs, cards, and related controls. Use 1px borders with no default shadows.

## 3. Apply the system across the app

- Update shared primitives first so forms, buttons, cards, tables, menus, tabs, dialogs, and badges inherit the tokens.
- Migrate the public, authentication, dashboard, CRM, and matchmaker screens to the common tokens. Remove decorative icon chips, sparkle icons, gradients, glows, and `rounded-xl` or larger radius classes. Keep icons that identify an action or convey information.
- Preserve routes, workflows, form behavior, and keyboard access.

## 4. Verify before reporting completion

- Search app and component sources for prohibited styling and check remaining accent and status color uses.
- Verify public and signed-in screens on desktop and mobile, including computed font, sizes, radius, spacing, contrast, focus visibility, and table overflow.
- Run lint, TypeScript, tests, and the production build. Report any browser checks blocked by unavailable test credentials.

## Verification

- Brave loaded Geist Sans on the body and form controls. Computed styles matched 14px body text, 13px table text, 1.4 line-height, 6px corners, 1px borders, and the approved padding.
- Public and signed-in routes fit at 390px and 1440px. Escape closed the owner dialog and restored focus to its trigger.
- Muted text measured 4.63:1 on the page background, 4.83:1 on white, and 4.56:1 on the muted surface. Badge text and primary button text also met WCAG AA.
- Lint, TypeScript, seven regression tests, and the Node.js 22 production build passed. The built sign-in page returned HTTP 200 locally.
