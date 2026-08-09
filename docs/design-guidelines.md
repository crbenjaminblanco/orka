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
- **Same content width** as pages: `--layout-shell-max` + `--layout-page-padding-x` (header padding matches `.page-container`)
- Home uses a two-column dashboard (summary | balance panel)
- Period filter is a horizontal strip in scroll content (not sticky)
- Shared heights: `--layout-header-height`, `--layout-control-height`, `--layout-row-height`, `--layout-card-padding`

## Layout

Mobile-first, then adapt:

1. Single column on phone
2. Multi-column from `640px`
3. Full-width web shell + **sticky top nav only** from `1024px`

### Alignment convention

- Use `.page-container` or `.layout-inline` — do not invent ad-hoc `max-width` + padding
- Card grids: stretch peers (`height: 100%` / `align-items: stretch`)
- List rows: `min-height: var(--layout-row-height)`

### Header / period sticky rules

- **Mobile:** no sticky page header (native app shell); titles live in scroll content with the period filter
- **Mobile tab bar:** floating glass dock (`--layout-tab-dock-height`), inset from edges — not a full-bleed bar. Five primary tabs (Home / Income / Expenses / Loans / Más); Análisis and Salario live under Más. Desktop keeps the full top nav.
- **Mobile filters:** compact filter button opens a bottom sheet (period) on Home and finance tabs; desktop keeps the inline panel
- **Currency:** mobile Settings sheet; desktop toolbar toggle
- **Home first viewport:** income/expense + budget pulse first; debt hubs and accounts collapse behind disclosures on phone (expanded from `640px`)
- Appearance (Claro/Oscuro) + language: mobile opens Settings from a footer row → bottom sheet modal; desktop uses toolbar toggles
- Do not put `PeriodFilterBar` inside `ion-header`
- Chips (currency, place, theme/locale): prefer segmented track (muted rail + elevated active pill); currency chips use short labels (`→CRC` / `→USD`) and ≥40px height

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
- **Money:** Sora tabular + class `.font-mono-amount` (IBM Plex Mono available via `--font-family-mono`)
- **Scale:** `xs` 12 · `sm` 14 · `base` 16 · `lg` 20 · `xl` 24 · `2xl` 32 · `3xl` 40 (`frontend/src/styles/tokens/typography.css`)
- **Roles:** prefer `--font-size-kicker` (eyebrows), `--font-size-meta` (labels/secondary), `--font-size-body`, `--font-size-amount-tile|card|hero` for money
- Do not hardcode `px` font sizes in components — use tokens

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
