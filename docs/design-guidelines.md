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

- Below **1024px** the UI stays **app-like**: bottom tab dock, sheets for filters/settings, Más menu
- From **1024px**: sticky top nav with brand + pill tabs on elevated solid surface
- Active tab: soft primary pill + hairline ring; hover wash on inactive
- Toolbar actions grouped in a muted segmented rail (locale / currency / theme)
- **Same content width** as pages: `--layout-shell-max` + `--layout-page-padding-x`
- Home uses a two-column dashboard (summary | balance panel) from `640px+` content breakpoints
- Period filter is a horizontal strip in scroll content on desktop (sheet on app widths)
- Shared heights: `--layout-header-height`, `--layout-control-height`, `--layout-row-height`, `--layout-card-padding`

## Layout

Mobile-first, then enhance with `min-width` only (no `max-width` layout forks):

1. Single column + bottom dock on phone
2. Multi-column / open disclosures from `640px`
3. Wider content rail + **desktop web shell** (top nav) from `1024px`
4. Extra-wide content from `1280px` / `1536px`

### Alignment convention

- Use `.page-container` or `.layout-inline` — do not invent ad-hoc `max-width` + padding
- Card grids: stretch peers (`height: 100%` / `align-items: stretch`)
- List rows: `min-height: var(--layout-row-height)`

### Header / period sticky rules

- **Mobile:** no sticky page header (native app shell); titles live in scroll content with the period filter
- **Mobile tab bar:** full-bleed solid dock (Safari-safe; no floating `position: fixed` inset). Height `--layout-tab-dock-height` + safe-area. Five primary tabs (Home / Income / Expenses / Loans / Más); Análisis and Salario live under Más. Desktop keeps the full top nav.
- **Mobile filters:** compact filter button opens a bottom sheet (period) on finance tabs (not Home — hubs are portfolio); desktop keeps the inline panel
- **Currency:** mobile Settings sheet; desktop toolbar toggle
- **Home first viewport:** income/expense + budget pulse first; no period control; debt hubs and accounts collapse behind disclosures on phone (expanded from `640px`)
- Appearance (Claro/Oscuro) + language: mobile opens Settings from a footer row → bottom sheet modal; desktop uses toolbar toggles
- Do not put `PeriodFilterBar` inside `ion-header`
- Chips (currency, place, theme/locale): prefer segmented track (muted rail + elevated active pill); currency chips use short labels (`→CRC` / `→USD`) and ≥40px height

## Color system

Source of truth: `frontend/src/styles/tokens/colors.css`.

- **Primary** — deep ocean ink `#0A3D52`
- **Accent** — restrained teal `#0F766E`
- **Background** — cool mist `#F4F6F7` (desktop glow only ≥1024)
- **Income / expense / loan** — muted bank-grade semantics (no candy / hot coral)

Light mode is the default product look. Dark tokens exist for preference / `.dark`.

### Avoid

- Purple / indigo “AI default” themes
- Cream + terracotta editorial look
- Bright mint / neon accents
- Heavy multi-layer neon glows
- Hardcoded hex in Vue components

## Typography

- **UI + money:** Sora (`--font-family-ui`) — distinctive, not Inter/Roboto
- **Amounts:** `.font-mono-amount` = Sora + tabular nums (never monospace next to ₡)
- **Kickers:** uppercase + `--letter-spacing-wide`; titles use `--letter-spacing-tight`
- **Scale:** `xs` 12 · `sm` 14 · `base` 16 · `lg` 20 · `xl` 24 · `2xl` 32 · `3xl` 40
- **Roles:** `--font-size-kicker` / `--font-size-meta` / `--font-size-body` / `--font-size-amount-*`
- Do not hardcode `px` font sizes — use tokens
- Load only Sora 400–700 (`frontend/index.html`)
## Components

| Pattern | Guidance |
|---------|----------|
| Cards | Elevated surface, hairline border, optional 1–2px accent edge; no heavy shadows |
| Lists | Grouped elevated card; rows transparent with hover/active wash |
| Empty | Icon in soft primary pill + short message |
| Chips | Soft token tags; phone rows stay minimal |
| Sheets | Shared `sheet-modal` chrome; flat body (no nested card) |
| Nav | App dock &lt;1024 (color-only active); top pills ≥1024 |
| Motion | Subtle press scale; honor `prefers-reduced-motion` |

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
