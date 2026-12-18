---
title: Accessibility (a11y) Fundamentals
topic: accessibility
role: frontend
license_note: Original engineering handbook material.
---

# Accessibility (a11y) Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on web accessibility (a11y) for frontend engineers. It covers the principles of accessible design, semantic HTML, ARIA, keyboard navigation, focus management, color contrast, forms, labels, images, tables, modals, skip links, testing with assistive technology, automated tooling (axe), WCAG conformance levels, and common patterns. It assumes familiarity with HTML/CSS/JavaScript but goes deep enough to be useful for building inclusive, production-quality interfaces. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Accessibility](#1-introduction-to-accessibility)
2. [Why Accessibility Matters](#2-why-accessibility-matters)
3. [WCAG Overview](#3-wcag-overview)
4. [POUR Principles](#4-pour-principles)
5. [Semantic HTML as the Foundation](#5-semantic-html-as-the-foundation)
6. [Keyboard Navigation and Focus Management](#6-keyboard-navigation-and-focus-management)
7. [ARIA (Accessible Rich Internet Applications)](#7-aria-accessible-rich-internet-applications)
8. [Color and Contrast](#8-color-and-contrast)
9. [Typography and Readability](#9-typography-and-readability)
10. [Images and Media](#10-images-and-media)
11. [Forms and Labels](#11-forms-and-labels)
12. [Tables](#12-tables)
13. [Modals and Dialogs](#13-modals-and-dialogs)
14. [Skip Links and Page Structure](#14-skip-links-and-page-structure)
15. [Live Regions and Dynamic Content](#15-live-regions-and-dynamic-content)
16. [Testing Accessibility](#16-testing-accessibility)
17. [Automated Tooling (axe)](#17-automated-tooling-axe)
18. [Screen Reader Testing](#18-screen-reader-testing)
19. [Common Accessibility Patterns](#19-common-accessibility-patterns)
20. [Accessibility and React/SPAs](#20-accessibility-and-react-spas)
21. [Legal and Policy Context](#21-legal-and-policy-context)
22. [Practical Examples](#22-practical-examples)
23. [Questions & Answers](#23-questions--answers)
24. [Glossary](#24-glossary)
25. [Further Reading](#25-further-reading)

---

## 1. Introduction to Accessibility

**Accessibility** (a11y — "a", eleven letters, "y") is the practice of designing and building websites and applications that people with disabilities can perceive, understand, navigate, and interact with. Disabilities include visual, auditory, motor, cognitive, speech, and neurological conditions, as well as temporary and situational limitations.

### What accessibility means

| User need | Example condition | Web impact |
|-----------|-------------------|------------|
| Visual | Blindness, low vision, color blindness | Screen readers, contrast, zoom |
| Auditory | Deafness, hard of hearing | Captions, transcripts |
| Motor | Tremors, limited dexterity, paralysis | Keyboard navigation, no precise timing |
| Cognitive | Dyslexia, ADHD, memory issues | Plain language, consistent navigation |
| Seizure | Photosensitive epilepsy | No flashing content |

### Accessibility benefits everyone

- Captions help people in loud environments and non-native speakers.
- High contrast helps people using phones in bright sunlight.
- Keyboard navigation helps power users and people with temporary injuries (broken arm).
- Clear headings help everyone scan content faster.

> **Principle:** Accessibility is not a feature for a small minority; it is quality that benefits all users.

---

## 2. Why Accessibility Matters

### Ethical and social reasons

The web is a fundamental resource for education, employment, government, commerce, healthcare, and social participation. Excluding people with disabilities from the web is a form of discrimination. Accessible design is a civil right.

### Legal requirements

| Region | Law/Standard | Key requirement |
|--------|--------------|-----------------|
| United States | ADA (Americans with Disabilities Act) | Places of public accommodation must be accessible (includes websites) |
| United States | Section 508 | Federal agencies and contractors must meet accessibility standards |
| European Union | EN 301 549 / Web Accessibility Directive | Public sector websites and apps must be accessible |
| United Kingdom | Equality Act 2010 | Service providers must make reasonable adjustments |
| Canada | ACA (Accessible Canada Act) | Federally regulated organizations must be accessible |
| Australia | DDA (Disability Discrimination Act) | Prohibits discrimination, including digital |

> **Note:** Accessibility lawsuits are increasing. In the U.S., thousands of ADA website accessibility lawsuits are filed annually. Building accessibly reduces legal risk.

### Business case

- **Market size:** Over 1 billion people worldwide live with some form of disability (WHO). Including friends and family, the accessible market is even larger.
- **SEO:** Semantic HTML and accessible structure improve search engine understanding.
- **Usability:** Accessible sites are easier to use for everyone.
- **Reputation:** Demonstrating inclusion builds trust.

---

## 3. WCAG Overview

**WCAG** (Web Content Accessibility Guidelines) is the international standard for web accessibility, published by the W3C Web Accessibility Initiative (WAI). The current version is WCAG 2.1, with WCAG 2.2 adding criteria, and WCAG 3 in draft.

### WCAG conformance levels

| Level | Meaning | Description |
|-------|---------|-------------|
| **A** | Minimum | Essential accessibility; some barriers remain |
| **AA** | Mid-range | Addresses the most common barriers; typical legal target |
| **AAA** | Highest | Enhanced accessibility; not always achievable for all content |

Most organizations and laws target **WCAG 2.1 AA** conformance.

### WCAG structure

WCAG is organized around four principles (POUR), with guidelines, success criteria, and sufficient/advisory techniques under each.

---

## 4. POUR Principles

### Perceivable

Users must be able to perceive content through at least one sense.

| Success criterion | Example |
|-------------------|---------|
| Text alternatives (1.1.1) | `` has `alt`, icons have labels |
| Captions (1.2.2) | Pre-recorded video has captions |
| Adaptable (1.3.1) | Information is not conveyed by color alone |
| Distinguishable (1.4.3) | Contrast ratio at least 4.5:1 for normal text |

### Operable

Users must be able to operate the interface.

| Success criterion | Example |
|-------------------|---------|
| Keyboard accessible (2.1.1) | All functionality works from a keyboard |
| No keyboard traps (2.1.2) | Users can enter and exit components |
| Enough time (2.2.1) | Users can turn off, adjust, or extend time limits |
| Seizures (2.3.1) | No content flashes more than three times per second |

### Understandable

Users must be able to understand content and operation.

| Success criterion | Example |
|-------------------|---------|
| Readable (3.1.1) | Page language identified (`lang` attribute) |
| Predictable (3.2.1) | Pages operate in predictable ways |
| Input assistance (3.3.x) | Errors identified, described, and suggestions given |

### Robust

Content must be robust enough to work with current and future assistive technologies.

| Success criterion | Example |
|-------------------|---------|
| Compatible (4.1.2) | Name, role, value exposed for UI components |
| Status messages (4.1.3) | Status updates announced to screen readers |

---

## 5. Semantic HTML as the Foundation

The most important accessibility practice is using native HTML elements correctly. Semantic elements carry built-in roles, states, and keyboard behavior that screen readers understand.

### Semantic element mapping

| Element | Implicit role | Keyboard behavior |
|---------|--------------|-------------------|
| `<button>` | button | Enter/Space activates |
| `<a href>` | link | Enter activates |
| `<input type="text">` | textbox | Typable |
| `<select>` | combobox | Arrow keys navigate options |
| `<nav>` | navigation | Landmark for screen readers |
| `<main>` | main | Landmark |
| `<header>` | banner | Landmark |
| `<footer>` | contentinfo | Landmark |
| `<article>` | article | Landmark |
| `<aside>` | complementary | Landmark |
| `<table>` | table | Structure announced |
| `<h1>`–`<h6>` | heading | Heading levels announced |

### Native vs. custom widgets

```html
<!-- Good: native button -->
<button type="button">Save</button>

<!-- Avoid: div pretending to be a button -->
<div onclick="save()" role="button" tabindex="0">Save</div>
```

If you must build a custom widget (e.g., a custom dropdown), you must replicate all native behavior:
- Keyboard activation (Enter/Space)
- Focus management
- ARIA role and states
- Screen reader announcements

> **Rule:** If a native HTML element provides the semantics and behavior you need, use it. ARIA is a supplement, not a replacement.

---

## 6. Keyboard Navigation and Focus Management

Many users cannot use a mouse and rely on the keyboard (Tab, Enter, Space, arrow keys, Escape).

### Tab order

The default tab order follows DOM order. Keep DOM order logical. Do not use `tabindex` values greater than 0 (they disrupt natural tab order).

```html
<!-- Good: natural order -->
<header>...</header>
<nav>...</nav>
<main>...</main>
<footer>...</footer>
```

### `tabindex` values

| Value | Meaning |
|-------|---------|
| `tabindex="0"` | Element is focusable in natural tab order |
| `tabindex="-1"` | Element is focusable only via JavaScript (`.focus()`) |
| `tabindex="3"` | Avoid — forces specific tab order |

### Focus outline

Never remove focus outlines (`outline: none`) without providing an alternative visible focus style.

```css
:focus-visible {
  outline: 3px solid #2563eb;
  outline-offset: 2px;
}
```

### Focus management patterns

| Pattern | Technique |
|---------|-----------|
| Skip link | Anchor at top of page to `#main` |
| Modal | Trap focus inside modal; return focus to trigger on close |
| Skip to content | `<a href="#main" class="skip-link">Skip to main content</a>` |
| Dynamic content | Move focus to new content (e.g., error message) |

### Skip link example

```html
<body>
  <a href="#main" class="skip-link">Skip to main content</a>
  <header>...</header>
  <main id="main">...</main>
</body>

<style>
.skip-link {
  position: absolute;
  top: -100px;
  left: 0;
  background: #000;
  color: #fff;
  padding: 8px;
  z-index: 1000;
  transition: top 0.3s;
}
.skip-link:focus {
  top: 0;
}
</style>
```

---

## 7. ARIA (Accessible Rich Internet Applications)

ARIA provides attributes to make custom widgets and dynamic content accessible to assistive technology.

### The five rules of ARIA

1. If a native HTML element provides the semantics, use it instead of repurposing an element and adding ARIA.
2. Do not change native semantics unless absolutely necessary.
3. All interactive ARIA controls must be keyboard accessible.
4. Do not use `role="presentation"` or `aria-hidden="true"` on focusable elements.
5. All interactive elements must have an accessible name.

### Common ARIA attributes

| Attribute | Purpose | Example |
|-----------|---------|---------|
| `aria-label` | Accessible name for element without visible text | `<button aria-label="Close">×</button>` |
| `aria-labelledby` | References another element that labels this one | `aria-labelledby="heading-id"` |
| `aria-describedby` | References descriptive text | `aria-describedby="error-msg"` |
| `aria-hidden="true"` | Hide from screen readers | Decorative icons |
| `aria-expanded` | Whether a collapsible is open | `<button aria-expanded="false">` |
| `aria-pressed` | Toggle button state | `<button aria-pressed="true">` |
| `aria-current` | Current page in navigation | `<a aria-current="page">` |
| `aria-live` | Region updates announced to screen reader | `aria-live="polite"` |
| `aria-required` | Field is required | `aria-required="true"` |
| `aria-invalid` | Field has validation error | `aria-invalid="true"` |
| `aria-controls` | Element controlled by this one | `aria-controls="menu-id"` |
| `aria-haspopup` | Indicates a popup menu/dialog | `aria-haspopup="true"` |

### Accessible name calculation

An element's accessible name comes from:
1. `aria-labelledby` (references visible text)
2. `aria-label` (explicit text)
3. Native HTML labeling (e.g., `<label for="id">`)
4. `title` attribute (last resort)
5. Text content (for buttons/links)

### ARIA roles

| Role | Use |
|------|-----|
| `role="button"` | Custom button |
| `role="link"` | Custom link |
| `role="checkbox"` | Custom checkbox |
| `role="menu"` / `role="menuitem"` | Custom menus |
| `role="dialog"` / `role="alertdialog"` | Custom modals |
| `role="tablist"` / `role="tab"` / `role="tabpanel"` | Custom tabs |
| `role="region"` / `aria-labelledby` | Landmark regions |
| `role="alert"` | Immediate announcement |
| `role="status"` | Polite announcement |
| `role="presentation"` / `role="none"` | Decorative table/image |

### ARIA live regions

```html
<!-- Polite: announced when user is idle -->
<div aria-live="polite" aria-atomic="true">
  Your changes have been saved.
</div>

<!-- Assertive: announced immediately (use sparingly) -->
<div aria-live="assertive">
  Error: connection lost.
</div>
```

---

## 8. Color and Contrast

### WCAG contrast requirements

| Text size | WCAG AA | WCAG AAA |
|-----------|---------|----------|
| Normal text (< 18pt or < 14pt bold) | 4.5:1 | 7:1 |
| Large text (≥ 18pt or ≥ 14pt bold) | 3:1 | 4.5:1 |
| UI components, graphical objects | 3:1 | — |

### Contrast examples

```css
/* Good: dark text on light background (meets AA) */
.text { color: #1a1a1a; background: #ffffff; }

/* Poor: gray text on white (fails AA for normal text) */
.poor { color: #999999; background: #ffffff; }
```

### Color should not be the only means of conveying information

```html
<!-- Bad: color only -->
<span style="color: red;">Required</span>

<!-- Good: color + text + icon -->
<span class="required" aria-label="Required field">Required</span>
```

### Testing contrast

Use browser DevTools (Elements panel → color picker shows contrast ratio), or tools like WebAIM Contrast Checker, Stark, or Contrast.

---

## 9. Typography and Readability

### Text sizing

- Use relative units (`rem`, `em`) so text respects user browser settings.
- Avoid `px` for font sizes (prevents user scaling in some browsers).
- Minimum readable size: 16px equivalent for body text.

```css
html { font-size: 100%; } /* respects user setting */
body { font-size: 1rem; }
h1 { font-size: 2rem; }
```

### Line height and spacing

- Line height: at least 1.5 for body text.
- Paragraph spacing: at least 2 × font size.
- Letter spacing: at least 0.12 × font size.
- Word spacing: at least 0.16 × font size.

```css
body {
  line-height: 1.5;
}
p {
  margin-bottom: 1.5em;
}
```

### Readability guidelines

- Left-align text for LTR languages (avoid justified text, which creates irregular spacing).
- Use plain language (short sentences, common words).
- Define abbreviations and acronyms on first use.
- Avoid italic blocks of text (harder to read for dyslexic users).
- Ensure text can be resized to 200% without loss of content or functionality.

---

## 10. Images and Media

### Alt text

| Image type | `alt` value |
|------------|-------------|
| Informative image | Concise description (`alt="Rising line chart showing growth"`) |
| Decorative image | Empty alt (`alt=""`) — screen readers skip it |
| Functional image (button/link) | Describe the action (`alt="Search"`, `alt="Submit application"`) |
| Complex image (chart, infographic) | Short alt + detailed description nearby or linked |
| Text in image | Avoid; if unavoidable, include the text in `alt` |

```html
<!-- Decorative -->
<img src="divider.png" alt="" />

<!-- Informative -->
<img src="chart.png" alt="Quarterly revenue increased 20% from Q1 to Q4" />

<!-- Functional -->
<button><img src="search-icon.svg" alt="Search"></button>
```

### Audio and video

- **Captions:** Pre-recorded video must have captions (WCAG 1.2.2).
- **Transcripts:** Audio content needs transcripts.
- **Audio description:** Visual-only information in video needs audio description (WCAG 1.2.5 for AA).
- **No autoplay with sound:** Or allow user to pause/stop/mute.

```html
<video controls poster="thumbnail.jpg">
  <source src="video.mp4" type="video/mp4">
  <track kind="captions" src="captions.vtt" srclang="en" label="English">
  <track kind="descriptions" src="descriptions.vtt" srclang="en" label="Audio descriptions">
  Your browser does not support the video element.
</video>
```

---

## 11. Forms and Labels

### Label every input

```html
<!-- Explicit label (best) -->
<label for="email">Email address</label>
<input type="email" id="email" name="email" required>

<!-- Implicit label -->
<label>
  Email address
  <input type="email" name="email" required>
</label>

<!-- aria-labelledby when no visible label -->
<input type="text" id="search" aria-labelledby="search-label">
<span id="search-label" class="visually-hidden">Search</span>
```

### Visually hidden labels

```css
.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  padding: 0;
  margin: -1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  border: 0;
}
```

### Required and invalid fields

```html
<label for="password">Password</label>
<input
  type="password"
  id="password"
  name="password"
  required
  aria-required="true"
  aria-describedby="password-hint password-error"
>
<span id="password-hint">At least 8 characters.</span>
<span id="password-error" role="alert" aria-live="polite"></span>
```

### Error handling

- Identify errors in text (not just color).
- Associate error messages with fields via `aria-describedby`.
- Set `aria-invalid="true"` on invalid fields.
- Move focus to the first error on form submission.
- Provide suggestions for correction.

### Autocomplete attributes

Help users complete forms faster (especially cognitive and motor disabilities):

```html
<input type="email" name="email" autocomplete="email">
<input type="password" name="password" autocomplete="current-password">
<input type="text" name="postal-code" autocomplete="postal-code">
<input type="tel" name="tel" autocomplete="tel">
```

---

## 12. Tables

Use tables only for tabular data, not layout.

### Accessible table structure

```html
<table>
  <caption>Monthly active users</caption>
  <thead>
    <tr>
      <th scope="col">Month</th>
      <th scope="col">Users</th>
      <th scope="col">Growth</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <th scope="row">January</th>
      <td>12,000</td>
      <td>+5%</td>
    </tr>
  </tbody>
</table>
```

| Element | Purpose |
|---------|---------|
| `<caption>` | Title/description of the table |
| `<th scope="col">` | Column header |
| `<th scope="row">` | Row header |
| `<thead>`, `<tbody>`, `<tfoot>` | Section groups |

---

## 13. Modals and Dialogs

### Native `<dialog>` (modern)

```html
<dialog id="my-dialog">
  <form method="dialog">
    <p>Are you sure?</p>
    <button type="submit" value="cancel">Cancel</button>
    <button type="submit" value="confirm">Confirm</button>
  </form>
</dialog>

<button onclick="document.getElementById('my-dialog').showModal()">Open</button>
```

### Custom dialog (ARIA pattern)

If not using `<dialog>`:

```html
<!-- Trigger -->
<button aria-haspopup="dialog" aria-controls="my-modal">Open modal</button>

<!-- Dialog -->
<div role="dialog" aria-modal="true" aria-labelledby="modal-title" id="my-modal" tabindex="-1">
  <h2 id="modal-title">Modal Title</h2>
  <p>Content</content>
  <button>Close</button>
</div>
```

### Dialog requirements

| Requirement | Implementation |
|-------------|----------------|
| Focus trap | Focus cannot escape the dialog while open |
| Focus on open | Focus moves to dialog (or first interactive element) |
| Focus return | Focus returns to trigger on close |
| Escape key | Closes dialog |
| `aria-modal="true"` | Tells screen readers content behind is inert |
| `aria-labelledby` | Names the dialog |

### Inert attribute

```html
<!-- Content behind modal is inert (not focusable/readable by SR) -->
<main inert>
  ...
</main>
<dialog>...</dialog>
```

---

## 14. Skip Links and Page Structure

### Skip link

A link at the very top of the page that lets keyboard users bypass repetitive navigation.

```html
<body>
  <a href="#main" class="skip-link">Skip to main content</a>
  <header>...</header>
  <nav>...</nav>
  <main id="main">...</main>
</body>
```

### Landmarks

Use landmark elements so screen reader users can navigate by region:

- `<header>` → banner
- `<nav>` → navigation
- `<main>` → main (one per page)
- `<footer>` → contentinfo
- `<aside>` → complementary
- `<article>` → article
- `<section>` → region (needs `aria-label`)

### Headings

- One `<h1>` per page.
- Do not skip heading levels (h1 → h2 → h3, not h1 → h4).
- Headings describe content, not appearance.

```html
<h1>Page Title</h1>
<section>
  <h2>Section</h2>
  <section>
    <h3>Subsection</h3>
  </section>
</section>
```

---

## 15. Live Regions and Dynamic Content

When content changes without page reload, screen readers need to know.

### `aria-live`

| Value | Behavior | Use case |
|-------|----------|----------|
| `off` | No announcements | Default |
| `polite` | Announce when user idle | Status messages, non-critical updates |
| `assertive` | Announce immediately | Errors, critical alerts (use sparingly) |

### `aria-atomic`

- `aria-atomic="true"`: Announce the whole region content, not just changes.

### `aria-relevant`

- `aria-relevant="additions text"`: What types of changes to announce.

### Example

```html
<div aria-live="polite" aria-atomic="true" id="status"></div>

<script>
  document.getElementById('status').textContent = 'Item added to cart.';
</script>
```

### Focus vs. live region

- Use **focus management** when the user must interact with new content (e.g., open a modal, move focus to error message).
- Use **live regions** for informational updates the user doesn't need to act on immediately.

---

## 16. Testing Accessibility

### Manual testing checklist

- [ ] Navigate the entire site with keyboard only (Tab, Enter, Space, arrows, Escape).
- [ ] Focus is visible on all interactive elements.
- [ ] Focus does not get trapped.
- [ ] Images have appropriate `alt` text (or `alt=""` for decorative).
- [ ] Form fields have associated labels.
- [ ] Headings do not skip ranks.
- [ ] Color contrast meets WCAG AA (4.5:1 normal, 3:1 large).
- [ ] `lang` attribute on `<html>`.
- [ ] Skip link present and works.
- [ ] ARIA attributes used correctly and sparingly.
- [ ] Page works at 200% zoom without horizontal scrolling.
- [ ] Screen reader announces page title, headings, landmarks, and dynamic updates.

### Screen readers to test

| Platform | Screen reader |
|----------|---------------|
| Windows | NVDA (free), JAWS (commercial), Narrator (built-in) |
| macOS | VoiceOver (built-in) |
| iOS | VoiceOver (built-in) |
| Android | TalkBack (built-in) |

### Screen reader testing basics

- Turn off the screen or use screen curtain.
- Navigate by headings (H key), landmarks (R key in NVDA), links, form fields.
- Listen for announcements of buttons, links, images, and dynamic changes.
- Verify custom widgets announce role, state, and name correctly.

---

## 17. Automated Tooling (axe)

### jest-axe example

```javascript
import { configure, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';

configure({});
expect.extend(toHaveNoViolations);

test('page should not have accessibility violations', async () => {
  const { container } = render(<MyComponent />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### axe DevTools

Browser extension (Chrome, Firefox, Edge) that scans pages and highlights violations with fix suggestions.

### Lighthouse accessibility audit

Chrome DevTools → Lighthouse → Accessibility category. Scores 0–100 with specific failing elements.

### Limitations of automated testing

Automated tools catch roughly 30–40% of accessibility issues. They cannot test:
- Whether alt text is accurate/meaningful.
- Whether reading order is logical.
- Whether focus management is correct.
- Whether custom widgets behave correctly.
- Whether language is plain and understandable.

Manual testing with screen readers and keyboard is essential.

---

## 18. Screen Reader Testing

### NVDA (Windows, free)

- Install from nvaccess.org.
- `NVDA + Down arrow` → read next item.
- `NVDA + Tab` → move to next focusable.
- `H` → next heading, `Shift + H` → previous.
- `R` → next region/landmark.
- `Insert + F7` → elements list (links, headings, landmarks).

### VoiceOver (macOS/iOS)

- macOS: `Cmd + F5` to toggle.
- `Ctrl + Option + Right arrow` → navigate.
- `Ctrl + Option + U` → rotor (headings, links, landmarks).
- iOS: Settings → Accessibility → VoiceOver.

### TalkBack (Android)

- Settings → Accessibility → TalkBack.
- Swipe right/left to navigate.
- Double-tap to activate.

### What to listen for

- Buttons announce role ("button") and name ("Submit").
- Links announce role ("link") and destination.
- Images announce alt text (or skip if `alt=""`).
- Form errors announce when they appear (`aria-live`).
- Modal traps focus and announces dialog role.

---

## 19. Common Accessibility Patterns

### Toggle button (aria-pressed)

```html
<button aria-pressed="false" aria-label="Mute">
  🔊
</button>
```

```javascript
button.addEventListener('click', () => {
  const pressed = button.getAttribute('aria-pressed') === 'true';
  button.setAttribute('aria-pressed', String(!pressed));
});
```

### Disclosure / accordion (aria-expanded)

```html
<button aria-expanded="false" aria-controls="panel-1">
  Frequently asked questions
</button>
<div id="panel-1" hidden>
  <p>Answer content...</p>
</div>
```

### Tab interface

```html
<div role="tablist" aria-label="Product details">
  <button role="tab" aria-selected="true" aria-controls="tab-1" id="tab-1">Description</button>
  <button role="tab" aria-selected="false" aria-controls="tab-2">Reviews</button>
</div>
<div role="tabpanel" id="tab-1" aria-labelledby="tab-1">...</div>
<div role="tabpanel" id="tab-2" aria-labelledby="tab-2" hidden>...</div>
```

### Alert

```html
<div role="alert" aria-live="assertive">
  Your session will expire in 2 minutes.
</div>
```

### Skip link

(See Section 14.)

### Visually hidden text

(See Section 11.)

---

## 20. Accessibility and React/SPAs

### Focus management on route changes

When navigating between pages in a SPA, move focus to the new content (typically `<main>` or a heading).

```javascript
// React router example
function App() {
  const location = useLocation();
  const mainRef = useRef(null);

  useEffect(() => {
    mainRef.current?.focus();
  }, [location]);

  return (
    <main ref={mainRef} tabIndex="-1">
      {children}
    </main>
  );
}
```

### Dynamic titles

Update `<title>` on route changes so screen readers announce the new page:

```javascript
import { useLocation } from 'react-router-dom';
import { useEffect } from 'react';

function PageTitle() {
  const location = useLocation();
  useEffect(() => {
    document.title = location.pathname.split('/').pop() || 'Home';
  }, [location]);
  return null;
}
```

### Skip link in SPAs

Include a skip link at the top of the shell, and ensure it works across route changes.

### React-specific cautions

- Avoid `onClick` on `<div>` or `<span>` without role and keyboard support.
- Be careful with `dangerouslySetInnerHTML` (can bypass sanitization).
- Modal libraries should implement focus trapping and return focus automatically.
- Custom selects/dropdowns need full keyboard + ARIA implementation.

---

## 21. Legal and Policy Context

### Accessibility statement

Publish an accessibility statement on your site:
- Commitment to accessibility.
- Conformance level (e.g., WCAG 2.1 AA).
- Known limitations.
- Contact method for accessibility issues.
- Accommodation request process.

### VPAT (Voluntary Product Accessibility Template)

A document used (especially in government procurement) to report how a product meets Section 508 / EN 301 549 criteria.

### Testing in procurement

Many government and enterprise contracts require:
- WCAG 2.1 AA conformance.
- VPAT completion.
- Accessibility testing evidence.

---

## 22. Practical Examples

### 22.1 Accessible modal (React + dialog)

```jsx
import { useRef } from 'react';

export function Modal({ isOpen, onClose, children }) {
  const dialogRef = useRef(null);

  // Focus dialog on open
  // (In production, use useEffect with isOpen dependency)

  return (
    <>
      <button onClick={() => onClose(false)}>Open modal</button>
      {isOpen && (
        <dialog ref={dialogRef} aria-modal="true" aria-labelledby="modal-title" onClose={() => onClose(false)}>
          <h2 id="modal-title">Modal Title</h2>
          {children}
          <button onClick={() => onClose(false)}>Close</button>
        </dialog>
      )}
    </>
  );
}
```

### 22.2 Accessible form with validation

```jsx
function LoginForm() {
  const [error, setError] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!email) {
      setError('Email is required');
      emailRef.current.focus();
      return;
    }
    setError('');
  };

  return (
    <form onSubmit={handleSubmit} noValidate>
      <label htmlFor="email">Email address</label>
      <input
        id="email"
        ref={emailRef}
        type="email"
        required
        aria-required="true"
        aria-invalid={!!error}
        aria-describedby={error ? 'email-error' : undefined}
      />
      {error && <span id="email-error" role="alert">{error}</span>}
      <button type="submit">Sign in</button>
    </form>
  );
}
```

### 22.3 Skip link with focus styles

```html
<a href="#main" class="skip-link">Skip to main content</a>
<main id="main" tabIndex="-1">...</main>

<style>
.skip-link {
  position: absolute;
  top: -100px;
  left: 0;
  background: #000;
  color: #fff;
  padding: 8px;
  z-index: 1000;
  transition: top 0.3s;
}
.skip-link:focus {
  top: 0;
}
main:focus {
  outline: none;
}
</style>
```

---

## 23. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What does a11y mean?**
**A:** a11y is a numeronym for "accessibility" — "a", eleven letters, "y". It refers to making websites and applications usable by people with disabilities.

---

**Q2. What is WCAG?**
**A:** WCAG (Web Content Accessibility Guidelines) is the international standard for web accessibility, published by the W3C. It defines success criteria organized around four principles: Perceivable, Operable, Understandable, Robust (POUR).

---

**Q3. What are the WCAG conformance levels?**
**A:** A (minimum), AA (mid-range, typical legal target), and AAA (highest). Most organizations target WCAG 2.1 AA.

---

**Q4. What is semantic HTML and why does it matter for accessibility?**
**A:** Semantic HTML uses elements that convey meaning (`<button>`, `<nav>`, `<main>`, `<table>`). These elements have built-in roles, keyboard behavior, and screen reader support, reducing the need for ARIA.

---

**Q5. What is the difference between `<button>` and `<div onclick="...">`?**
**A:** `<button>` is natively focusable, keyboard-activated (Enter/Space), and announced as a button by screen readers. A `<div>` requires manual tabindex, role, keyboard handlers, and ARIA to achieve the same.

---

**Q6. What is a screen reader?**
**A:** A screen reader is assistive software that reads on-screen content aloud or converts it to braille. Examples: NVDA, JAWS, VoiceOver, TalkBack, Narrator.

---

**Q7. What is the `alt` attribute for decorative images?**
**A:** Use `alt=""` (empty) so screen readers skip decorative images. Do not omit `alt` entirely.

---

**Q8. What is `aria-hidden="true"`?**
**A:** It hides an element from screen readers while keeping it visible. Use for decorative content or duplicates already announced elsewhere. Never use it on focusable elements.

---

**Q9. What is a skip link?**
**A:** A skip link is an anchor at the top of the page (often visually hidden until focused) that lets keyboard users jump directly to main content, bypassing repetitive navigation.

---

**Q10. What is focus management?**
**A:** Focus management ensures keyboard focus moves logically: visible focus indicators, no focus traps, focus returns to triggers after modals close, and focus moves to new content (e.g., error messages).

---

**Q11. What is `aria-live`?**
**A:** `aria-live` marks a region as live so screen readers announce updates. `polite` waits until the user is idle; `assertive` interrupts immediately.

---

**Q12. What is WCAG AA contrast for normal text?**
**A:** 4.5:1 contrast ratio for normal text; 3:1 for large text (18pt+ or 14pt+ bold).

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What are the five rules of ARIA?**
**A:** (1) Use native HTML semantics when available. (2) Do not change native semantics unnecessarily. (3) All ARIA controls must be keyboard accessible. (4) Do not hide focusable elements with `aria-hidden` or `role="presentation"`. (5) All interactive elements must have an accessible name.

---

**Q14. What is an accessible name?**
**A:** The name assistive technology uses to identify an element, derived from `aria-labelledby`, `aria-label`, visible text, `<label>`, or `title` (in priority order).

---

**Q15. What is `aria-labelledby` vs `aria-label`?**
**A:** `aria-labelledby` references another element's ID that contains the visible label. `aria-label` provides the label text directly as an attribute.

---

**Q16. What is `aria-describedby`?**
**A:** It references an element that provides additional description (e.g., error hints, field help), announced after the label.

---

**Q17. What is `aria-expanded`?**
**A:** It indicates whether a collapsible element (menu, accordion, dropdown) is expanded or collapsed (`true`/`false`).

---

**Q18. What is `aria-modal="true"`?**
**A:** It indicates that a dialog is modal — content behind it is inert and should not be interacted with by screen reader users.

---

**Q19. What is `aria-controls`?**
**A:** It indicates that the current element controls another element (e.g., a button controlling a menu: `aria-controls="menu-id"`).

---

**Q20. What is `aria-haspopup`?**
**A:** It indicates that an element triggers a popup (menu, dialog, grid, listbox, tree). Values include `menu`, `listbox`, `tree`, `grid`, `dialog`, `true`.

---

**Q21. What is `role="presentation"` vs `role="none"`?**
**A:** Both hide an element's semantics from assistive technology. `none` is the modern HTML5 synonym for `presentation`. Use for decorative tables or images.

---

**Q22. What is `tabindex="0"` vs `tabindex="-1"`?**
**A:** `tabindex="0"` makes an element focusable in natural tab order. `tabindex="-1"` makes it focusable only via JavaScript `.focus()` (e.g., modal content, skip link targets).

---

**Q23. What is `tabindex` greater than 0 and why avoid it?**
**A:** `tabindex="1"` etc. force a specific tab order that overrides DOM order, creating confusing navigation. Avoid; rely on logical DOM order instead.

---

**Q24. What is `aria-invalid`?**
**A:** It indicates a form field has a validation error (`aria-invalid="true"`). Screen readers announce the field as invalid.

---

**Q25. What is `aria-required`?**
**A:** It indicates a form field is required (`aria-required="true"`). Prefer the native `required` attribute where possible.

---

**Q26. What is `role="alert"`?**
**A:** It marks an element as an alert, causing screen readers to announce its content immediately (assertive live region).

---

**Q27. What is `aria-current="page"`?**
**A:** It indicates the current page in a navigation set, so screen readers can tell users which page they are on.

---

**Q28. What is `aria-selected`?**
**A:** It indicates the selected state of a tab, list item, or grid cell (`true`/`false`).

---

**Q29. What is `aria-pressed`?**
**A:** It indicates the pressed state of a toggle button (`true`/`false`).

---

**Q30. What is `aria-busy`?**
**A:** It indicates an element is being updated (`aria-busy="true"`), so screen readers may wait before announcing changes.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you make a custom dropdown accessible?**
**A:**
1. Use `<button>` as the trigger with `aria-haspopup="listbox"` and `aria-expanded`.
2. Use `role="listbox"` for the container and `role="option"` for each option.
3. Manage `aria-selected` on the active option.
4. Support keyboard: Enter/Space to open, arrow keys to navigate, Enter to select, Escape to close.
5. Manage focus: move focus into the listbox on open, wrap arrow navigation, return focus to trigger on close.
6. Sync the visible label with `aria-labelledby` or update `aria-label`.

---

**Q32. How do you make a custom tab interface accessible?**
**A:**
1. Container: `role="tablist"` with `aria-label`.
2. Tabs: `role="tab"`, `aria-selected`, `aria-controls`, `tabindex` (0 for active, -1 for others).
3. Panels: `role="tabpanel"`, `aria-labelledby` pointing to the tab.
4. Keyboard: arrow keys move between tabs; Tab moves into/out of the tab panel.
5. Activate tabs on focus (automatic activation) or Enter/Space (manual activation).

---

**Q33. How do you test a custom widget with a screen reader?**
**A:**
1. Turn on the screen reader (NVDA, VoiceOver, TalkBack).
2. Navigate to the widget with Tab.
3. Listen for role, name, and state announcements.
4. Test all keyboard interactions (arrow keys, Enter, Space, Escape).
5. Verify focus traps and returns correctly.
6. Verify dynamic changes are announced (live regions).

---

**Q34. What is the difference between `polite` and `assertive` live regions?**
**A:** `polite` announcements wait until the user is idle; `assertive` announcements interrupt immediately. Use `assertive` only for critical, time-sensitive alerts.

---

**Q35. What is `aria-atomic`?**
**A:** It controls whether screen readers announce the entire live region (`true`) or only the changed part (`false`) when content updates.

---

**Q36. How do you handle focus in a React SPA on route changes?**
**A:** Move focus to a stable element (e.g., `<main tabIndex="-1">` or the page heading) after navigation using `useEffect` and route change events. Update `<title>` for screen readers.

---

**Q37. What is an accessibility statement?**
**A:** A public page describing an organization's accessibility commitment, conformance level (e.g., WCAG 2.1 AA), known limitations, and contact information for reporting issues.

---

**Q38. What is a VPAT?**
**A:** Voluntary Product Accessibility Template — a document used in procurement (especially government) to report how a product meets accessibility standards like Section 508 or EN 301 549.

---

**Q39. What is the relationship between `lang` and screen readers?**
**A:** The `lang` attribute on `<html>` tells screen readers which language pronunciation rules to apply. Missing or incorrect `lang` causes mispronunciation.

---

**Q40. How do you make a carousel accessible?**
**A:**
1. `role="region"` with `aria-label`.
2. Pause/play controls for auto-advance (`aria-pressed`).
3. Keyboard navigation between slides.
4. `aria-live="polite"` for slide change announcements.
5. Stop auto-advance on hover/focus.
6. Indicators with `aria-current="true"` for the active slide.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A screen-reader user reports that your custom menu button isn't announced properly. How do you fix it?**
**A:**
1. Inspect the element: is it a `<div>` or `<span>` styled as a button?
2. Replace it with a native `<button>` (correct role, keyboard focus, Enter/Space activation).
3. If custom, add `role="button"` and `aria-label` with a descriptive name.
4. Ensure `aria-expanded` reflects the menu state and toggles correctly.
5. Verify keyboard navigation: Tab reaches the button, Enter/Space opens the menu, Escape closes it and returns focus to the button.
6. Test with NVDA/JAWS/VoiceOver to confirm announcement.

---

**Q42. A modal opens but keyboard users get trapped outside it. How do you fix it?**
**A:**
1. Add `aria-modal="true"` and `role="dialog"` to the modal.
2. Implement a focus trap: when the user tabs past the last focusable element, wrap back to the first; when Shift+Tab at the first, wrap to the last.
3. Set focus to the modal (or its title) on open.
4. Restore focus to the trigger on close.
5. Bind Escape to close.
6. Test by tabbing through the modal and ensuring focus never escapes to the background page.

---

**Q43. Your form has required fields but screen-reader users don't know which are required. How do you fix it?**
**A:**
1. Use the native `required` attribute (announced by most screen readers).
2. Add `aria-required="true"` for explicitness.
3. Include "(required)" in the visible label text.
4. Associate error messages with `aria-describedby` and set `aria-invalid="true"` on invalid fields.
5. Move focus to the first invalid field on submit.
6. Do not rely on color alone (e.g., red asterisk) to indicate required fields.

---

**Q44. Your dynamic content updates via AJAX but screen-reader users don't hear the changes. How do you fix it?**
**A:**
1. Wrap the updating region in a container with `aria-live="polite"` (or `assertive` for critical errors).
2. Add `aria-atomic="true"` if the whole region should be re-announced.
3. Ensure the region exists in the DOM before content is injected (don't create the live region dynamically).
4. Test with a screen reader to confirm announcements occur without focus moving unexpectedly.

---

**Q45. Your color contrast fails WCAG AA. How do you remediate it systematically?**
**A:**
1. Audit all text/background pairs with a contrast checker or DevTools color picker.
2. Adjust foreground/background colors to meet 4.5:1 (normal) / 3:1 (large).
3. Update design system tokens (CSS variables) so changes propagate consistently.
4. Check UI components (buttons, borders, focus rings) for 3:1 contrast against adjacent colors.
5. Do not rely on color alone to convey meaning; add text, icons, or patterns.
6. Re-test with contrast tools and screen readers.

---

## 24. Glossary

| Term | Meaning |
|------|---------|
| **a11y** | Numeronym for accessibility ("a" + 11 letters + "y") |
| **WCAG** | Web Content Accessibility Guidelines (W3C standard) |
| **POUR** | Perceivable, Operable, Understandable, Robust — WCAG principles |
| **ARIA** | Accessible Rich Internet Applications — attributes for accessibility semantics |
| **Screen reader** | Assistive software that reads on-screen content (NVDA, JAWS, VoiceOver, TalkBack) |
| **Semantic HTML** | HTML that uses elements whose meaning describes the content |
| **Skip link** | Link at page top to bypass navigation and jump to main content |
| **Focus trap** | Mechanism keeping keyboard focus inside a component (e.g., modal) |
| **Live region** | Element whose changes are announced to screen readers (`aria-live`) |
| **Accessible name** | Name assistive technology uses to identify an element |
| **Landmark** | Semantic region (header, nav, main, footer, aside, etc.) for navigation |
| **Color contrast** | Luminance ratio between text and background |
| **VPAT** | Voluntary Product Accessibility Template |
| **ADA** | Americans with Disabilities Act (US civil rights law) |
| **Section 508** | US federal accessibility requirement for agencies and contractors |
| **EN 301 549** | European accessibility standard for ICT products and services |

---

## 25. Further Reading

- *A Web for Everyone* — Sarah Horton & Whitney Quesenbery
- *Inclusive Design Patterns* — Heydon Pickering
- *Accessibility for Everyone* — Laura Kalbag
- [W3C WAI — Web Accessibility Initiative](https://www.w3.org/WAI/)
- [WCAG 2.1 — W3C Recommendation](https://www.w3.org/TR/WCAG21/)
- [W3C ARIA Authoring Practices Guide (APG)](https://www.w3.org/WAI/ARIA/apg/)
- [WebAIM — WCAG Checklist](https://webaim.org/standards/wcag/checklist)
- [MDN Web Docs — Accessibility](https://developer.mozilla.org/en-US/docs/Web/Accessibility)
- [axe-core — Accessibility Testing Engine](https://github.com/dequelabs/axe-core)
- [Inclusive Components — Heydon Pickering](https://inclusive-components.design/)

---

### ✅ Summary

> **Accessibility** means building interfaces that everyone can use, regardless of ability. Start with semantic HTML — it provides the foundation of roles, keyboard behavior, and screen reader support. Use ARIA only to supplement what HTML cannot express, and follow the five rules of ARIA. Ensure keyboard operability, visible focus, logical heading and landmark structure, sufficient color contrast, and text alternatives for images. Manage focus carefully in modals and SPAs, announce dynamic updates with live regions, and test with both automated tools (axe, Lighthouse) and assistive technology (screen readers, keyboard-only). Target WCAG 2.1 AA, publish an accessibility statement, and treat accessibility as an ongoing quality practice, not a one-time checklist.

*End of document.*
