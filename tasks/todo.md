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
