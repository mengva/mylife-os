# Accessibility and small screens

**Status:** Mandatory for new and changed UI, except where a line says Planned or Known Issue.
Compared with the code on 2026-12-29.
**Applies to:** everything a user sees in `apps/mylife-os-web` and `packages/ui`.

Colors are in `docs/ui/DYNAMIC-PALETTE-THEME.md`. Folders and shared components are in `docs/architecture/FRONTEND-STRUCTURE.md`.

**Goal (Planned, not reached):** WCAG 2.2, level AA. The app does not meet it today: section 9.
Do not say that the app or a page meets it.

---

## 1. Use what exists

These already do most of the work. Do not build your own.

| Need | Use |
|---|---|
| Button, input, select, dialog, menu, table | `packages/ui/src/components` |
| Label, field, hint and error | `FormField` |
| Question before deleting | `confirm-dialog.tsx` |
| Loading, nothing found, could not load, page broke | `Loading`, `EmptyState`, `LoadError`, `SectionError` |
| Title of a page | `PageHeader` |
| Short message after an action | `runWithToast` |

---

## 2. Structure

- An action is a `<button type="button">`, and a way to another page is a `<Link>`. Never a `<div>` with `onClick`:
  there is none today.
- Each page has one title in `<h1>`, then `<h2>` and `<h3>` in order. Choose the level by meaning, not by size.
- The page is already inside `<main>`. Do not add another one. The name of the page in the top bar is no heading.
- Things of the same kind are a list (`<ul>`), and rows with columns are a table.

---

## 3. Names

Every control has a name that a screen reader can say, in the four languages.

- A button with only an icon has `aria-label={t("...")}`, and the icon has `aria-hidden`.
- A field has a `<Label htmlFor>`. A placeholder is not a label.
- An image that says something has `alt`. An image that only decorates, or repeats the text beside it, has `alt=""`.
- Many equal buttons in a list say which one: "Delete Coffee", not "Delete".
- Never write a name in English in the code. It comes from `locales/<locale>/`, like every other text.
- The page has the right `lang` already. Do not change it.

---

## 4. Keyboard

- Everything works with Tab, Shift+Tab, Enter, Space and Escape, in the order that is seen.
- The focus can always be seen. When you remove the outline, add `focus-visible:ring-2 focus-visible:ring-ring`, or the
  same as the controls in `packages/ui`.
- A dialog takes the focus, keeps it, closes with Escape and gives the focus back. The shared dialogs do this.
- The first Tab reaches "Skip to content" (`skip-link.tsx`), which leads past the menu.
- The menu on a phone is a dialog (`mobile-menu.tsx`): everything else is `inert` while it is open.
- `autoFocus` only in a dialog or a step that asks for one thing.
- Do not use a `tabIndex` above 0.
- What appears on hover also appears on focus, and can be reached on a phone, which has no hover.

---

## 5. Messages

| What | How |
|---|---|
| Error of a field or an action | `role="alert"` |
| Progress or a quiet result | `role="status"` |
| Field with an error | `aria-invalid`, and the message linked with `aria-describedby` |
| A switch or filter that is on | `aria-pressed`, or `aria-current` for a place in a menu |
| Something that opens | `aria-expanded` |

`FormField` links its error or hint to the control inside it, and marks that control as wrong while there is an error.
The control must be a direct child with the same `id`. When it is deeper inside, set `aria-invalid` and
`aria-describedby={fieldMessageId(id)}` on it yourself, as `folder-select.tsx` does. A field without `FormField` needs both too.

**Color is never the only sign.** Add a word, an icon or a sign. `MoneyText` writes + and − as well as a color.

---

## 6. Contrast

| What | At least |
|---|---|
| Normal text | 4.5 : 1 |
| Large text (24 px, or 19 px and bold), icons, borders of fields | 3 : 1 |

Safe in every palette and both modes: `text-foreground`, and the colored texts `text-primary`, `text-brand`,
`text-destructive`, `text-income`, `text-expense`, `text-needs`, `text-wants`, `text-savings`, `text-health` and
`text-accent-2`. They can be read on the page, a card, `bg-tint`, `bg-brand-soft` and a pale form of the same color, such as
`bg-income/15`. `theme/palettes.test.ts` checks this for every palette. Not on a surface that is dark in both modes:
`docs/ui/DYNAMIC-PALETTE-THEME.md`, section 3.

White on the brand color (`bg-primary text-primary-foreground`) is safe too, but only just. Do not make it fainter, for
example with `/85` or `opacity-75`. Under the mouse such a button gets darker, as in `button.tsx`, never paler or brighter.
`text-muted-foreground`, for less important text, is safe on the page, a card and `bg-tint`. On `bg-brand-soft` use
`text-foreground`, also when the ground changes only under the mouse: a row takes `HIGHLIGHT_ON_HOVER`, or `HIGHLIGHTED` when
it is chosen, from `components/common/highlight.ts`. `text-contrast.spec.ts` checks some pages, buttons and highlighted rows.

---

## 7. Movement

- Respect `prefers-reduced-motion`. `globals.css` shortens transitions, but **not** animations: a new animation needs
  `motion-reduce:animate-none`, or a check with `matchMedia` as in `greeting-fireworks.tsx`.
- Nothing blinks more than three times a second.
- Something that closes by itself also has a button to close it.

---

## 8. Small screens

Write the phone first, then add `sm:` (640 px), `md:` (768 px), `lg:` (1024 px) and `xl:` (1280 px). The menu at the side
is always open from `md:`.

- Every page works at **375 px** without scrolling to the side. `pages.spec.ts` checks this for every page a member or
  a guest sees, in four languages. The pages of administrators are not in it.
- A wide table or a row of filters scrolls in its own box (`overflow-x-auto`), never the page.
- Lao and Thai have no spaces between words, and English is often longer than Chinese. Do not give text a fixed width. Use
  `min-w-0` with `truncate`, or `wrap-anywhere`. Do not cut off an amount of money.
- Something to press is at least **24 px**, and a main action on a phone about **40 px**, like the buttons in the top bar.
- Text in a field is 16 px on a phone (`text-base md:text-sm`). With less, the iPhone zooms in.
- For full height use `dvh` or `svh`, not `100vh`: the bar of the browser would cover the end.
- At the edge of the screen, keep `env(safe-area-inset-bottom)` free, and `--player-height` when the music plays.
- Never forbid zooming.

---

## 9. Known issues (do not copy, do not fix without approval)

Checked on 2026-12-29. Changing a color of a palette always needs approval.

### Contrast, calculated from `theme/palettes.ts`

| Pair | Light | Dark | Needs |
|---|---|---|---|
| `text-muted-foreground` on `bg-brand-soft` (do not combine them, section 6) | teal 4.6, others 4.08 to 4.38 | 4.45 and more | 4.5 |
| Bar or dot of wants, sun and the second accent on a card | 1.86 to 2.14 | 7.08 and more | 3 |
| Bar or dot of the brand color on a card | 4.58 and more | ocean and indigo 2.74, others 3.30 and more | 3 |
| Bar or dot of needs on a card | 3.72 and more | teal 2.87, others 3.02 and more | 3 |
| Border of a field on a card | 1.27 to 1.32 | 1.26 to 1.40 | 3 |

`terra` is the palette a new user sees. Colored text was too weak until 2026-12-30 and has colors of its own now.

### Other

- **Names in English only:** in parts of `packages/ui` that the app does not use yet (sheet, sidebar, pagination, breadcrumb,
  spinner, toast), and in `theme-switch.tsx`, which nothing uses. Translate them before you use one.
- **No link to skip the menu** for guests. The landing page and the sign-in pages have only a few links before the content.
- **No automatic check** apart from contrast, names, the keyboard and form errors in some browser tests. No tool looks for other
  accessibility problems.
- **Unverified:** nobody has tested the app with a screen reader (VoiceOver, TalkBack), with 200 % zoom, or with the
  keyboard alone.

---

## 10. How to check

1. Use the page with the keyboard only.
2. Look at 375 px, 768 px and a wide window.
3. Look at Lao and at the language with the longest text.
4. Look at light and dark, and at two palettes.
5. Run `bun run e2e` for a new or changed page.

Say in the report which of these you did. A tool or a test does not prove that a page is accessible.

---

## 11. Checklist

- [ ] Real buttons, links, labels and headings.
- [ ] Every icon button has a translated name.
- [ ] It works with the keyboard, and the focus can be seen.
- [ ] Errors use `role="alert"` and are linked to the field.
- [ ] Color is not the only sign, and small text uses a color with enough contrast.
- [ ] New animations stop with `prefers-reduced-motion`.
- [ ] It works at 375 px in four languages.
