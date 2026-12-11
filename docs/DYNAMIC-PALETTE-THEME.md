# Dynamic Palette & Theme UI Standard
## MyLife OS — Global UI Design System

**Status:** Mandatory  
**Scope:** Entire MyLife OS project  
**Applies to:** All AI Coding Agents and Developers

---

## 1. Purpose

This document defines the mandatory color, theme, typography, and visual styling standards for the entire MyLife OS application.

Every UI component and page must dynamically respond to:

- Active color palette from `PaletteProvider`
- Light mode
- Dark mode
- Existing CSS variables in `globals.css`
- Tailwind semantic design tokens

This document is the single source of truth for UI palette and theme implementation.

No UI should introduce an independent color system.

## 2. Mandatory Implementation Rules

Whenever creating, generating, modifying, redesigning, or refactoring any UI:

1. Read this entire document before implementation.
2. Inspect the existing `globals.css` and `PaletteProvider` to understand the actual project configuration.
3. Use existing semantic Tailwind classes and `--p-*` CSS variables.
4. Never assume a token exists without checking the project configuration.
5. Never hardcode colors when an existing semantic token is available.
6. Preserve existing palette switching and light/dark mode functionality.
7. Apply these rules to all UI elements, not only backgrounds and buttons.

## 3. Dynamic Palette Tokens

Use the existing project CSS variables.

| Purpose | CSS Variable |
|---|---|
| Page background | `--p-bg` |
| Card / surface | `--p-surface` |
| Subtle background | `--p-tint` |
| Primary text | `--p-ink` |
| Secondary text | `--p-muted` |
| Borders / dividers | `--p-line` |
| Brand color | `--p-brand` |
| Brand foreground | `--p-brand-foreground` |
| Soft highlight | `--p-soft` |
| Deep background | `--p-deep` |
| Decorative wave 1 | `--p-w1` |
| Decorative wave 2 | `--p-w2` |
| Decorative wave 3 | `--p-w3` |
| Income | `--p-income` |
| Expense | `--p-expense` |
| Needs | `--p-needs` |
| Wants | `--p-wants` |
| Savings | `--p-savings` |
| Warning / accent | `--p-sun` |

Use the existing Tailwind semantic classes whenever appropriate.

### Background and surfaces

- `bg-background`
- `bg-card`
- `bg-surface`
- `bg-muted`
- `bg-tint`

### Text

- `text-foreground`
- `text-card-foreground`
- `text-muted-foreground`
- `text-ink`

### Buttons and brand elements

- `bg-primary`
- `text-primary-foreground`
- `bg-secondary`
- `text-secondary-foreground`

### Borders and states

- `border-border`
- `ring-ring`
- `text-destructive`
- `bg-destructive`

Important: Use only semantic classes and CSS variables that actually exist in the project.

## 4. All UI Elements Must Be Theme-Aware

These rules apply to every visual element:

- Page backgrounds and layouts
- Cards and containers
- Headers and navigation bars
- Sidebars and menus
- Buttons and interactive controls
- Forms and input fields
- Tables and data grids
- Dropdowns and popovers
- Dialogs and modals
- Badges and status indicators
- Charts and graphs
- Progress bars
- Tooltips
- Empty states
- Loading states
- Hover states
- Active and selected states
- Disabled states
- Focus states
- SVG illustrations
- Decorative waves and gradients
- Icons and visual effects
- Borders, shadows, and overlays

No visual element should remain unintentionally tied to one specific palette.

## 5. SVG and Decorative Elements

SVG illustrations and decorative elements must also respond to the active palette.

Use:

- `var(--p-deep)`
- `var(--p-w1)`
- `var(--p-w2)`
- `var(--p-w3)`
- `var(--p-brand)`
- `var(--p-soft)`
- `var(--p-sun)`

Avoid hardcoded SVG fill and stroke colors when dynamic palette tokens are available.

Do not forget decorative backgrounds, illustrations, gradients, or chart colors.

## 6. Typography and Language Support

Use the existing project font tokens:

- `--ui-font`
- `--ui-display`
- `--ui-app`

Preserve:

- Lao language (`ລາວ`)
- English language (`EN`)
- Existing font configuration
- Existing language switching
- Responsive typography

Never replace the existing global font system with unrelated hardcoded font stacks.

## 7. Light and Dark Mode

Every component must support both light and dark modes.

Verify that:

- Text remains readable.
- Backgrounds have sufficient contrast.
- Cards and surfaces remain distinguishable.
- Borders remain visible.
- Buttons and badges remain readable.
- SVG illustrations update correctly.
- Inputs and dialogs remain accessible.
- Hover and focus states remain visible.

Do not implement a separate dark mode system inside individual components.

Always follow the existing project theme configuration.

## 8. Palette Switching

The application must support all palettes configured in `PaletteProvider`.

Examples:

- Warm Orange / Brown
- Emerald Green
- Ocean Blue

Do not assume these are the only available palettes.

When a user changes the active palette, every relevant UI element must update without requiring a page reload.

Never hardcode one palette's colors into reusable components.

## 9. Strict Global Configuration Protection

Unless explicitly authorized by the user, do not modify:

- `globals.css`
- `PaletteProvider`
- Global CSS token definitions
- Theme configuration
- Existing palette definitions

UI implementation should consume the existing design system rather than changing the design system itself.

If a required token is missing, explain the problem and ask for authorization before modifying global configuration.

## 10. Existing Functionality Protection

Visual changes must not unintentionally modify:

- Business logic
- API integrations
- Database operations
- Authentication
- Authorization
- State management
- Form validation
- Routing
- Existing application functionality

Preserve the current behavior unless the user explicitly requests functional changes.

## 11. UI Implementation Checklist

Before considering any UI task complete, verify:

- [ ] This document was read.
- [ ] Existing global theme configuration was inspected.
- [ ] Existing semantic tokens were reused.
- [ ] No unnecessary hardcoded colors were introduced.
- [ ] Backgrounds and surfaces support palette switching.
- [ ] Text and typography support palette switching.
- [ ] Buttons and interactive states support palette switching.
- [ ] Borders, shadows, and badges support palette switching.
- [ ] SVG illustrations and decorative elements support palette switching.
- [ ] Light mode was checked.
- [ ] Dark mode was checked.
- [ ] Multiple available palettes were checked.
- [ ] Lao and English support was preserved.
- [ ] Responsive behavior was preserved.
- [ ] Existing business logic and functionality were preserved.

Do not claim that visual testing was completed unless it was actually performed.

---

## FINAL STANDARD

**NO UI WITHOUT DYNAMIC PALETTE & THEME COMPLIANCE.**

Every UI implementation throughout MyLife OS must follow this document.

This is a mandatory global design system standard, not an optional recommendation.