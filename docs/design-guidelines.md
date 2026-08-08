# Orka — Design Guidelines

Visual and UI conventions for the Orka finance app. Cursor rules under `.cursor/rules/` enforce the same ideas while coding.

## Brand

**Orka** is a whale. The mark is an **original** geometric whale glyph with a transparent background (mobile app style).

| Asset | Path |
|-------|------|
| SVG glyph (transparent) | `frontend/public/favicon.svg` |
| App icon (PNG) | `frontend/public/orka-icon.png` |
| Apple touch icon | `frontend/public/apple-touch-icon.png` |
| Vue wordmark | `frontend/src/components/ui/BrandMark.vue` |

The SVG mark has **no background tile** — it is a mobile-style transparent glyph. Do not wrap it in a colored square in the UI.

## Desktop shell (`≥1024px`)

- Top sticky nav with brand + pill tab buttons
- Home uses a two-column dashboard (summary | balance panel)
- Period filter becomes a horizontal control strip
- Lists use a content rail (`--layout-content-rail`) and larger radius

## Color system

Source of truth: `frontend/src/styles/tokens/colors.css`.

- **Primary** — deep ocean `#0B4F6C`
- **Accent** — teal `#14B8A6`
- **Background** — mist teal `#F3F8F7` with soft radial washes
- **Income** — seafoam teal; **Expense** — coral rose; **Loan** — ocean blue (not purple)

Light mode is the default product look. Dark tokens exist for preference / `.dark`.

### Avoid

- Purple / indigo “AI default” themes
- Cream + terracotta editorial look
- Heavy multi-layer neon glows
- Hardcoded hex in Vue components

## Typography

- **UI:** Sora (`--font-family-ui`)
- **Money:** IBM Plex Mono + class `.font-mono-amount`

## Layout

Mobile-first, then adapt:

1. Single column on phone
2. Multi-column from `640px`
3. Full-width web shell + **sticky top nav only** from `1024px`

### Header / period sticky rules

- **Mobile:** `PageToolbar` (title) sticks; `PagePeriodFilter` scrolls with content
- **Desktop:** only the top tab bar sticks (brand + tabs + actions); page title + period live in scroll content — never sticky under the nav
- Do not put `PeriodFilterBar` inside `ion-header`

Shared padding: `--layout-page-padding-x`. Use `.page-container` on page bodies.

## Components

| Pattern | Guidance |
|---------|----------|
| Cards | `--radius-lg`, light border + `--shadow-sm`; optional 1–2px accent edge |
| Lists | Grouped elevated card; rows transparent with hover/active wash |
| Empty | Icon in soft primary pill + short message |
| Chips | Token tag colors; prefer soft backgrounds over solid pills |
| Motion | Rise / fade / subtle hover lift; honor `prefers-reduced-motion` |

Cards are for interactive or summary containers. Do not wrap every text block in a card.

## Cursor rules

| Rule | Purpose |
|------|---------|
| `brand-visual-identity.mdc` | Brand, palette, assets |
| `styling-bem-tailwind.mdc` | Tokens, BEM, breakpoints |
| `vue-architecture.mdc` | Vue structure |
| `i18n-conventions.mdc` | Strings |
| `json-data-schema.mdc` | Data files |
| `project-overview.mdc` | Monorepo map |

## Checklist for UI PRs

- [ ] Tokens only (no raw brand colors in scoped CSS)
- [ ] Mobile base styles; `min-width` enhancements
- [ ] Touch targets ≥ 40px
- [ ] BrandMark / favicon consistent
- [ ] Amounts mono + tabular nums
- [ ] Reduced-motion safe
