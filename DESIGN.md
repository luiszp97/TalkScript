---
name: Talkscript
description: An annotated meeting transcript in blue ink, with one highlighter per person.
colors:
  tinta: "#1b2a6b"
  tinta-fuerte: "#111b47"
  texto: "#141b3d"
  suave: "#4f567d"
  fondo: "#f7f8fc"
  blanco: "#ffffff"
  linea: "#d9dced"
  peligro: "#a3152f"
  foco: "#4a63d8"
  lavado: "#e8eaf6"
  sobre-tinta: "#c9d0f0"
  amarillo: "#ffe45c"
  menta: "#8fe3c0"
  rosa: "#ffb3c7"
  cielo: "#a8d8ff"
  lila: "#d6c6ff"
  naranja: "#ffcc99"
typography:
  display:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "clamp(38px, 5.4vw, 68px)"
    fontWeight: 800
    lineHeight: 1.08
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "30px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 800
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  task:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "18px"
    fontWeight: 600
    lineHeight: 1.35
  body:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.55
  small:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 400
    lineHeight: 1.55
  timer:
    fontFamily: "Schibsted Grotesk, system-ui, sans-serif"
    fontSize: "52px"
    fontWeight: 800
    lineHeight: 1.15
    letterSpacing: "-0.02em"
    fontFeature: "tnum"
rounded:
  pista: "4px"
  sm: "6px"
  md: "8px"
  lg: "14px"
  pill: "99px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "12px"
  lg: "16px"
  xl: "24px"
  xxl: "32px"
  section: "72px"
components:
  button:
    textColor: "{colors.tinta}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-hover:
    backgroundColor: "{colors.lavado}"
  button-primary:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.blanco}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  button-primary-hover:
    backgroundColor: "{colors.tinta-fuerte}"
  button-quiet:
    textColor: "{colors.suave}"
    rounded: "{rounded.md}"
    padding: "8px 16px"
  input:
    backgroundColor: "{colors.blanco}"
    textColor: "{colors.texto}"
    rounded: "{rounded.md}"
    padding: "9px 12px"
  chip-person:
    backgroundColor: "{colors.amarillo}"
    textColor: "{colors.texto}"
    rounded: "{rounded.pill}"
    padding: "4px 14px"
  highlight:
    backgroundColor: "{colors.amarillo}"
    textColor: "{colors.texto}"
    padding: "2px 6px"
  top-bar:
    backgroundColor: "{colors.tinta}"
    textColor: "{colors.blanco}"
    height: "68px"
    padding: "0 32px"
  access-box:
    backgroundColor: "{colors.blanco}"
    rounded: "{rounded.lg}"
    padding: "28px"
---

# Design System: Talkscript

## Overview

**Creative North Star: "The Underlined Sentence"**

A task is the sentence somebody said, marked with that person's highlighter. The surfaces read like an annotated transcript: blue ink on cold white, thin ruled lines between entries, and color that appears where a person or a promise is. The theme is light, for work in a daytime office.

The system covers the web panel, the landing page and the extension popup. All three load `public/marca.css`, which holds the tokens, the type face, the buttons, the fields and the wordmark. The panel and popup are for getting work done: confirm, then send. The landing page uses the same materials at a larger scale.

Confirmed rejections: a generic SaaS template, a cluttered screen, high density, and a tone that is too serious. The direction also rejects the white board with blue accents and identical cards.

**Key Characteristics:**
- Blue ink for structure and actions.
- Six highlighters, one per person, the same in every place that person appears.
- Ruled rows instead of cards.
- One self-hosted face, Schibsted Grotesk, heavy for headings.
- Flat: no drop shadows.

## Colors

Blue ink on cold white, plus six highlighter fills that carry identity.

### Primary
- **Ink Blue** (`tinta`): top bar, primary button fill, outline button border and text, links, checkbox accent, selected borders, the technical band on the landing page.
- **Deep Ink** (`tinta-fuerte`): hover on the primary button.

### Secondary: the highlighters
- **Highlighter Yellow** (`amarillo`): first person; also the wordmark block, text selection, the active navigation underline, the "needs review" tag, the headline mark and the running timer.
- **Mint** (`menta`), **Rose** (`rosa`), **Sky** (`cielo`), **Lilac** (`lila`), **Orange** (`naranja`): people two to six, assigned in participant order.

### Neutral
- **Ink Text** (`texto`): all reading text, including text on any highlighter.
- **Muted Ink** (`suave`): metadata, timestamps, placeholders, quiet buttons, dashed outlines for missing values.
- **Cold White** (`fondo`): page background.
- **Paper White** (`blanco`): fields, the selected meeting, the access box, the usage band.
- **Rule Line** (`linea`): row dividers, field borders, the sidebar edge.
- **Ink Wash** (`lavado`): hover on outline buttons.
- **On-Ink Pale** (`sobre-tinta`): secondary text on Ink Blue.

### State
- **Alert Red** (`peligro`): errors and the recording state.
- **Focus Blue** (`foco`): the focus ring.

### Named Rules
**The One Highlighter Per Person Rule.** A person keeps the same color on their task quote, owner field, filter chip, participation bar and transcript name. Color always sits beside the name; it never identifies anyone alone.

**The Ink Acts Rule.** Actions and structure are Ink Blue. Highlighters mark people, attention and the current state, and are never a button style.

## Typography

**Font:** Schibsted Grotesk, weights 400 to 800, self-hosted in latin and latin-ext (fallback system-ui, sans-serif). There is one family; hierarchy comes from weight and size.

### Hierarchy
- **Display** (800, clamp 38 to 68px, 1.08): the landing headline only.
- **Headline** (800, 30px, 1.2): meeting title and section headings.
- **Title** (800, 18px, 1.2): subsections and disclosure summaries.
- **Task** (600, 18px, 1.35): the task itself, both as text and while editing.
- **Body** (400, 15px, 1.55): reading text, capped at 68 to 72ch in long blocks. The popup uses 14px at 1.45.
- **Small** (400, 13px): metadata. The popup drops to 12px for notes and secondary buttons.
- **Timer** (800, 52px, tabular figures): the popup recording clock.

The wordmark is 800 at 22px (20px in the popup), tracking -0.03em, with "Talk" set in Ink Blue on a yellow block.

### Named Rules
**The Aligned Figures Rule.** Timestamps, the timer and participation percentages use tabular figures.

## Layout

The panel is a 68px ink bar over two columns: a 300px meeting list and a fluid detail column capped at 1120px (padding 28px 40px 80px). A task row is a four-column grid: time 52px, task and quote fluid, owner and date 190px, actions 112px, with 16px gaps and 18px vertical padding. Settings is a single 640px column.

The landing page is a centered 1160px hero (copy plus a 360px access box, 64px gap), then full-width bands with 72px vertical padding and content held to about 1096px. The popup is a fixed 360px single column with 18px side padding.

At 1000px task rows collapse to time plus content, the hero stacks and the five-step flow becomes one column. At 760px the sidebar moves above the detail with a 220px scrolling list, navigation wraps to its own row and side padding becomes 16px.

## Elevation & Depth

The system is flat. Depth comes from tonal change (Cold White, Paper White, Ink Blue) and 1px rule lines. The only `box-shadow` is a 1px inset ring that thickens the pressed filter chip.

### Named Rules
**The Ruled, Not Raised Rule.** Separate entries with a line or a background change, never with a drop shadow.

## Shapes

Controls have softly rounded corners (8px). The access box is rounder (14px), filter chips are full pills (99px), missing-value tags use 6px and participation bars are rounded only on their leading end (4px). Highlights are square-cornered, like a marker stroke, and repeat their padding on each wrapped line (`box-decoration-break: clone`). Borders are 1px on fields and dividers, 1.5px on buttons and the access box. A dashed border means something is missing or waiting to be added.

## Components

### Buttons
Plain ink, outlined until it is the main action.
- **Shape:** 8px radius, 1.5px Ink Blue border, 8px 16px, weight 600.
- **Outline (default):** transparent with ink text; hover fills Ink Wash.
- **Primary:** Ink Blue with white text; hover Deep Ink. In the popup, record, pause and finish use 12px padding and 16px text, at full width.
- **Quiet:** no border, muted text, weight 400, for delete and discard. These ask for a second click before acting.
- **Focus / Disabled:** 3px Focus Blue outline at 2px offset; disabled at 55% opacity.
- **Motion:** background and color, 0.15s ease-out.

### Chips
Person filters are pills with a count. The fill is the person's highlighter; "All" and "No owner" stay unfilled. Pressed adds an ink border plus a 1px inset ring.

### Cards / Containers
There are no task cards. The one framed container is the landing access box (Paper White, 1.5px ink border, 14px radius, 28px padding).

### Inputs / Fields
- **Style:** Paper White, 1px Rule Line, 8px radius, 9px 12px, ink caret. Labels sit above in weight 600.
- **Inline edit:** the task textarea is borderless until hover or focus.
- **Owner:** filled with the person's highlighter; dashed muted border when empty.
- **Error:** messages in Alert Red text.

### Navigation
The ink bar holds the wordmark, three tabs and account actions. The active tab has a 4px yellow underline; hover lays a translucent white wash.

### Highlight and task row (signature)
The row reads left to right: minute, task, quoted sentence on the owner's highlighter, owner and date, confirm. The quote is the evidence for the task. A task with no source sentence has no quote and no minute. On the landing page the headline highlight draws in once (0.7s), and reduced motion removes all animation and transitions.

### Recording clock (popup)
Centered 52px figures. Recording puts a yellow block behind the time and a red dot with red status text; paused swaps the block for a dashed outline.

## Do's and Don'ts

### Do:
- **Do** give each person one highlighter and keep it across quote, owner, chip, bar and transcript.
- **Do** set text on highlighters in Ink Text and always pair the color with a name.
- **Do** separate rows with a 1px Rule Line and keep generous row padding (18px).
- **Do** mark missing owner or date with a dashed outline and words.
- **Do** keep one primary button for the main action of a view.
- **Do** label example content as fictional.

### Don't:
- **Don't** build a generic SaaS template, a white board with blue accents, or a grid of identical cards.
- **Don't** add drop shadows.
- **Don't** pack the screen densely or take a tone that is too serious.
- **Don't** use a highlighter as a button fill for an action.
- **Don't** invent testimonials, metrics or pricing.

## Dark theme

Added after the first build at the user's request: values live under `:root[data-tema="oscuro"]` in `public/marca.css`. The ink bar and the six highlighters keep their colors; text on a highlighter stays dark.
