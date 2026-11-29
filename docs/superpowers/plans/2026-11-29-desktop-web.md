# Orka desktop web shell Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** On web from 1024 px wide, show Orka as a website (top bar, grid content, Orka IA side panel) while phones and native stay unchanged.

**Architecture:** One app, two shells. A `useSite()` hook decides the shell; `_layout.tsx` renders TabBar (app) or TopBar + IaPanel (site); `Screen` and a `Grid` helper widen content in site mode.

**Tech Stack:** Expo Router, React Native Web, TypeScript.

**Spec:** `docs/superpowers/specs/2026-11-29-desktop-web-design.md`

## Global Constraints

- Site mode = `Platform.OS === 'web' && width >= 1024`. Native never enters it.
- Tokens: `siteFrom 1024`, `siteMax 1200`, `iaPanel 400`, `iaDockFrom 1280`, `topBar 64`, secondary column max `720`.
- Below 1024 px and on native: pixel-identical to today.
- localStorage reads/writes wrapped in try/catch.
- No new dependencies. No backend changes.
- The UI has no test runner; each task is verified with `npx tsc --noEmit` (no new errors beyond the 5 existing ones), `npx eslint <files>`, and the browser pane at the stated widths.

## Review Focus

- Resizing across 1024 / 1280 while the app is open: shell and panel switch live, no reload, no lost chat.
- Deep link to `/` or `/assistant` on desktop: lands on `/panel` with the panel open, not on a blank page.
- Phone browser (375 px): TabBar, `/` = Orka IA, carousel scrolls; nothing from the site shell leaks in.
- Overlay panel (1024–1279): Esc and × close it; page underneath not scrollable-through accidentally.
- Signed-out state on desktop: sign-in screen shows without the top bar.

---

### Task 1: Site switch, tokens and panel state

**Files:**
- Modify: `ui/src/theme/tokens.ts` (`layout`)
- Modify: `ui/src/ui/useWide.ts`
- Create: `ui/src/state/IaPanel.tsx`

**Interfaces:**
- Produces: `useSite(): boolean`; `layout.siteFrom|siteMax|iaPanel|iaDockFrom|topBar|readMax`; `IaPanelProvider`, `useIaPanel(): { open: boolean; docked: boolean; setOpen(v: boolean): void; toggle(): void }` (`docked` = site && width >= 1280; default `open = docked`, persisted under key `orka.iaPanel`).

- [ ] Add tokens; replace unused `wideFrom/wideMax` with site values; `useWide` re-exported as `useSite`.
- [ ] Implement provider; mount in `_layout.tsx` inside `BreakdownProvider`.
- [ ] Verify: tsc/eslint clean; commit.

### Task 2: TopBar and site shell

**Files:**
- Create: `ui/src/kit/TopBar.tsx`
- Modify: `ui/src/app/_layout.tsx` (Shell), `ui/src/kit/TabBar.tsx` (export item list `SITE_TABS` for reuse)

**Interfaces:**
- Consumes: `useSite`, `useIaPanel`, `AccountButton`, `WhaleO`.
- Produces: `TopBar(): JSX`; Shell in site mode renders `TopBar` above a row of `[Stack, IaPanel]`; `TabBar` returns null in site mode.

- [ ] TopBar: 64 px, dark glass like TabBar; left boat + "orka" → `/panel`; links Panel · Cuentas · Análisis · Inversión with active pill and hover; right "Orka IA" toggle (`accessibilityState.selected = open`) + `AccountButton`.
- [ ] Redirect: in site mode, pathname `/` or `/assistant` → `router.replace('/panel')` and `setOpen(true)`.
- [ ] Verify at 1440 and 375 in the browser; commit.

### Task 3: Orka IA panel

**Files:**
- Create: `ui/src/kit/IaPanel.tsx`
- Modify: `ui/src/app/assistant.tsx` (accept `embedded?: boolean`)

**Interfaces:**
- Consumes: `useIaPanel`, default export `Assistant`.
- Produces: `IaPanel(): JSX | null` — docked: 400 px column with left border; overlay: absolute right drawer with scrim, closes on Esc/×/scrim.

- [ ] `Assistant({ embedded })`: when embedded, no AccountButton, `insets.top`/`bottom` ignore the dock (bottom = `space.md`), content max width = panel width, hero height uses panel height.
- [ ] Panel header row: "Orka IA" + close button.
- [ ] Verify docked at 1440, overlay at 1100, Esc closes; commit.

### Task 4: Wide pages

**Files:**
- Create: `ui/src/kit/Grid.tsx`
- Modify: `ui/src/ui/Screen.tsx`, `ui/src/kit/Activity.tsx`, `ui/src/app/panel.tsx`, `ui/src/app/analysis.tsx`, `ui/src/app/accounts.tsx`, `ui/src/app/properties.tsx`

**Interfaces:**
- Produces: `Grid({ children, min?: number })` — site mode: flex-wrap rows, column count from measured width (≥ 900 → 3, ≥ 600 → 2, else 1), gap `space.lg`; otherwise a plain `View` with `gap: space.lg`.
- `Screen` site mode: `maxWidth` = `back ? 720 : siteMax`, `paddingHorizontal 32`, `paddingBottom 48`, top inset 0.
- `ActivityStrip` site mode: wrapping row (no horizontal ScrollView).

- [ ] Panel, Análisis, Cuentas, Inversión: wrap their card lists in `Grid` (wide cards span full row via `Grid` child prop `span="full"`).
- [ ] Verify at 375 (unchanged), 1024, 1280, 1440: no horizontal scroll; commit.

### Task 5: Ship

- [ ] Full browser pass at 375 / 1024 / 1280 / 1440 including Review Focus items.
- [ ] Push `main`, wait for Pages, check live site at desktop width.
