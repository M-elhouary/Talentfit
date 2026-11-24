---
name: "TalentFit Design System"
description: "Minimal, developer-focused SaaS design system inspired by Linear and Notion for technical interview preparation and talent-company communication."
---

## Overview

TalentFit is a focused, minimal SaaS platform built for software engineers and technical talent preparing for interviews and connecting with hiring teams. The design system draws inspiration from Linear, Notion, and modern developer tools: crisp typographic hierarchy, generous whitespace, low-contrast structural borders, and restrained use of color so content and code-related tasks remain the primary focal point.

- **Brand Personality:** Crisp, focused, trustworthy, and unhurried.
- **Target Audience:** Software engineers, data engineers, and technical candidates preparing for interviews.
- **Design Style:** Minimalism paired with crisp low-contrast outlines. Prioritizes functionality, legibility, and calm focus over decorative gradients, heavy shadows, or marketing flourishes.
- **Theme Support:** Light mode (`#F9FAFB` canvas) as the primary default with full dark mode (`#0F172A` canvas) support via semantic mode-specific tokens.

## Colors

The palette anchors on **Electric Blue** (`#2563EB`) for primary actions and active states, **Soft Violet** (`#8B5CF6`) for AI-powered feedback and accent highlights, and **Emerald** (`#10B981`) for verified progress, completion, and success states. Neutrals shift deliberately between crisp cool-gray light surfaces (`#F9FAFB`) and deep slate dark surfaces (`#0F172A`).

- **Primary (`#2563EB`):** Used for primary buttons, active navigation indicators, progress fills, and focus rings.
- **Accent (`#8B5CF6`):** Reserved for AI feedback badges, recommendation tags, and subtle highlight states.
- **Success (`#10B981`):** Used strictly for completed topics, passing scores, and positive status indicators.
- **Error & Warning:** Used strictly for validation errors, destructive actions, and alerts.

```yaml
colors:
  primary: "#2563EB"
  on-primary: "#FFFFFF"
  primary-tint: "#EEF0FF"
  on-primary-tint: "#003EA8"
  accent: "#8B5CF6"
  on-accent: "#06101C"
  accent-tint: "#F6EDFF"
  on-accent-tint: "#5516BE"
  success: "#10B981"
  on-success: "#002113"
  success-tint: "#BEFFDB"
  on-success-tint: "#005236"
  error: "#DE3730"
  on-error: "#070707"
  error-tint: "#FFEDEA"
  on-error-tint: "#93000A"
  warning: "#CA8100"
  on-warning: "#2A2A2A"
  warning-tint: "#FFEEDE"
  on-warning-tint: "#653E00"
  light:
    surface: "#F9FAFB"
    surface-container: "#FFFFFF"
    surface-container-low: "#F3F4F6"
    surface-container-high: "#E5E7EB"
    on-surface: "#0F172A"
    on-surface-variant: "#475569"
    outline: "#CBD5E1"
    outline-variant: "#E2E8F0"
  dark:
    surface: "#0F172A"
    surface-container: "#1E293B"
    surface-container-low: "#162032"
    surface-container-high: "#334155"
    on-surface: "#F8FAFC"
    on-surface-variant: "#94A3B8"
    outline: "#334155"
    outline-variant: "#1E293B"
```

## Typography

**Inter** handles all interface copy, headings, and navigation labels with tight tracking on display sizes for a sharp editorial SaaS feel. **JetBrains Mono** is used for technical topic tags, code snippets, scores, and tabular metrics.

Icons: Lucide Icons

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 40px
    fontWeight: 700
    lineHeight: 48px
    letterSpacing: -1px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 30px
    fontWeight: 700
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  title-lg:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 11px
    fontWeight: 500
    lineHeight: 14px
    letterSpacing: 0.2px
  mono-md:
    fontFamily: "JetBrains Mono"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  mono-sm:
    fontFamily: "JetBrains Mono"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

TalentFit uses a strict **8px grid** (with a `4px` micro-step for tight icon-label gaps). Authenticated application views sit inside a centered max-width container (`max-w-5xl` or `max-w-6xl`, up to `1152px`) with `24px` horizontal padding on desktop and `16px` on mobile, paired with a compact `56px` horizontal top navigation bar—no bulky sidebars. Public landing sections use a centered `1120px` container with generous vertical rhythm. On mobile viewports (`< 768px`), multi-column grids collapse to a single column and two-column messaging switches cleanly between the conversation list and active thread.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 16px
  lg: 24px
  xl: 32px
  2xl: 48px
  3xl: 64px
```

## Elevation & Depth

Hierarchy is conveyed through **low-contrast hairline borders (`1px`)** and **subtle surface tonal shifts** (`surface` `#F9FAFB` canvas beneath `surface-container` `#FFFFFF` cards in light mode; `#0F172A` beneath `#1E293B` in dark mode). Avoid drop shadows on standard cards and containers; reserve minimal, crisp elevation only for floating dropdown menus, confirmation modals, and toast notifications. Never use glassmorphism, backdrop blurs, or heavy gradients.

## Shapes

All interactive controls, inputs, cards, and modals share a unified **`8px` default border radius**, creating a clean, cohesive geometric grid. Badges, status pills, and user avatars use `full` (`9999px`) where circularity aids quick scanning.

```yaml
rounded:
  sm: 4px
  DEFAULT: 8px
  md: 8px
  lg: 12px
  full: 9999px
```

## Motion & Micro-interaction

Motion is crisp, fast, and strictly functional. Button hovers, input focus rings, and toggle transitions settle in `100ms` so the tool feels immediate. Dropdown menus, modals, and state switches enter in `180ms` with a decelerating curve and exit in `120ms`. Nothing loops or bounces, and `prefers-reduced-motion` is respected.

```yaml
motion:
  state-change:
    duration: 100ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 120ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
```

## Voice & Content Strategy

- **Tone of voice:** Direct, encouraging, and concise. Speak like a senior engineering mentor—helpful without hype or buzzwords.
- **Capitalisation:** Sentence case for headings, labels, navigation items, and buttons (e.g., "Prepare better. Interview smarter.", "Start interview", "Complete profile").
- **Button and action labels:** Verb-led and specific to the outcome ("Create account", "Send reset link", "Save changes", "End interview").
- **Numbers & metrics:** Always use `tabular-nums` for percentages, scores (`84%`), question counters (`3/10`), and timestamps (`10:42 AM`).

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Button** → `@components/button.html`: `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html`: `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html`: `input-field-text`, `input-field-icon`
- **Modal** → `@components/modal.html`: `modal-standard`, `modal-alert`, `modal-drawer`
- **Select** → `@components/select.html`: `select-native`, `select-custom`
