---
title: CSS Fundamentals & Layout
topic: css-fundamentals
---

# CSS Fundamentals & Layout — A Complete Guide

> **Author's note:** This document is a self-contained reference on CSS fundamentals and layout for frontend engineers. It covers the cascade, specificity, inheritance, the box model, positioning, Flexbox, CSS Grid, responsive design, units, custom properties, selectors, pseudo-classes, architecture, performance, and debugging. It assumes familiarity with HTML but goes deep enough to be useful for building production-quality, responsive interfaces. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to CSS](#1-introduction-to-css)
2. [How CSS Works: Cascade, Specificity, Inheritance](#2-how-css-works-cascade-specificity-inheritance)
3. [Selectors and Combinators](#3-selectors-and-combinators)
4. [The Box Model](#4-the-box-model)
5. [CSS Units](#5-css-units)
6. [Typography and Text](#6-typography-and-text)
7. [Colors and Backgrounds](#7-colors-and-backgrounds)
8. [Positioning and Layout Flow](#8-positioning-and-layout-flow)
9. [Flexbox](#9-flexbox)
10. [CSS Grid](#10-css-grid)
11. [Responsive Design and Media Queries](#11-responsive-design-and-media-queries)
12. [Custom Properties (CSS Variables)](#12-custom-properties-css-variables)
13. [Pseudo-Classes and Pseudo-Elements](#13-pseudo-classes-and-pseudo-elements)
14. [Transitions, Transforms, and Animations](#14-transitions-transforms-and-animations)
15. [CSS Architecture and Methodologies](#15-css-architecture-and-methodologies)
16. [CSS Performance and Optimization](#16-css-performance-and-optimization)
17. [Debugging CSS](#17-debugging-css)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to CSS

**CSS** (Cascading Style Sheets) is a stylesheet language used to describe the presentation of a document written in HTML or XML. It separates content from presentation, enabling consistent styling across pages and devices.

### What CSS solves

Without CSS, HTML alone provides only basic browser-default styling. CSS lets you control:
- Layout (positioning, sizing, alignment)
- Visual design (colors, fonts, spacing, borders)
- Responsiveness (adapting to screen sizes)
- Interactivity states (hover, focus, active)

### The separation of concerns

```
HTML   → structure and meaning (semantics)
CSS    → presentation (how it looks)
JavaScript → behavior (interactivity)
```

Inline styles and presentational HTML attributes (`<font>`, `bgcolor`, `align`) break this separation and should be avoided in production.

### How CSS reaches the page

| Method | Description | Best for |
|--------|-------------|----------|
| External stylesheet | `<link rel="stylesheet" href="styles.css">` | Production sites, caching, reuse |
| Internal stylesheet | `<style>` in `<head>` | Single-page demos, critical CSS |
| Inline style | `style="color: red"` on an element | Quick overrides, JavaScript-generated styles |
| Import | `@import url("other.css");` | Avoid in production (blocks parallel loading) |

---

## 2. How CSS Works: Cascade, Specificity, Inheritance

CSS determines which styles apply through three mechanisms: the cascade, specificity, and inheritance.

### The cascade

When multiple rules target the same element, the cascade resolves conflicts by:
1. Origin and importance (`!important` > author styles > user styles > browser defaults)
2. Specificity (more specific selector wins)
3. Source order (later rule wins among equal specificity)

```
Browser defaults
    ↓
User styles
    ↓
Author styles (your CSS)
    ↓
!important (author)
    ↓
!important (user)
```

### Specificity

Specificity is a four-part tuple: `(A, B, C, D)` where:
- **A:** inline styles (`style="..."`) = 1,0,0,0
- **B:** ID selectors (`#id`) = 0,1,0,0 each
- **C:** class, attribute, pseudo-class selectors (`.class`, `[attr]`, `:hover`) = 0,0,1,0 each
- **D:** type and pseudo-element selectors (`div`, `::before`) = 0,0,0,1 each

Universal selector `*`, combinators (`+`, `>`, `~`, ` `), and `:not()` (itself adds 0) do not contribute directly.

| Selector | Specificity |
|----------|-------------|
| `*` | 0,0,0,0 |
| `li` | 0,0,0,1 |
| `ul li` | 0,0,0,2 |
| `.nav-item` | 0,0,1,0 |
| `ul .nav-item` | 0,0,1,1 |
| `#header` | 0,1,0,0 |
| `#header .nav-item` | 0,1,1,0 |
| `style="color:red"` | 1,0,0,0 |

> **Rule:** Avoid `!important` and IDs in application CSS. They raise specificity and make future overrides difficult. Use classes and rely on source order.

### Inheritance

Some properties pass from parent to child automatically (inherited properties):
- `color`, `font-family`, `font-size`, `line-height`, `text-align`, `visibility`

Others do **not** inherit (non-inherited):
- `margin`, `padding`, `border`, `background`, `width`, `height`, `display`

You can force inheritance with the `inherit` keyword or reset with `initial`/`unset`/`revert`.

---

## 3. Selectors and Combinators

### Basic selectors

| Selector | Matches | Example |
|----------|---------|---------|
| Type | Elements by tag name | `div`, `h1`, `a` |
| Class | Elements with class | `.button`, `.card` |
| ID | Element with ID | `#header` (avoid in app CSS) |
| Universal | All elements | `*` |
| Attribute | Elements with attribute | `[type="text"]`, `[href^="https"]` |

### Attribute selectors

```css
[href]           /* elements with href attribute */
[href*="example"]  /* href contains "example" */
[href^="https"]   /* href starts with "https" */
[href$=".pdf"]    /* href ends with ".pdf" */
[lang|="en"]      /* lang is exactly "en" or starts with "en-" */
```

### Combinators

| Combinator | Name | Example | Meaning |
|------------|------|---------|---------|
| (space) | Descendant | `.nav a` | any `a` inside `.nav` |
| `>` | Child | `.nav > a` | direct child only |
| `+` | Adjacent sibling | `h2 + p` | `p` immediately after `h2` |
| `~` | General sibling | `h2 ~ p` | any `p` after `h2` at same level |
| `||` | Column | `col || td` | cells in a column (limited support) |

```css
/* Style only direct child links in nav */
.nav > a { color: #0066cc; }

/* Style paragraph immediately following a heading */
h2 + p { margin-top: 0; }
```

### Pseudo-classes (covered in Section 13)

`:hover`, `:focus`, `:nth-child`, `:not()`, `:is()`, `:where()`, etc.

---

## 4. The Box Model

Every element is a rectangular box. The total space an element occupies is:

```
margin + border + padding + content
```

### Box model diagram

```
          margin (outside, transparent)
   ┌─────────────────────────────┐
   │      border                 │
   │   ┌─────────────────────┐   │
   │   │    padding          │   │
   │   │  ┌───────────────┐  │   │
   │   │  │   content     │  │   │
   │   │  │               │  │   │
   │   │  └───────────────┘  │   │
   │   └─────────────────────┘   │
   └─────────────────────────────┘
```

### Box-sizing

| Value | Behavior |
|-------|----------|
| `content-box` (default) | `width`/`height` apply to content only; padding/border add to total size |
| `border-box` | `width`/`height` include content, padding, and border |

```css
/* Best practice: use border-box globally */
*,
*::before,
*::after {
  box-sizing: border-box;
}
```

> **Recommendation:** Always use `border-box`. It makes sizing predictable — a `width: 100%` element with padding won't overflow its container.

### Margin collapsing

Vertical margins between adjacent block elements collapse into a single margin (the larger of the two). Horizontal margins never collapse.

---

## 5. CSS Units

### Absolute units

| Unit | Description | Use |
|------|-------------|-----|
| `px` | Pixels (1/96 of an inch) | Fixed borders, precise sizing |
| `pt` | Points (1/72 inch) | Print stylesheets |
| `cm`, `mm`, `in` | Real-world units | Print media |

### Relative units (recommended for scalable design)

| Unit | Relative to | Best for |
|------|-------------|----------|
| `em` | Font-size of the element | Component-internal spacing |
| `rem` | Root (`html`) font-size | Global spacing, typography |
| `%` | Parent element | Fluid layouts |
| `vw` / `vh` | Viewport width/height | Hero sections, full-screen |
| `vmin` / `vmax` | Smaller/larger viewport dimension | Responsive sizing |
| `ch` | Width of `0` character | Text line lengths |
| `ex` | X-height of font | Fine typography |

### Recommended unit usage

```css
html { font-size: 16px; } /* root */

h1 { font-size: 2rem; }         /* 32px, scales with root */
p { margin-bottom: 1rem; }      /* consistent spacing */
.button { padding: 0.5rem 1rem; } /* component scale */
.card { max-width: 60ch; }      /* readable line length */
.hero { height: 100vh; }        /* full viewport height */
```

> **Accessibility:** Use `rem` for spacing and typography so designs respect user font-size preferences. Avoid `px` for layout where fluidity matters.

---

## 6. Typography and Text

### Font properties

```css
body {
  font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  font-size: 1rem;
  font-weight: 400;
  line-height: 1.5;
  color: #1a1a1a;
}
```

| Property | Purpose | Common values |
|----------|---------|---------------|
| `font-family` | Typeface stack | `serif`, `sans-serif`, `monospace` |
| `font-size` | Text size | `1rem`, `16px`, `clamp(...)` |
| `font-weight` | Boldness | `400`, `700`, `bold` |
| `line-height` | Line spacing | `1.5` (unitless recommended) |
| `font-style` | Italic | `italic`, `oblique` |
| `text-align` | Horizontal alignment | `left`, `center`, `right`, `justify` |
| `text-decoration` | Underline, etc. | `none`, `underline`, `line-through` |
| `text-transform` | Case | `uppercase`, `lowercase`, `capitalize` |
| `letter-spacing` | Space between characters | `0.05em` |
| `font-smoothing` | Rendering (non-standard) | `antialiased` |

### Font stacks

Always provide fallback families ending in a generic family:

```css
font-family: "Inter", system-ui, -apple-system, sans-serif;
```

### Variable fonts

Variable fonts allow a single font file to express multiple weights, widths, and styles:

```css
font-family: "Inter var";
font-weight: 345; /* any value 1-1000 */
font-variation-settings: "wght" 345, "wdth" 100;
```

> **Performance:** One variable font replaces multiple static font files, reducing HTTP requests.

---

## 7. Colors and Backgrounds

### Color formats

| Format | Example | Notes |
|--------|---------|-------|
| Named | `red`, `blue` | Limited set |
| Hex | `#ff5733`, `#f53` | Common, compact |
| RGB | `rgb(255, 87, 51)` | Explicit channels |
| RGBA | `rgba(255, 87, 51, 0.5)` | Alpha channel |
| HSL | `hsl(14, 100%, 60%)` | Intuitive hue/saturation/lightness |
| HSLA | `hsla(14, 100%, 60%, 0.5)` | HSL with alpha |
| OKLCH / OKLAB | `oklch(65% 0.2 20)` | Perceptually uniform, modern |
| `currentColor` | `currentColor` | References current `color` value |

### Modern color (OKLCH)

```css
.button {
  background: oklch(65% 0.2 25);
  color: oklch(100% 0 0);
}
```

OKLCH matches human perception better than RGB/HSL — lightness changes are uniform, making dark mode and accessibility easier.

### Backgrounds

```css
.hero {
  background-color: #0a0a0a;
  background-image: url("bg.jpg"), linear-gradient(180deg, #0000, #0a0a0a);
  background-size: cover;
  background-position: center;
  background-repeat: no-repeat;
  background-attachment: fixed;
}
```

Use the shorthand `background` carefully — order matters and omitted values reset to defaults.

---

## 8. Positioning and Layout Flow

### Position values

| Value | Behavior | Removed from flow? |
|-------|----------|-------------------|
| `static` (default) | Normal document flow | No |
| `relative` | Normal flow, offset from normal position | No |
| `absolute` | Positioned relative to nearest positioned ancestor | Yes |
| `fixed` | Positioned relative to viewport | Yes |
| `sticky` | Toggles between relative and fixed based on scroll | No |

### Example: positioning

```css
.card {
  position: relative;
}

.badge {
  position: absolute;
  top: -10px;
  right: -10px;
}

.navbar {
  position: sticky;
  top: 0;
  z-index: 100;
}

.modal-backdrop {
  position: fixed;
  inset: 0; /* shorthand for top/right/bottom/left */
}
```

### `z-index`

Controls stacking order on the z-axis. Only works on positioned elements (`position` not `static`). Creates a stacking context when not `auto`.

```css
.modal { z-index: 1000; }
.dropdown { z-index: 100; }
.tooltip { z-index: 2000; }
```

> **Best practice:** Use a z-index scale (e.g., 10, 100, 1000, 10000) defined in design tokens rather than magic numbers.

### Display values

| Value | Purpose |
|-------|---------|
| `block` | Full-width, new line |
| `inline` | Flows with text, no width/height respect |
| `inline-block` | Inline flow but respects box model |
| `flex` | Flexbox layout |
| `grid` | Grid layout |
| `none` | Removed from rendering entirely |

---

## 9. Flexbox

**Flexbox** (Flexible Box Layout) is a one-dimensional layout model for arranging items in a row or column. Ideal for components, navigation, and centering.

### Flex container properties

```css
.container {
  display: flex;
  flex-direction: row;       /* row | row-reverse | column | column-reverse */
  flex-wrap: wrap;           /* nowrap | wrap | wrap-reverse */
  justify-content: center;   /* flex-start | center | flex-end | space-between | space-around | space-evenly */
  align-items: center;       /* stretch | center | flex-start | flex-end | baseline */
  align-content: stretch;    /* space distribution of lines (multi-line) */
  gap: 1rem;                 /* gap between items */
}
```

### Flex item properties

```css
.item {
  flex: 1 1 auto;            /* shorthand: grow shrink basis */
  flex-grow: 1;              /* ability to grow */
  flex-shrink: 1;            /* ability to shrink */
  flex-basis: auto;          /* initial size before distribution */
  align-self: center;        /* override align-items for this item */
  order: -1;                 /* visual order (doesn't affect DOM) */
}
```

### Flexbox axis diagram

```
Main axis (row):   → → → →
Cross axis:        ↓ ↓ ↓ ↓

.container {
  display: flex;
  flex-direction: row;   /* main axis = horizontal */
  justify-content: space-between;  /* space along main axis */
  align-items: center;   /* align along cross axis */
}
```

### Common Flexbox patterns

**Center a single item:**
```css
.parent { display: flex; justify-content: center; align-items: center; }
```

**Equal-width columns:**
```css
.column { flex: 1; }
```

**Sticky footer:**
```css
body { display: flex; flex-direction: column; min-height: 100vh; }
main { flex: 1; }
```

> **Rule:** Use Flexbox for one-dimensional layouts (a row OR a column). Use Grid for two-dimensional layouts (rows AND columns).

---

## 10. CSS Grid

**CSS Grid** is a two-dimensional layout system for rows and columns simultaneously. Ideal for page layouts, galleries, and complex card arrangements.

### Grid container properties

```css
.grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  grid-template-rows: auto;
  gap: 1rem;
  justify-items: stretch;    /* horizontal alignment of items */
  align-items: stretch;      /* vertical alignment of items */
}
```

### Grid item properties

```css
.item {
  grid-column: 1 / 3;        /* start / end line */
  grid-row: 1 / 2;
  grid-area: 1 / 1 / 2 / 4;  /* row-start / col-start / row-end / col-end */
  justify-self: center;
  align-self: center;
}
```

### Grid template areas (named layout)

```css
.container {
  display: grid;
  grid-template-areas:
    "header  header  header"
    "sidebar main    main"
    "footer  footer  footer";
  grid-template-columns: 1fr 3fr;
  grid-template-rows: auto 1fr auto;
}

.header { grid-area: header; }
.sidebar { grid-area: sidebar; }
.main { grid-area: main; }
footer { grid-area: footer; }
```

### `fr` unit

`fr` represents a fraction of the available space:

```css
grid-template-columns: 1fr 2fr 1fr; /* second column is twice as wide */
```

### Grid vs. Flexbox

| | Grid | Flexbox |
|---|------|---------|
| Dimensions | Two-dimensional (rows + columns) | One-dimensional (row OR column) |
| Best for | Page layouts, overall structure | Components, alignment, distribution |
| Approach | Container-first | Item-first |

---

## 11. Responsive Design and Media Queries

Responsive design adapts layout to different screen sizes using fluid units, flexible layouts, and media queries.

### Media queries

```css
/* Base styles (mobile first) */
.card {
  padding: 1rem;
  font-size: 1rem;
}

/* Tablet and up */
@media (min-width: 640px) {
  .card {
    padding: 1.5rem;
    font-size: 1.125rem;
  }
}

/* Desktop and up */
@media (min-width: 1024px) {
  .card {
    padding: 2rem;
    grid-template-columns: 1fr 1fr;
  }
}
```

### Mobile-first approach

Write base styles for small screens, then layer enhancements with `min-width` media queries. This reduces code and avoids overriding.

### Breakpoints

Use design-system breakpoints tied to your layout, not device names:

```css
/* Example tokens */
--breakpoint-sm: 640px;
--breakpoint-md: 1024px;
--breakpoint-lg: 1280px;
```

### Container queries (modern)

Container queries let components respond to their parent's size, not the viewport:

```css
.card-container {
  container-type: inline-size;
}

@container (min-width: 400px) {
  .card {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
```

> **Best practice:** Mobile-first + `min-width` queries. Use container queries for component-level responsiveness.

---

## 12. Custom Properties (CSS Variables)

Custom properties store reusable values and support dynamic theming.

### Definition and usage

```css
:root {
  --color-primary: #2563eb;
  --color-primary-dark: #1d4ed8;
  --spacing-unit: 1rem;
  --radius-md: 0.5rem;
  --font-sans: system-ui, sans-serif;
}

.button {
  background-color: var(--color-primary);
  color: white;
  padding: calc(var(--spacing-unit) * 0.5) var(--spacing-unit);
  border-radius: var(--radius-md);
  font-family: var(--font-sans);
}
```

### Fallback values

```css
.box {
  padding: var(--custom-padding, 1rem);
}
```

### Dynamic theming (dark mode)

```css
:root {
  --bg: #ffffff;
  --fg: #111827;
}

@media (prefers-color-scheme: dark) {
  :root {
    --bg: #111827;
    --fg: #f9fafb;
  }
}

body {
  background-color: var(--bg);
  color: var(--fg);
}
```

JavaScript can read/write custom properties for runtime theming:

```javascript
document.documentElement.style.setProperty('--color-primary', '#dc2626');
```

> **Best practice:** Define tokens in `:root`; use them consistently. Prefer semantic names (`--color-primary`) over literal names (`--color-blue`).

---

## 13. Pseudo-Classes and Pseudo-Elements

### Pseudo-classes (element state)

| Pseudo-class | Matches | Example |
|--------------|---------|---------|
| `:hover` | Mouse over | `a:hover` |
| `:focus` | Keyboard focus | `button:focus` |
| `:focus-visible` | Focus via keyboard | `button:focus-visible` |
| `:active` | Being activated | `button:active` |
| `:visited` | Visited link | `a:visited` |
| `:nth-child(n)` | nth child of parent | `li:nth-child(2n)` (even) |
| `:first-child` / `:last-child` | First/last child | `li:first-child` |
| `:not(selector)` | Negation | `input:not([type="hidden"])` |
| `:is(...)` / `:where(...)` | Forgiveness grouping | `:is(h1, h2, h3)` |
| `:disabled` / `:enabled` | Form state | `button:disabled` |
| `:checked` | Checked input | `input[type="checkbox"]:checked` |

```css
/* Focus ring for keyboard users, not mouse */
button:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}
```

### Pseudo-elements (target parts of an element)

| Pseudo-element | Purpose | Example |
|----------------|---------|---------|
| `::before` | Insert content before | `.card::before` |
| `::after` | Insert content after | `.card::after` |
| `::first-letter` | First letter of text | `p::first-letter` |
| `::first-line` | First line of text | `p::first-line` |
| `::selection` | Selected text | `::selection { background: #2563eb; }` |
| `::placeholder` | Placeholder text | `input::placeholder` |

```css
.button::before {
  content: "";
  display: inline-block;
  width: 1rem;
  height: 1rem;
  background: url("icon.svg");
  margin-right: 0.5rem;
}
```

> **Note:** `::before`/`::after` require the `content` property (even if empty: `content: ""`).

---

## 14. Transitions, Transforms, and Animations

### Transitions

Smoothly change property values over time:

```css
.button {
  transition: background-color 0.2s ease, transform 0.1s ease;
}

.button:hover {
  background-color: #1d4ed8;
  transform: translateY(-1px);
}
```

Transition shorthand: `transition: property duration timing-function delay`.

### Transforms

Modify element geometry without affecting document flow:

```css
.card:hover {
  transform: translateY(-4px) scale(1.02);
}

.flip {
  transform: rotateY(180deg);
}
```

Transform functions: `translate()`, `rotate()`, `scale()`, `skew()`, `matrix()`.

### Animations

Keyframe-based animations:

```css
@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

.splash {
  animation: fadeIn 0.6s ease-out forwards;
}
```

Animation properties: `animation-name`, `animation-duration`, `animation-timing-function`, `animation-delay`, `animation-iteration-count`, `animation-direction`, `animation-fill-mode`.

### Performance

- Animate `transform` and `opacity` only — they are compositor-only and don't trigger layout/paint.
- Avoid animating `top`, `left`, `width`, `height` (triggers layout).

---

## 15. CSS Architecture and Methodologies

### Methodologies

| Methodology | Core idea |
|-------------|-----------|
| **BEM** | Block__Element--Modifier naming (`.card__title--featured`) |
| **SMACSS** | Categorize into base, layout, module, state, theme |
| **OOCSS** | Separate structure from skin, container from content |
| **ITCSS** | Inverted triangle: generic → elements → objects → components → utilities |
| **Utility-first** | Compose tiny single-purpose classes (`p-4`, `text-center`) |

### BEM example

```html
<nav class="nav nav--primary">
  <ul class="nav__list">
    <li class="nav__item">
      <a href="/" class="nav__link nav__link--active">Home</a>
    </li>
  </ul>
</nav>
```

```css
.nav { padding: 1rem; }
.nav__list { list-style: none; display: flex; gap: 1rem; }
.nav__link { text-decoration: none; color: inherit; }
.nav__link--active { font-weight: 700; color: #2563eb; }
```

### CSS Modules / scoped styles

CSS Modules scope class names to a file, preventing collisions:

```css
/* Button.module.css */
.root { padding: 0.5rem 1rem; }
.primary { background: #2563eb; }
```

```javascript
import styles from './Button.module.css';
<button className={`${styles.root} ${styles.primary}`}>Save</button>
```

### Utility-first (Tailwind-style)

```html
<button class="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700">
  Save
</button>
```

> **Recommendation:** Choose one methodology and apply it consistently. BEM suits component libraries; utility-first suits rapid UI development; CSS Modules suit React component scoping.

---

## 16. CSS Performance and Optimization

### Critical rendering path

CSS blocks rendering. The browser must download and parse CSS before painting (render-blocking).

### Optimization strategies

| Technique | Benefit |
|-----------|---------|
| Minify CSS | Smaller download |
| Remove unused CSS (PurgeCSS, uncss) | Smaller bundles |
| Critical CSS inline | Above-the-fold paints sooner |
| Defer non-critical CSS (`media="print"` then `onload`) | Non-blocking |
| Limit `@import` | Blocks parallel downloads |
| Reduce selector complexity | Faster matching |
| Use `transform`/`opacity` for animations | Compositor-only, no layout |

### Selector performance

Browsers match selectors right-to-left:

```css
/* Expensive: every element checked for .sidebar ancestor */
.sidebar * { ... }

/* Better: direct class on target */
.sidebar-item { ... }
```

### Loading CSS

```html
<!-- Render-blocking (normal) -->
<link rel="stylesheet" href="styles.css">

<!-- Non-blocking: load as print, then switch to screen on load -->
<link rel="stylesheet" href="non-critical.css" media="print" onload="this.media='all'">
```

---

## 17. Debugging CSS

### Browser DevTools

- **Elements panel:** Inspect computed styles, box model, applied rules, overridden styles (struck through).
- **Styles pane:** Toggle classes, edit values live, see active pseudo-classes (`:hover` can be forced).
- **Layout panel:** Visualize Flexbox and Grid containers (Firefox has excellent grid/flex inspectors).
- **Computed panel:** See final resolved values after cascade.

### Common issues and fixes

| Issue | Likely cause | Fix |
|-------|--------------|-----|
| Element not styled | Specificity conflict | Increase selector specificity or use later source order |
| Layout broken | Forgotten `box-sizing` | Set `box-sizing: border-box` globally |
| Float parent collapses | Float removed from flow | Use `overflow: auto` or Flexbox/Grid instead |
| Centering fails | Wrong axis | Use `display: flex; justify-content: center; align-items: center;` |
| Mobile layout zoomed | Missing viewport meta | `<meta name="viewport" content="width=device-width, initial-scale=1.0">` |

### Forcing states in DevTools

- Chrome: `:hov` button in Styles pane to toggle `:hover`, `:focus`, `:active`, `:visited`
- Firefox: Layout panel for Grid/Flex visualization

---

## 18. Practical Examples

### 18.1 Responsive card layout (Flexbox fallback, Grid enhancement)

```html
<article class="card">
  <div class="card__image"></div>
  <div class="card__body">
    <h2 class="card__title">Product Title</h2>
    <p class="card__text">Description...</p>
    <button class="card__button">Add to cart</button>
  </div>
</article>
```

```css
.card {
  display: grid;
  grid-template-columns: 1fr;           /* mobile: single column */
  gap: 1rem;
  max-width: 400px;
  border: 1px solid #e5e7eb;
  border-radius: var(--radius-md);
  overflow: hidden;
}

.card__image {
  aspect-ratio: 16 / 9;
  background: #e5e7eb;
}

@media (min-width: 640px) {
  .card {
    grid-template-columns: 1fr 1fr;     /* desktop: image | text side by side */
    gap: 1.5rem;
  }
}

.card__button {
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.5rem 1rem;
  background: var(--color-primary);
  color: white;
  border: none;
  border-radius: var(--radius-md);
  font-family: inherit;
  cursor: pointer;
}

.card__button:hover {
  background: var(--color-primary-dark);
}

.card__button:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}
```

### 18.2 Dark mode toggle with custom properties

```css
:root {
  --bg: #ffffff;
  --fg: #111827;
  --muted: #6b7280;
  --border: #e5e7eb;
}

[data-theme="dark"] {
  --bg: #111827;
  --fg: #f9fafb;
  --muted: #9ca3af;
  --border: #374151;
}

body {
  background-color: var(--bg);
  color: var(--fg);
  transition: background-color 0.2s, color 0.2s;
}

.card {
  border: 1px solid var(--border);
  background: var(--bg);
}
```

```javascript
// Toggle theme
const toggle = document.getElementById('theme-toggle');
toggle.addEventListener('click', () => {
  const html = document.documentElement;
  const isDark = html.getAttribute('data-theme') === 'dark';
  html.setAttribute('data-theme', isDark ? 'light' : 'dark');
});
```

### 18.3 Flexbox navigation bar

```html
<nav class="nav">
  <a href="/" class="nav__logo">Brand</a>
  <ul class="nav__list">
    <li class="nav__item"><a href="/products" class="nav__link">Products</a></li>
    <li class="nav__item"><a href="/about" class="nav__link">About</a></li>
  </ul>
  <div class="nav__actions">
    <button class="nav__button">Sign in</button>
  </div>
</nav>
```

```css
.nav {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1rem;
  border-bottom: 1px solid var(--border);
}

.nav__list {
  display: flex;
  gap: 1.5rem;
  list-style: none;
  margin: 0;
  padding: 0;
}

.nav__link {
  text-decoration: none;
  color: var(--fg);
}

.nav__link:hover {
  color: var(--color-primary);
}

.nav__actions {
  margin-left: auto;
  display: flex;
  gap: 1rem;
}
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What does CSS stand for?**
**A:** CSS stands for Cascading Style Sheets, a stylesheet language used to describe the presentation of HTML or XML documents.

---

**Q2. What is the difference between HTML and CSS?**
**A:** HTML defines the structure and meaning (semantics) of a page; CSS defines the presentation (colors, layout, fonts, spacing).

---

**Q3. What is the box model?**
**A:** The box model describes each element as a rectangular box composed of content, padding, border, and margin, in that order from inside out.

---

**Q4. What does `box-sizing: border-box` do?**
**A:** It makes the `width` and `height` properties include content, padding, and border, so declared sizes match the visible box size rather than excluding padding/border.

---

**Q5. What is a CSS class selector?**
**A:** A class selector (`.class-name`) targets all elements with that class attribute and is the most common, reusable way to style elements.

---

**Q6. What is specificity?**
**A:** Specificity is a weight assigned to CSS selectors that determines which rule wins when multiple rules target the same element. Inline styles > IDs > classes/attributes/pseudo-classes > elements.

---

**Q7. What is the cascade?**
**A:** The cascade is the process CSS uses to resolve conflicting declarations by considering origin/importance, specificity, and source order.

---

**Q8. What does `display: flex` do?**
**A:** It turns an element into a flex container, enabling one-dimensional layout of its children along a main axis (row or column) with alignment controls.

---

**Q9. What does `display: grid` do?**
**A:** It turns an element into a grid container, enabling two-dimensional layout of children across rows and columns simultaneously.

---

**Q10. What is a media query?**
**A:** A media query (`@media`) applies CSS only when a condition is met, such as a minimum viewport width, enabling responsive design.

---

**Q11. What is `rem` and how does it differ from `em`?**
**A:** `rem` is relative to the root (`html`) font-size; `em` is relative to the element's own font-size (or parent for some properties). `rem` is more predictable for global spacing.

---

**Q12. What are CSS custom properties?**
**A:** Custom properties (CSS variables), defined with `--name` and read with `var(--name)`, store reusable values and support dynamic theming.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `!important` and higher specificity?**
**A:** `!important` overrides normal specificity and source-order rules (except another `!important` with higher specificity), but it makes future overrides difficult and should be avoided.

---

**Q14. What is margin collapsing?**
**A:** Vertical margins between adjacent block elements collapse into a single margin equal to the larger of the two; horizontal margins do not collapse.

---

**Q15. What is `position: sticky` and how does it work?**
**A:** `sticky` toggles between `relative` and `fixed` based on scroll position; an element sticks to a threshold (e.g., `top: 0`) once the user scrolls past it.

---

**Q16. What is the difference between `flex-start`, `center`, and `space-between` in `justify-content`?**
**A:** `flex-start` packs items at the start, `center` centers them, `space-between` distributes them evenly with the first at the start and last at the end.

---

**Q17. What is the `fr` unit in CSS Grid?**
**A:** `fr` (fraction) represents a share of the available space; `1fr 2fr` divides space into three parts with the second column twice as wide.

---

**Q18. What are CSS Grid template areas?**
**A:** `grid-template-areas` lets you name layout regions in a string grid and assign elements to them via `grid-area`, making layouts readable.

---

**Q19. What is mobile-first CSS?**
**A:** Mobile-first means writing base styles for small screens and layering enhancements with `min-width` media queries for larger screens.

---

**Q20. What is the difference between `opacity` and `visibility: hidden`?**
**A:** `opacity: 0` makes an element invisible but still interactive and in layout flow; `visibility: hidden` hides it and removes interaction but preserves layout space; `display: none` removes it entirely.

---

**Q21. What is `aspect-ratio` and why is it useful?**
**A:** `aspect-ratio` defines the width-to-height ratio of an element (e.g., `16 / 9`), reserving space and preventing layout shift as content loads.

---

**Q22. What is a CSS custom property fallback?**
**A:** `var(--name, fallback)` uses the fallback value if the custom property is undefined, e.g., `padding: var(--pad, 1rem)`.

---

**Q23. What does the `content` property do?**
**A:** `content` is required for `::before` and `::after` pseudo-elements; it inserts generated content (text, image, or empty string `""`).

---

**Q24. What is `currentColor`?**
**A:** `currentColor` resolves to the value of the element's `color` property, useful for making borders or SVG icons match text color automatically.

---

**Q25. What is a CSS reset?**
**A:** A CSS reset neutralizes browser-default styling (margins, paddings, font sizes) so styles are consistent across browsers.

---

**Q26. What is the difference between `transition` and `animation`?**
**A:** `transition` animates property changes between two states (triggered by hover/class); `animation` uses `@keyframes` for multi-step, looping, or complex motion.

---

**Q27. What is `prefers-color-scheme`?**
**A:** A media feature (`@media (prefers-color-scheme: dark)`) that detects the user's OS color preference for automatic dark mode.

---

**Q28. What are logical properties?**
**A:** Logical properties (`margin-inline-start`, `padding-block-end`) adapt to writing direction (LTR/RTL) instead of physical left/right/top/bottom.

---

**Q29. What is `clamp()`?**
**A:** `clamp(min, preferred, max)` clamps a value between a minimum and maximum, useful for fluid typography: `font-size: clamp(1rem, 2.5vw, 2rem);`

---

**Q30. What is `contain` in CSS?**
**A:** The `contain` property isolates an element's subtree (layout, style, paint) from the rest of the page, enabling browser optimizations.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does the browser resolve conflicting CSS declarations?**
**A:** It applies the cascade: origin/importance first, then specificity, then source order (later wins among equal specificity).

---

**Q32. What is a stacking context and how is it created?**
**A:** A stacking context is a three-dimensional conceptual layering of elements. It is created by `z-index` on positioned elements, `opacity` < 1, `transform`, `filter`, and certain other properties.

---

**Q33. What is the difference between `::before` and `:before`?**
**A:** `::before` (double colon) is the modern pseudo-element syntax; `:before` (single colon) is the legacy CSS2 syntax still supported for compatibility.

---

**Q34. What is `contain: layout` used for?**
**A:** `contain: layout` tells the browser that an element's layout is independent of the rest of the page, allowing layout optimizations and preventing reflow outside the element.

---

**Q35. What is cascade layers (`@layer`) and why use them?**
**A:** Cascade layers (`@layer`) let you explicitly define cascade precedence groups (e.g., reset, base, components, utilities) so utility classes don't accidentally override component styles due to source order.

---

**Q36. What is `:is()` vs `:where()`?**
**A:** `:is()` takes the specificity of its most specific argument; `:where()` always has zero specificity. Use `:where()` when you want easy override without specificity wars.

---

**Q37. What is the `:has()` selector and what does it enable?**
**A:** `:has()` is a relational "parent selector" that styles an element based on its descendants (e.g., `card:has(> .featured)`), previously only possible with JavaScript.

---

**Q38. What are container queries and how do they differ from media queries?**
**A:** Container queries (`@container`) style elements based on their parent container's size rather than the viewport, enabling truly reusable responsive components.

---

**Q39. What is `subgrid` in CSS Grid?**
**A:** `subgrid` lets a grid item inherit its parent's grid track definitions, aligning nested grids with the outer grid's columns/rows.

---

**Q40. How do you reduce render-blocking CSS?**
**A:** Inline critical CSS for above-the-fold content, defer non-critical CSS with `media="print"` + `onload`, remove unused CSS, and avoid `@import`.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A layout works on desktop but breaks on mobile — elements overflow the screen. How do you fix it?**
**A:**
1. Add `<meta name="viewport" content="width=device-width, initial-scale=1.0">` to `<head>`.
2. Switch to relative units (`%`, `rem`, `vw`) instead of fixed `px` widths.
3. Use `max-width: 100%` on images and media so they never exceed their container.
4. Replace fixed-width layouts with Flexbox or Grid with `flex-wrap: wrap` or `auto-fit`/`minmax()`.
5. Add `min-width` media queries to stack columns on small screens.
6. Test with Chrome DevTools device toolbar and real devices.

---

**Q42. A component's styles leak and affect unrelated pages. How do you scope them?**
**A:**
1. Adopt a naming methodology (BEM) so class names are unique (`card__title` vs generic `.title`).
2. Use CSS Modules or styled-components to scope classes to a component file.
3. Avoid global element selectors (`h1 { ... }`) in component stylesheets; use classes.
4. If using utility-first, ensure utility class names don't collide with existing styles.
5. Audit with DevTools to find unintended matches and remove them.

---

**Q43. A dark mode toggle causes a flash of wrong theme on load. How do you fix it?**
**A:**
1. Read the theme preference (`localStorage` or `prefers-color-scheme`) before rendering, ideally in the HTML `<head>` or early inline script.
2. Apply the `data-theme` attribute to `<html>` before the body renders.
3. Use `transition` on `background-color`/`color` only after hydration to avoid animating the initial paint.
4. Avoid relying solely on JavaScript to set theme after DOMContentLoaded.

---

**Q44. CSS animations cause layout jank (stuttering) on low-end devices. What do you do?**
**A:**
1. Animate only `transform` and `opacity` (compositor-only properties).
2. Avoid animating `top`, `left`, `width`, `height`, `margin` (trigger layout).
3. Use `will-change: transform` on animated elements (sparingly).
4. Reduce animation duration and complexity; test on low-end devices.
5. Respect `prefers-reduced-motion` by disabling or simplifying animations.

---

**Q45. A `z-index` isn't working — an element still appears behind another. How do you debug it?**
**A:**
1. Confirm both elements are positioned (`position` not `static`).
2. Check if a parent creates a stacking context (`opacity`, `transform`, `filter`, `z-index`) that traps children.
3. Inspect stacking order in DevTools (Chrome Elements panel shows stacking context).
4. Move the element out of the trapped stacking context or raise the parent's `z-index`.
5. Use a defined z-index scale (10/100/1000) rather than arbitrary numbers like `999999`.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **CSS** | Cascading Style Sheets — stylesheet language for document presentation. |
| **Cascade** | Process resolving conflicting CSS declarations by importance, specificity, source order. |
| **Specificity** | Weight assigned to selectors to determine which rule applies. |
| **Box model** | Content, padding, border, margin composing every element. |
| **`border-box`** | Box-sizing where width/height include padding and border. |
| **Flexbox** | One-dimensional layout model (row or column). |
| **Grid** | Two-dimensional layout model (rows and columns). |
| **Media query** | Conditional CSS based on viewport or device features. |
| **Custom property** | CSS variable (`--name`, `var(--name)`). |
| **Pseudo-class** | Keyword representing element state (`:hover`, `:focus`). |
| **Pseudo-element** | Keyword targeting a part of an element (`::before`, `::after`). |
| **Specificity tuple** | (inline, ID, class/attribute/pseudo-class, element/pseudo-element). |
| **Stacking context** | Three-dimensional layering context for `z-index`. |
| **Logical properties** | Direction-aware properties (`margin-inline-start`, etc.). |
| **Container query** | Styles based on parent container size (`@container`). |
| **BEM** | Block__Element--Modifier naming methodology. |

---

## 21. Further Reading

- *CSS Secrets* — Lea Verou
- *CSS: The Definitive Guide* — Eric Meyer & Estelle Weyl
- [MDN Web Docs — CSS](https://developer.mozilla.org/en-US/docs/Web/CSS)
- [CSS-Tricks — A Complete Guide to Flexbox](https://css-tricks.com/snippets/css/a-guide-to-flexbox/)
- [CSS-Tricks — A Complete Guide to Grid](https://css-tricks.com/snippets/css/complete-guide-grid/)
- [W3C CSS Specifications](https://www.w3.org/Style/CSS/)
- [BEM Methodology](https://getbem.com/)
- [Open Props — Design tokens](https://open-props.style/)
- [Modern CSS Reset](https://www.joshwcomeau.com/css/custom-css-reset/)

---

### ✅ Summary

> **CSS** separates presentation from structure. Master the cascade, specificity, and inheritance; use `box-sizing: border-box`; prefer `rem` and logical properties for scalable, accessible design. Choose Flexbox for one-dimensional layouts and Grid for two-dimensional ones. Build mobile-first with `min-width` media queries, use custom properties for theming, and animate only `transform` and `opacity` for performance. Adopt a consistent methodology (BEM, CSS Modules, or utility-first) and debug with DevTools. Container queries and `:has()` now enable responsive, relational styling without JavaScript.

*End of document.*
