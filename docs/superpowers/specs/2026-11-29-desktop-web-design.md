# Orka on the computer: a website shell over the same app

2026-11-29 · status: draft, waiting for approval

## Intent

On a phone (native or phone browser) Orka stays the app it is today. On a computer browser it should feel like a website: a top bar with links, content that uses the width, and Orka IA beside the numbers instead of in place of them. Same screens, same data, one codebase.

## Goals

- From 1024 px wide **on web**, swap the app chrome for a site chrome: top bar instead of the floating capsule.
- Content uses the width: cards in a 2–3 column grid instead of a 560 px column.
- Orka IA lives in a right-hand panel next to whatever page is open.
- Every future screen change shows up in both versions without extra work.

## Non-goals

- No new features, numbers or data. No backend changes.
- No separate desktop screens (`*.desktop.tsx`) and no second project.
- No marketing/landing page; signed-out users still see the current sign-in screen (centered).
- Native iOS/Android are untouched, including iPad in landscape (the site shell is web-only).

## Anti-goals (failure even if it "works")

- The phone experience changes in any way, below 1024 px or on native.
- Logic duplicated between the two versions.
- A desktop page that is just the phone column stretched, or one with long lines of text across 1400 px.

## Constraints

- A phone browser is also web, so the switch is by **width on web**, not by platform alone: `Platform.OS === 'web' && width >= 1024`.
- `ui/public/index.html` pins the document; scrolling happens inside the app's `ScrollView`. Keep that: the top bar is outside the scroll, so it stays put like a sticky site header.
- Design tokens, glass cards, fonts and colors from `DESIGN.md` stay as they are. The site uses the same visual language.

## Approaches

1. **One app, two shells by width** — chosen. Same screens; `_layout.tsx` renders either the app chrome (TabBar) or the site chrome (TopBar + IA panel), and `Screen` lays content out wider. Cheapest, and changes land in both versions.
2. Separate desktop screens per route — rejected: duplicates logic; only worth it if the computer showed different content, and it doesn't.
3. A separate site (e.g. Next.js on the same API) — rejected: two products to maintain, and the user just consolidated to one repo.

## Design

### Switch

- New hook `useSite()` in `src/ui/useWide.ts`: `Platform.OS === 'web' && width >= layout.siteFrom` (1024).
- New tokens in `src/theme/tokens.ts`: `siteFrom: 1024`, `siteMax: 1200` (content cap), `iaPanel: 400`, `iaDockFrom: 1280`, `topBar: 64`. Existing `wideFrom`/`wideMax` are replaced by the site values (nothing uses `wide` today).

### Site chrome (≥ 1024, web)

```
┌ ⛵ orka   Panel  Cuentas  Análisis  Inversión          [✦ Orka IA]  (B) ┐  ← top bar, 64 px, fixed
├──────────────────────────────────────────────────────────┬───────────────┤
│ Hola, Benjamin                        ‹ Nov 2026 ›        │ Orka IA    ×  │
│ [card      ] [card      ] [card      ]                    │ consejos …    │
│ [wide card                ] [card    ]                    │               │
│ [card      ] [card      ]                                 │ [ Pregunta ]  │
└──────────────────────────────────────────────────────────┴───────────────┘
```

- **TopBar** (`src/kit/TopBar.tsx`): boat PNG + "orka" wordmark (links to `/panel`); links Panel · Cuentas · Análisis · Inversión, active one marked like the active tab pill; on the right an "Orka IA" toggle and the existing `AccountButton`. Dark glass background matching the TabBar. Hover and focus states on every link.
- **TabBar** is not rendered in site mode.
- **Orka IA panel** (`src/kit/IaPanel.tsx`): renders the assistant screen's content in a panel mode (tips + chat, no back-to-home layout). Width 400 px.
  - ≥ 1280: docked on the right; the page shrinks beside it.
  - 1024–1279: opens as an overlay drawer over the page, closes with × or Esc.
  - Open/closed is remembered per browser (localStorage, wrapped in try/catch). Default: open when docked, closed when it would overlay.
- **Routes:** in site mode, `/` (the assistant home on the phone) redirects to `/panel` and opens the panel. `/assistant` does the same. Every other route is unchanged.

### Page layout in site mode

- `Screen` in site mode: content cap `siteMax` (1200), side padding 32 px, bottom padding 48 px (no dock clearance), title row unchanged.
- New `Grid` helper (`src/kit/Grid.tsx`): lays children in N columns on site mode, a plain stack otherwise. Columns follow the available width (after the IA panel): ≥ 900 px of content → 3, ≥ 600 → 2.
- Per screen:
  - **Panel:** greeting + month on one row; the "Tu actividad" carousel becomes a row of tiles (no horizontal scroll); Liquidez and Gastos hormiga side by side; the rest in the grid.
  - **Análisis:** the salary split card and "Lo que entra"/"Lo que sale" in two columns.
  - **Cuentas:** account cards in the grid; the horizontal chip row stays (it is a filter, not content).
  - **Inversión:** property cards in the grid.
  - **Secondary screens** (salary, more, movement, record): single centered column, max 720 px, back button kept.
- Text blocks keep a readable measure (max ~70 characters) even inside wide cards.

### Phone (< 1024 or native)

No change. TabBar, `/` = Orka IA, 560 px column, carousels.

## Verification

In the browser at 375, 1024, 1280 and 1440 px wide: no horizontal scroll, top bar fixed, IA panel docks/overlays at the right widths, each tab page readable, phone view identical to before. Typecheck and lint without new errors. Then deploy to Pages.

## Calls made by Claude (user delegated these)

- Option 1 and the docked IA panel.
- Breakpoints 1024 (site) and 1280 (docked panel); 1200 content cap; 400 px panel.
- Site shell is web-only, so iPad native keeps the app.
- `/` redirects to `/panel` on the site.

## Left to the builder

Exact spacing inside the top bar, hover styling details, the panel's open/close animation, and which secondary cards share a row, within the rules above.
