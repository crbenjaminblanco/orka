---
name: Orka
description: Asesor financiero personal; cada pantalla es un estado de cuenta bien encuadernado con una sola recomendación.
colors:
  linen: "#F3EEE4"
  linen-top: "#F7F3EB"
  linen-bottom: "#ECE5D7"
  paper: "#FCFAF5"
  paper-alt: "#EFE9DC"
  paper-edge: "#E3DACA"
  navy-ink: "#14213D"
  navy-deep-to: "#1E3157"
  ink-muted: "#525B6E"
  ink-subtle: "#62687A"
  primary-soft: "#E6E3DA"
  on-deep-muted: "#D3CDBF"
  brass: "#C9A55C"
  khaki: "#E4DAC3"
  forest: "#2F5D4A"
  forest-soft: "#E1EADF"
  claret: "#8E2F3B"
  claret-soft: "#F3E1DF"
  debt-burgundy: "#7A2E3A"
  debt-soft: "#F1E0DE"
  amber: "#8F6420"
  amber-soft: "#F4E9D2"
  night-navy: "#0F1829"
  night-paper: "#18243B"
  night-paper-alt: "#203050"
  night-edge: "#2A3A5A"
  night-linen-ink: "#EFE8D8"
  night-muted: "#B4AE9C"
  night-brass: "#D4B26A"
  night-deep-from: "#22365C"
  night-forest: "#8FC4A5"
  night-claret: "#E39AA2"
  night-debt: "#D98C97"
  night-amber: "#E0BD72"
typography:
  display:
    fontFamily: "SF Pro Display, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "40px"
    fontWeight: 600
    lineHeight: "46px"
    letterSpacing: "-1.2px"
    fontFeature: "tnum"
  headline:
    fontFamily: "Manrope, -apple-system, sans-serif"
    fontSize: "30px"
    fontWeight: 700
    lineHeight: "36px"
    letterSpacing: "-0.9px"
  title:
    fontFamily: "Manrope, -apple-system, sans-serif"
    fontSize: "19px"
    fontWeight: 700
    lineHeight: "24px"
    letterSpacing: "-0.4px"
  stat:
    fontFamily: "SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "22px"
    fontWeight: 600
    lineHeight: "28px"
    letterSpacing: "-0.5px"
    fontFeature: "tnum"
  body:
    fontFamily: "SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: "23px"
  label:
    fontFamily: "SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "15.5px"
    fontWeight: 600
    lineHeight: "20px"
    letterSpacing: "-0.2px"
  small:
    fontFamily: "SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "14px"
    fontWeight: 400
    lineHeight: "20px"
  caption:
    fontFamily: "SF Pro Text, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "12.5px"
    fontWeight: 400
    lineHeight: "17px"
rounded:
  control: "14px"
  card: "24px"
  sheet: "32px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
components:
  button-brass:
    backgroundColor: "{colors.brass}"
    textColor: "{colors.navy-ink}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "44px"
  pill-action:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  pill-action-dark:
    backgroundColor: "{colors.navy-ink}"
    textColor: "{colors.linen-top}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "40px"
  icon-circle:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy-ink}"
    rounded: "{rounded.pill}"
    size: "44px"
  chip:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy-ink}"
    typography: "{typography.small}"
    rounded: "{rounded.pill}"
    padding: "0 16px"
    height: "36px"
  chip-selected:
    backgroundColor: "{colors.navy-ink}"
    textColor: "{colors.linen-top}"
  segmented-track:
    backgroundColor: "{colors.paper-alt}"
    rounded: "{rounded.pill}"
    padding: "4px"
  segmented-active:
    backgroundColor: "{colors.paper}"
    textColor: "{colors.navy-ink}"
    rounded: "{rounded.pill}"
    height: "38px"
  panel:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "16px"
  folio:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.card}"
    padding: "24px"
  deep-card:
    backgroundColor: "{colors.navy-ink}"
    textColor: "{colors.linen-top}"
    rounded: "{rounded.card}"
    padding: "24px"
  sheet:
    backgroundColor: "{colors.paper}"
    rounded: "{rounded.sheet}"
    padding: "0 16px 16px"
  number-field:
    backgroundColor: "{colors.paper-alt}"
    textColor: "{colors.navy-ink}"
    rounded: "{rounded.control}"
  insight-alert:
    backgroundColor: "{colors.claret-soft}"
    textColor: "{colors.navy-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  insight-tip:
    backgroundColor: "{colors.amber-soft}"
    textColor: "{colors.navy-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  insight-good:
    backgroundColor: "{colors.forest-soft}"
    textColor: "{colors.navy-ink}"
    rounded: "{rounded.card}"
    padding: "16px"
  tab-bar:
    backgroundColor: "{colors.linen-top}"
    textColor: "{colors.ink-muted}"
    height: "62px"
---

# Design System: Orka

## Overview

**Creative North Star: "The Private Banking Ledger"**

Orka reads like a long-established private bank's office: calm, judicious, discreet. Every screen is a well-bound account statement with one recommendation on it. The ground is linen, the ink is navy, and content sits on paper-colored layers stacked like sheets in a dossier, each with a light edge on top and a navy-tinted shadow falling below. Brass is the one accent and is spent on the single action that matters; forest green means improvement, burgundy means debt or alarm, khaki is the warm neutral.

Two voices carry the type. Manrope, bold and tightly tracked, speaks the greetings, screen titles, section headings and the next-step headline, clean and geometric like an engraved statement header. The system face (SF on iPhone) carries body copy and every figure, with tabular numerals so amounts align and compare. Density is moderate and phone-first: one column, 16px gutters, short glanceable rows with detail one tap away.

This world replaced a rejected literal "Pacific ocean" world (it read as too much like water). It also refuses flat grey fintech cards and black-with-neon. Any remaining teal, sea or water treatment in the code is a leftover of the old world, not part of this system.

**Key Characteristics:**
- Linen ground, navy ink, no neutral grey anywhere: every neutral is tinted linen or navy.
- Paper layers with a top light edge and navy shadows at three heights.
- One deep navy card per screen for the most important moment, with one brass button.
- Manrope bold for titles, system face with tabular numerals for numbers.
- Touch makes a layer sink and lean toward the finger like a thick sheet; amounts roll digit by digit.
- Full light and dark parity: by night the ground is deep navy, linen becomes the ink, brass brightens.

## Colors

A warm, low-chroma old-money palette: linen and navy as the field, brass as the only accent, and three muted semantic inks.

### Primary
- **Navy Ink** (#14213D): text, the interactive tint by day (active tabs, selected chips, focused field borders), the base of the deep card, and the color of every shadow. By night the interactive tint moves to Night Brass.
- **Navy Deep Gradient** (#14213D to #1E3157): the deep card's vertical gradient and the center assistant button in the tab bar.

### Secondary
- **Brass** (#C9A55C; night #D4B26A): the accent. The fill of the one primary action on the deep card, the hairline ring and glyph of its icon, and the assistant sparkle. Text on brass is Navy Ink.

### Tertiary
- **Forest** (#2F5D4A on Forest Soft #E1EADF): income, improvement, "vas bien" advice.
- **Claret** (#8E2F3B on #F3E1DF): expenses rising, alerts, "atiende primero" advice.
- **Debt Burgundy** (#7A2E3A on #F1E0DE): loans and debt balances.
- **Amber** (#8F6420 on #F4E9D2): warnings and opportunity tips.

### Neutral
- **Linen** (#F3EEE4): screen background, with a faint vertical wash from Linen Top (#F7F3EB) to Linen Bottom (#ECE5D7).
- **Paper** (#FCFAF5): every layer surface (panels, sheets, chips, pills, icon circles).
- **Paper Alt** (#EFE9DC): sunken things: segmented-control track, meter channel, number fields, inset detail tiles.
- **Paper Edge** (#E3DACA): hairline row dividers, sheet handle, tab-bar top rule.
- **Ink Muted** (#525B6E) and **Ink Subtle** (#62687A): secondary text, captions, chevrons, currency symbol.
- **Khaki** (#E4DAC3): warm chip and icon grounds.
- **Night set**: ground #0F1829, paper #18243B, paper alt #203050, edge #2A3A5A, linen ink #EFE8D8, muted #B4AE9C; semantic inks lighten (#8FC4A5, #E39AA2, #D98C97, #E0BD72) on dark tinted grounds.

### Categorical shades
Charts and the share list use a fixed ordered set, validated for color-blind distinction and contrast in both themes: navy #3D66B0, brass #B07D22, forest #2E8A62, plum #7A5BB0, petrol #1594AB, burgundy #B24A5E, stone #8A8577. Assign by rank in the list, never by hue preference.

### Named Rules
**The No Grey Rule.** No neutral grey ships. Every neutral, border and shadow is tinted linen or navy; shadows are navy by day and near-black navy by night.

**The One Brass Rule.** Brass fills at most one control per screen: the action of the next step. Elsewhere brass appears only as a hairline ring or a small glyph.

**The Tinted Paper Rule.** Semantic color reaches large areas only as its soft ground (advice cards, icon discs); the strong ink is for glyphs, deltas and figures.

## Typography

**Display Font:** Manrope 700 (600 available), with the system sans as fallback
**Body Font:** System face, SF Pro on iOS (with -apple-system, Segoe UI, Roboto)

**Character:** A geometric, tightly tracked sans for the advisor's voice, paired with the phone's own face for fast reading and column-true numbers. The two are close in kind; the split is carried by weight, tracking and role, not by contrast of genre.

### Hierarchy
- **Display** (System 600, 40px / 46px, -1.2px, tabular): hero figures such as net salary. The home "disponible" uses the same face at 52px with rolling digits and a smaller muted currency symbol centered on the digits.
- **Headline** (Manrope 700, 30px / 36px, -0.9px): top-level screen titles and the greeting.
- **Title** (Manrope 700, 19px / 24px, -0.4px): section titles, sheet titles, secondary screen titles. The next-step headline on the deep card uses this face at 21px / 27px, -0.5px.
- **Stat** (System 600, 22px / 28px, -0.5px, tabular): figures inside panels.
- **Body** (System 400, 16px / 23px): explanatory text.
- **Label** (System 600, 15.5px / 20px, -0.2px): row titles, amounts in rows, button labels.
- **Small** (System 400, 14px / 20px) and **Caption** (System 400, 12.5px / 17px): advice bodies, metadata, percentages, payment counts.

### Named Rules
**The Two Voices Rule.** Manrope for words that title or greet; system face for everything that is read quickly or counted. Never set an amount in Manrope.

**The Tabular Figures Rule.** Every amount and percentage that can sit beside another uses tabular numerals.

## Layout

A single centered column capped at 560px, with a 16px side gutter and 16px between stacked blocks. From 960px wide, Home and Analysis compose in two columns inside a 1080px cap. The spacing scale is 4 / 8 / 12 / 16 / 24 / 32; internal padding is 16px for panels and 24px for the folio and deep card. Content clears the bottom bar by 86px (62px bar plus 24px). Every touch target is at least 44pt.

Each screen follows the statement order: Manrope title and period at the top, a folio panel with the figure that matters, then the deep card with the next step, then grouped detail panels whose rows open on tap. Lists of advice are grouped by urgency and collapsed to icon plus title by default.

## Elevation & Depth

Layered paper with thickness. Depth is a stack of sheets lit from above: every layer carries an inset top highlight (white at 0.9 by day, linen at 0.22 by night), a darker 2px inset bottom edge that gives the sheet its thickness, a tight contact shadow, and a soft drop shadow tinted navy. Panels and the folio also carry a faint top-to-bottom wash from Paper to Linen Top. Three heights only. Sunken elements (segmented track, meter channel, fields) use Paper Alt with an inner shadow instead.

### Shadow Vocabulary
- **Level 1, list** (`inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -2px 0 rgba(20,33,61,0.06), 0 1px 2px rgba(20,33,61,0.06), 0 8px 14px -5px rgba(20,33,61,0.1)`): pills, chips, icon circles, the active segment, advice cards.
- **Level 2, card** (`inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -2px 0 rgba(20,33,61,0.06), 0 1px 2px rgba(20,33,61,0.06), 0 16px 28px -9px rgba(20,33,61,0.16)`): panels, sheets, the assistant button.
- **Level 3, folio** (`inset 0 1px 0 rgba(255,255,255,0.9), inset 0 -2px 0 rgba(20,33,61,0.06), 0 1px 2px rgba(20,33,61,0.06), 0 26px 44px -15px rgba(20,33,61,0.22)`): the folio panel and the deep card, the highest sheets on a screen.
- **Night**: the same geometry with black at 0.25 bottom edge, 0.30 contact and 0.50 / 0.60 / 0.70 drop, and a linen top edge at 0.22.

### Named Rules
**The Three Sheets Rule.** Only levels 1, 2 and 3 exist, always produced by the depth helper; a new surface picks a level rather than inventing a shadow.

**The Light From Above Rule.** Every raised layer has its light top edge and its darker bottom edge. A raised layer without them reads as flat fintech and is wrong.

## Shapes

Soft, generous corners on thick paper. Controls and inset tiles round at 14px, cards and panels at 24px, bottom sheets at 32px, and every button, chip, pill and segmented control is a full pill. Icon grounds are circles (36 to 52px). Hairline dividers inside lists, no outlined cards: a layer is defined by its paper and shadow, not by a stroke. The one ring outline in the system is the brass hairline around the next-step icon.

## Components

### Buttons
Tactile and quiet; every press sinks.
- **Shape:** full pill (999px).
- **Brass primary:** brass fill, Navy Ink bold 14px label with arrow, 44px tall, 16px sides, its own lift (`0 6px 16px -6px rgba(0,0,0,0.45)`, white inset top edge, navy inset bottom edge). Lives only on the deep card.
- **Action pill:** paper fill at level 1, 40px tall, label plus optional 16px icon; a dark variant fills Navy Ink with linen text.
- **Icon circle:** 44px paper disc at level 1, icon at 44% of the size.
- **Press:** see Tap below. Disabled drops to 0.45 opacity.

### Tap (signature interaction)
Every touchable is a thick sheet. On press it sinks 1.5px, scales to 0.97, and tilts up to 4 degrees toward the finger (the touched side goes down), on a spring (damping 18, stiffness 320, mass 0.6), then floats back on release. Selection haptics fire on native. Small round controls press to 0.92; full cards press at 0.98 to 0.99 with 2 degrees of tilt. With reduced motion, only opacity changes (to 0.7).

### Chips and Segmented Control
- **Chips:** 36px paper pills at level 1, small semibold label; selected fills Navy Ink (night: brass) with linen text. Scroll horizontally edge to edge.
- **Segmented:** a sunken Paper Alt pill track with 4px padding; the active option floats on it as a paper pill at level 1 with a bold primary label; inactive labels are muted.

### Cards / Containers
- **Folio:** the screen's main panel. Paper with a soft vertical wash to Linen Top, level 3, 24px corners, 24px padding.
- **Deep card:** the next step. Vertical navy gradient (#14213D to #1E3157; night #22365C to #1A2B4A), level 3, 24px padding. Brass-ringed icon, Manrope headline in linen, muted linen body, one brass button.
- **Panel:** paper with a faint vertical wash to Linen Top, level 2, 24px corners, 16px padding, 12px internal gap.
- **Sheet:** paper, level 2, 32px corners, a 38 by 4px handle in Paper Edge, Manrope title row.

### Inputs / Fields
- **Number field:** Paper Alt ground, 14px corners, 1.5px Paper Edge stroke.
- **Focus / editing:** the stroke turns primary (navy by day, brass by night).

### Navigation
A full-width translucent bottom bar, 62px plus the safe area: linen at 0.88 over a background blur, with a Paper Edge top rule. Four tabs with outline icons that fill when active; active label bold in primary, inactive medium in muted, 11.5px. In the center, the assistant sits as a raised 54px navy-gradient disc with a 3px paper ring, lifted 18px above the bar, a brass sparkle inside.

### Insight Card
Advice in two beats. Collapsed: a 36px paper disc with the kind's glyph, a 16px semibold title and a chevron, on the kind's soft ground (alert claret, tip amber, good forest, info paper) at level 1. Tapped: the chevron turns, and the reason plus one paper action pill fade in beneath, indented to the title.

### Share List
Grouped breakdown rows: a 40px categorical disc tinted by rank from the categorical shades (or the bank's initials), label and payment count, tabular amount and bold percentage, chevron. Rows are divided by Paper Edge hairlines and expand in place to list each payment.

### Meter
A 10px sunken channel in Paper Alt with an inner shadow; the semantic fill grows over 900ms with a cubic ease-out and carries a white inset top edge. The target is a 2 by 14px ink tick at 55% opacity.

### Flow Amount
The hero figure: system semibold at 52px with tight tracking, digits that roll individually when the value changes, a muted currency symbol at 56% size centered on the digits, and a row of bullets when amounts are hidden.

## Do's and Don'ts

### Do:
- **Do** set every surface on Paper over a Linen ground and raise it with depth level 1, 2 or 3.
- **Do** give each screen at most one deep navy card and at most one brass-filled button, on that card.
- **Do** title in Manrope bold and set every figure in the system face with tabular numerals.
- **Do** color advice and figures by meaning: forest improves, claret alerts, burgundy is debt, amber warns.
- **Do** route every touchable through the sink-and-tilt press, with an opacity-only fallback under reduced motion.
- **Do** keep 44pt targets, ocultable amounts, and full light and dark parity on every new surface.
- **Do** collapse lists of advice to glyph plus title, with the reason one tap away.

### Don't:
- **Don't** use neutral grey for text, borders or shadows; tint toward navy or linen.
- **Don't** bring back the ocean world: no teal, aqua, wave or water treatments, no "deep water" metaphors in new surfaces.
- **Don't** build flat grey fintech cards or outlined boxes; a layer is paper plus shadow.
- **Don't** use black backgrounds with neon accents for the dark theme; night is deep navy with brass.
- **Don't** set amounts in Manrope, reintroduce a serif display face, or use brass as a large fill outside the next-step action.
- **Don't** invent shadows outside the three levels.
