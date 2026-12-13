---
title: HTML & Semantic Web Fundamentals
topic: html-semantic

---

# HTML & Semantic Web Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on HTML and semantic web fundamentals for frontend engineers. It covers document structure, semantic elements, forms and validation, accessibility (ARIA), tables, media, metadata, microdata, SEO implications, debugging, and performance. It assumes no prior HTML knowledge but goes deep enough to be useful for building production-quality, accessible frontend interfaces. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to HTML](#1-introduction-to-html)
2. [Document Structure and DOCTYPE](#2-document-structure-and-doctype)
3. [Semantic HTML Elements](#3-semantic-html-elements)
4. [Headings, Sections, and Outlines](#4-headings-sections-and-outlines)
5. [Forms and Validation](#5-forms-and-validation)
6. [Tables](#6-tables)
7. [Media: Images, Audio, Video](#7-media-images-audio-video)
8. [Links and Navigation](#8-links-and-navigation)
9. [Lists](#9-lists)
10. [Metadata and SEO](#10-metadata-and-seo)
11. [Accessibility and ARIA](#11-accessibility-and-aria)
12. [Microdata and Structured Data](#12-microdata-and-structured-data)
13. [Embedding and iframes](#13-embedding-and-iframes)
14. [Custom Elements and Web Components (basics)](#14-custom-elements-and-web-components-basics)
15. [HTML Performance and Loading](#15-html-performance-and-loading)
16. [Debugging and Validation](#16-debugging-and-validation)
17. [Common Pitfalls and Best Practices](#17-common-pitfalls-and-best-practices)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to HTML

**HTML** (Hypertext Markup Language) is the standard markup language for creating web pages. It describes the structure of a document using elements, which the browser parses into a DOM (Document Object Model) tree and renders visually.

### What HTML is and isn't

- **HTML** defines structure and meaning (semantics): "this is a heading," "this is a paragraph," "this is a button."
- **CSS** defines presentation: colors, fonts, layout, spacing.
- **JavaScript** defines behavior: interactivity, animations, network requests.

Separation of concerns: HTML for structure, CSS for style, JavaScript for behavior. Inline styles and inline scripts break this separation and should be avoided in production.

### How a browser processes HTML

```
Network/HTML string
        │
        ▼
┌───────────────┐
│   Parsing     │  ← tokenize, build DOM tree
└───────────────┘
        │
        ▼
┌───────────────┐
│   CSSOM       │  ← parse CSS into CSS Object Model
└───────────────┘
        │
        ▼
┌───────────────┐      ┌───────────────┐
│  Render Tree  │ ◄─── │  DOM + CSSOM  │  (only visible nodes)
└───────────────┘      └───────────────┘
        │
        ▼
┌───────────────┐
│   Layout      │  ← compute geometry
└───────────────┘
        │
        ▼
┌───────────────┐
│   Paint       │  ← rasterize pixels
└───────────────┘
        │
        ▼
┌───────────────┐
│   Composite   │  ← layers to screen
└───────────────┘
```

### Key principles

- **Declarative:** you describe *what* you want, not *how* to draw it.
- **Fault-tolerant:** browsers attempt to render even invalid HTML (error recovery), but invalid markup produces unpredictable DOM trees.
- **Semantic:** elements carry meaning used by browsers, search engines, and assistive technology.

---

## 2. Document Structure and DOCTYPE

Every HTML document begins with a DOCTYPE declaration that tells the browser to use standards mode (as opposed to quirks mode, which emulates old browser bugs).

### Minimal valid HTML document

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Page Title</title>
  </head>
  <body>
    <h1>Hello, world</h1>
    <p>This is a paragraph.</p>
  </body>
</html>
```

### Essential `<head>` elements

| Element | Purpose | Required? |
|---------|---------|-----------|
| `<!DOCTYPE html>` | Triggers standards mode | Yes |
| `<html lang="en">` | Root element; language for screen readers | Yes (lang recommended) |
| `<head>` | Metadata container | Yes |
| `<meta charset="utf-8">` | Character encoding (UTF-8) | Yes |
| `<meta name="viewport">` | Mobile viewport scaling | Yes (for responsive sites) |
| `<title>` | Document title (tab, bookmarks, SEO) | Yes |
| `<meta name="description">` | Search result snippet | Recommended |
| `<link rel="stylesheet">` | Link CSS | As needed |
| `<script>` | Link or embed JavaScript | As needed |

### `lang` attribute importance

```html
<!-- Good: screen readers use this for pronunciation rules -->
<html lang="en">

<!-- Good: mixed-language page with a Spanish section -->
<p>Welcome <span lang="es">bienvenido</span> to our site.</p>
```

> **Caveat:** Omitting `lang` causes screen readers to default to the user's system language, which may mispronounce content.

### Character encoding

Always declare UTF-8 as the first thing in `<head>` (before `<title>`), so the browser interprets bytes correctly before reading the title:

```html
<meta charset="utf-8">
```

> Placing `<meta charset>` late can cause the browser to re-parse the document after encountering non-ASCII characters, wasting work.

---

## 3. Semantic HTML Elements

Semantic elements convey meaning about the type of content they contain, rather than just how it looks.

### Sectioning elements

| Element | Meaning | Use when |
|---------|---------|----------|
| `<header>` | Introductory content or navigation | Page header, article header, section header |
| `<nav>` | Navigation links | Primary site navigation, table of contents, pagination |
| `<main>` | Dominant content of the `<body>` | Once per page; wraps the unique content |
| `<article>` | Self-contained composition | Blog post, news article, forum post, product card |
| `<section>` | Thematic grouping of content | Chapters, tabs, themed content blocks with a heading |
| `<aside>` | Tangentially related content | Sidebars, pull quotes, ads, secondary info |
| `<footer>` | Footer for nearest sectioning root | Page footer, article footer (author, copyright, links) |

### Content elements

| Element | Meaning | Use when |
|---------|---------|----------|
| `<h1>`–`<h6>` | Headings (h1 = highest rank) | Section titles, in descending rank order |
| `<p>` | Paragraph | Blocks of text |
| `<a>` | Hyperlink | Links to pages, anchors, email, phone |
| `<ul>` / `<ol>` / `<li>` | Unordered / ordered list | Item lists |
| `<dl>` / `<dt>` / `<dd>` | Description list | Terms and definitions, metadata |
| `<figure>` / `<figcaption>` | Self-contained content with caption | Images, diagrams, code listings |
| `<time>` | Machine-readable date/time | Dates, times, durations |
| `<mark>` | Highlighted text | Search matches, emphasized notes |
| `<details>` / `<summary>` | Disclosure widget | FAQ accordions, collapsible sections |
| `<dialog>` | Modal dialog | Popups, confirmations (native modal) |

### Non-semantic elements (use sparingly)

| Element | Meaning | Use when |
|---------|---------|----------|
| `<div>` | Generic block container | No semantic element fits; styling hook |
| `<span>` | Generic inline container | Styling or scripting a substring |

> **Rule:** If a semantic element exists for the content, use it. Use `<div>` and `<span>` only as last-resort styling hooks.

---

## 4. Headings, Sections, and Outlines

Headings create a document outline used by screen readers and search engines to understand page structure.

### Heading ranks

- `<h1>` — highest rank; typically the page title
- `<h2>`–`<h6>` — lower ranks; subsections

### Outline rules

1. **One `<h1>` per page** (best practice; HTML5 allows one per `<section>` but one per page is simpler and safer).
2. **Do not skip ranks.** After `<h1>`, use `<h2>`, then `<h3>` — never jump from `<h1>` to `<h4>`.
3. **Headings describe content, not appearance.** Do not choose a heading level because of font size; use CSS for sizing.

### Correct outline

```html
<h1>Page Title</h1>
<section>
  <h2>Section A</h2>
  <p>...</p>
  <section>
    <h3>Subsection A.1</h3>
    <p>...</p>
  </section>
</section>
<section>
  <h2>Section B</h2>
  <p>...</p>
</section>
```

### Incorrect outline (skipped ranks)

```html
<h1>Page Title</h1>
<h3>Section A</h3>  <!-- skipped h2 -->
<p>...</p>
```

> Screen reader users often navigate by headings. Skipped ranks break their mental model of the page.

---

## 5. Forms and Validation

Forms collect user input. HTML provides built-in validation that reduces JavaScript requirements.

### Common form controls

| Element | Purpose | Key attributes |
|---------|---------|----------------|
| `<input type="text">` | Single-line text | `name`, `value`, `placeholder`, `required` |
| `<input type="email">` | Email address | Built-in email format validation |
| `<input type="password">` | Masked text input | `minlength`, `autocomplete` |
| `<input type="number">` | Numeric input | `min`, `max`, `step` |
| `<input type="checkbox">` | Boolean toggle | `checked`, `value` |
| `<input type="radio">` | Single choice from group | `name` groups radios, `value` |
| `<input type="file">` | File upload | `accept`, `multiple` |
| `<input type="date">` | Date picker | `min`, `max` |
| `<input type="range">` | Slider | `min`, `max`, `step` |
| `<textarea>` | Multi-line text | `rows`, `cols`, `maxlength` |
| `<select>` / `<option>` | Dropdown | `name`, `multiple`, `selected` |
| `<button>` | Submit or custom action | `type` (`submit`, `reset`, `button`), `form` |
| `<label>` | Associates text with control | `for` attribute matches control `id` |
| `<fieldset>` / `<legend>` | Groups related controls | Legend describes group |

### Form example with validation

```html
<form action="/api/register" method="POST" novalidate>
  <fieldset>
    <legend>Account Information</legend>

    <label for="email">Email address</label>
    <input
      type="email"
      id="email"
      name="email"
      placeholder="name@example.com"
      required
      autocomplete="email"
    >

    <label for="password">Password</label>
    <input
      type="password"
      id="password"
      name="password"
      minlength="8"
      required
      autocomplete="new-password"
    >

    <label for="age">Age</label>
    <input type="number" id="age" name="age" min="13" max="120">

    <label>
      <input type="checkbox" name="terms" required>
      I agree to the terms of service
    </label>
  </fieldset>

  <button type="submit">Register</button>
</form>
```

### Constraint validation attributes

| Attribute | Effect |
|-----------|--------|
| `required` | Field must be filled before submit |
| `minlength` / `maxlength` | Minimum/maximum character count |
| `min` / `max` | Minimum/maximum value (number, date, range) |
| `step` | Allowed increment (number, date, range) |
| `pattern` | Regular expression the value must match |
| `type="email"` | Built-in email format check |
| `type="url"` | Built-in URL format check |
| `novalidate` (on `<form>`) | Disables built-in validation (use custom JS) |

### Validation UX

```css
/* Style invalid fields only after user interaction */
input:invalid:not(:placeholder-shown):not(:focus) {
  border-color: #c00;
}

input:valid:not(:placeholder-shown):not(:focus) {
  border-color: #0a0;
}
```

> **Caveat:** Client-side validation is a UX convenience, not security. Always validate on the server; clients can bypass HTML validation.

---

## 6. Tables

Tables are for tabular data, not page layout. Using tables for layout is an outdated anti-pattern that harms accessibility and responsiveness.

### Table structure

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
    <tr>
      <th scope="row">February</th>
      <td>12,600</td>
      <td>+5%</td>
    </tr>
  </tbody>
</table>
```

### Table elements

| Element | Purpose |
|---------|---------|
| `<table>` | Tabular data container |
| `<caption>` | Title/description of the table (screen-reader friendly) |
| `<thead>` | Header row group |
| `<tbody>` | Body row group |
| `<tfoot>` | Footer row group (totals, summaries) |
| `<tr>` | Table row |
| `<th>` | Header cell (`scope="col"` or `scope="row"`) |
| `<td>` | Data cell |

> **Accessibility:** Always use `<th>` with `scope` for header cells. Never use `<td>` for headers just to avoid bold styling.

---

## 7. Media: Images, Audio, Video

### Images

```html
<img src="photo.jpg" alt="Description of image" width="300" height="200" loading="lazy">
```

| Attribute | Purpose |
|-----------|---------|
| `src` | Image URL |
| `alt` | Text alternative (required for accessibility) |
| `loading="lazy"` | Defer offscreen image loading |
| `width` / `height` | Reserve space to prevent layout shift |
| `decoding="async"` | Decode off the main thread |

**Responsive images:**

```html
<img
  src="small.jpg"
  srcset="small.jpg 480w, medium.jpg 800w, large.jpg 1200w"
  sizes="(max-width: 600px) 480px, (max-width: 900px) 800px, 1200px"
  alt="Description"
>
```

```html
<picture>
  <source media="(min-width: 900px)" srcset="wide.webp" type="image/webp">
  <source media="(min-width: 600px)" srcset="medium.webp" type="image/webp">
  <img src="fallback.jpg" alt="Description">
</picture>
```

### Audio and video

```html
<audio controls preload="metadata">
  <source src="podcast.mp3" type="audio/mpeg">
  <source src="podcast.ogg" type="audio/ogg">
  Your browser does not support the audio element.
</audio>

<video controls poster="thumbnail.jpg" width="640" height="360">
  <source src="video.mp4" type="video/mp4">
  <source src="video.webm" type="video/webm">
  <track kind="captions" src="captions.vtt" srclang="en" label="English">
  Your browser does not support the video element.
</video>
```

| Attribute | Purpose |
|-----------|---------|
| `controls` | Show playback controls |
| `preload` | `none`, `metadata`, or `auto` — how much to preload |
| `poster` | Image shown before video plays |
| `autoplay` | Play automatically (browsers often block with sound) |
| `loop` | Repeat automatically |
| `muted` | Start muted (often required for autoplay) |

> **Accessibility:** Provide `<track>` captions/subtitles for video. Never rely on audio alone to convey information.

---

## 8. Links and Navigation

### Anchor element

```html
<a href="https://example.com" target="_blank" rel="noopener noreferrer">External site</a>
<a href="/about">About us</a>
<a href="#section-2">Jump to section</a>
<a href="mailto:hello@example.com">Email us</a>
<a href="tel:+15551234567">Call us</a>
<a href="download.pdf" download>Download PDF</a>
```

| Attribute | Purpose |
|-----------|---------|
| `href` | Destination URL |
| `target="_blank"` | Open in new tab |
| `rel="noopener noreferrer"` | Security: new tab cannot access `window.opener`; omit referrer |
| `download` | Prompt download instead of navigate |
| `hreflang` | Language of linked resource |
| `type` | MIME type of linked resource |

> **Security:** Always add `rel="noopener noreferrer"` when using `target="_blank"` to prevent tabnabbing attacks.

### Navigation

Wrap primary navigation in `<nav>`:

```html
<nav aria-label="Main navigation">
  <ul>
    <li><a href="/">Home</a></li>
    <li><a href="/products">Products</a></li>
    <li><a href="/about">About</a></li>
  </ul>
</nav>
```

---

## 9. Lists

| Element | Use when |
|---------|----------|
| `<ul>` | Unordered list (bullets) — order does not matter |
| `<ol>` | Ordered list (numbers) — order matters |
| `<dl>` | Description list — terms with definitions |
| `<li>` | List item (child of `<ul>` or `<ol>`) |
| `<dt>` | Description term (child of `<dl>`) |
| `<dd>` | Description details (child of `<dl>`) |

```html
<ol>
  <li>Preheat oven.</li>
  <li>Mix ingredients.</li>
  <li>Bake for 25 minutes.</li>
</ol>

<dl>
  <dt>HTML</dt>
  <td>Hypertext Markup Language — structures web pages.</td>
  <dt>CSS</dt>
  <td>Cascading Style Sheets — styles web pages.</td>
</dl>
```

> **Anti-pattern:** Using `<br>` or `<div>` to create lists. Use semantic list elements so screen readers can announce list boundaries and item counts.

---

## 10. Metadata and SEO

### Essential `<meta>` tags

```html
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="description" content="A short page description for search results.">
<meta name="robots" content="index, follow">
<meta name="author" content="Engineering Team">
<meta name="theme-color" content="#ffffff">
```

### Open Graph (social sharing)

```html
<meta property="og:title" content="Page Title">
<meta property="og:type" content="website">
<meta property="og:url" content="https://example.com/page">
<meta property="og:image" content="https://example.com/image.jpg">
<meta property="og:description" content="Description shown on social platforms.">
```

### Twitter Cards

```html
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:site" content="@example">
<meta name="twitter:title" content="Page Title">
<meta name="twitter:description" content="Description.">
<meta name="twitter:image" content="https://example.com/image.jpg">
```

### SEO best practices

- Use one descriptive `<title>` per page (under 60 characters).
- Use one `<meta name="description">` per page (under 160 characters).
- Use semantic headings (`<h1>`–`<h6>`) in order.
- Use `alt` text on all meaningful images.
- Use clean, descriptive URLs (`/products/running-shoes` not `/p?id=12345`).
- Provide a `sitemap.xml` and `robots.txt`.
- Use canonical links to avoid duplicate content:

```html
<link rel="canonical" href="https://example.com/products/running-shoes">
```

---

## 11. Accessibility and ARIA

### Semantic HTML is the foundation

The best accessibility comes from using native semantic elements (`<button>`, `<input>`, `<nav>`, `<main>`), which browsers and screen readers understand natively. ARIA is a supplement, not a replacement.

### ARIA (Accessible Rich Internet Applications)

ARIA attributes add semantics that HTML alone cannot express.

| Attribute | Purpose | Example |
|-----------|---------|---------|
| `aria-label` | Accessible name for element without visible text | `<button aria-label="Close">X</button>` |
| `aria-labelledby` | References another element that labels this one | `aria-labelledby="heading-id"` |
| `aria-describedby` | References descriptive text | `aria-describedby="error-msg"` |
| `aria-hidden="true"` | Hide from screen readers | Decorative icons |
| `aria-expanded` | Whether a collapsible is open | `<button aria-expanded="false">` |
| `aria-pressed` | Toggle button state | `<button aria-pressed="true">` |
| `aria-current` | Current page in navigation | `<a aria-current="page">` |
| `aria-live` | Region updates announced to screen reader | `aria-live="polite"` |
| `aria-required` | Field is required | `aria-required="true"` |
| `aria-invalid` | Field has validation error | `aria-invalid="true"` |

### ARIA rules (from W3C)

1. If a native HTML element provides the semantics, use it instead of repurposing an element and adding ARIA.
2. Do not change native semantics unless absolutely necessary.
3. All interactive ARIA controls must be keyboard accessible.
4. Do not use `role="presentation"` or `aria-hidden` on focusable elements.
5. All interactive elements must have an accessible name.

### Accessible form example

```html
<label for="email">Email address</label>
<input
  type="email"
  id="email"
  name="email"
  required
  aria-describedby="email-hint"
  aria-invalid="false"
>
<span id="email-hint">We'll never share your email.</span>

<div role="alert" aria-live="polite" id="form-errors"></div>
```

### Skip link

Provide a skip link at the very top of `<body>` for keyboard users:

```html
<body>
  <a href="#main" class="skip-link">Skip to main content</a>
  <header>...</header>
  <main id="main">...</main>
</body>
```

```css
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
```

---

## 12. Microdata and Structured Data

Microdata embeds machine-readable metadata in HTML using `itemscope`, `itemtype`, and `itemprop`. Search engines use it for rich results.

### Example: Organization

```html
<div itemscope itemtype="https://schema.org/Organization">
  <span itemprop="name">Acme Corp</span>
  <link itemprop="url" href="https://acme.example.com">
  <div itemprop="address" itemscope itemtype="https://schema.org/PostalAddress">
    <span itemprop="streetAddress">123 Main St</span>,
    <span itemprop="addressLocality">Springfield</span>,
    <span itemprop="addressRegion">IL</span>
  </div>
  <span itemprop="telephone">+1-555-0100</span>
</div>
```

### Example: BreadcrumbList

```html
<nav itemscope itemtype="https://schema.org/BreadcrumbList">
  <span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
    <a itemprop="item" href="/"><span itemprop="name">Home</span></a>
    <meta itemprop="position" content="1">
  </span>
  >
  <span itemprop="itemListElement" itemscope itemtype="https://schema.org/ListItem">
    <a itemprop="item" href="/products"><span itemprop="name">Products</span></a>
    <meta itemprop="position" content="2">
  </span>
</nav>
```

> JSON-LD (in a `<script type="application/ld+json">` block) is now preferred over microdata for structured data because it keeps HTML clean and is recommended by Google.

### JSON-LD example

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Article",
  "headline": "Understanding Semantic HTML",
  "author": {
    "@type": "Person",
    "name": "Jane Doe"
  },
  "datePublished": "2024-01-15",
  "image": "https://example.com/article.jpg"
}
</script>
```

---

## 13. Embedding and iframes

### iframe

An `<iframe>` embeds another HTML document within the current one.

```html
<iframe
  src="https://example.com/widget"
  title="Payment widget"
  width="600"
  height="400"
  loading="lazy"
  sandbox="allow-same-origin allow-scripts"
></iframe>
```

| Attribute | Purpose |
|-----------|---------|
| `src` | Embedded document URL |
| `title` | Accessible name for iframe content |
| `sandbox` | Restricts iframe capabilities (security) |
| `loading="lazy"` | Defer offscreen iframe |
| `allow` | Feature policy (camera, microphone, etc.) |

**Sandbox values:** `allow-same-origin`, `allow-scripts`, `allow-popups`, `allow-forms`, `allow-top-navigation`. Omitting `allow-scripts` prevents JavaScript execution inside the iframe.

> **Security:** Always use `sandbox` on iframes hosting untrusted content. Always provide a `title` for accessibility.

### Other embed elements

| Element | Purpose |
|---------|---------|
| `<embed>` | External plugin content (legacy; prefer iframe/object/video/audio) |
| `<object>` | Generic embedded resource (PDF, Flash legacy, images) |
| `<canvas>` | Scriptable bitmap graphics (drawn via JavaScript) |
| `<svg>` | Scalable vector graphics (declarative, DOM-accessible) |

---

## 14. Custom Elements and Web Components (basics)

Web Components let you create reusable, encapsulated custom HTML elements.

### Custom element example

```html
<!-- Usage -->
<my-card title="Hello" subtitle="World"></my-card>

<script>
class MyCard extends HTMLElement {
  static get observedAttributes() {
    return ['title', 'subtitle'];
  }

  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
  }

  connectedCallback() {
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  render() {
    const title = this.getAttribute('title') || '';
    const subtitle = this.getAttribute('subtitle') || '';
    this.shadowRoot.innerHTML = `
      <style>
        :host { display: block; border: 1px solid #ccc; padding: 16px; border-radius: 8px; }
        h3 { margin: 0 0 4px 0; font-size: 1.25rem; }
        p { margin: 0; color: #666; font-size: 0.875rem; }
      </style>
      <h3>${title}</h3>
      <p>${subtitle}</p>
    `;
  }
}

customElements.define('my-card', MyCard);
</script>
```

### Shadow DOM

Encapsulates styles and markup so they don't leak out or get affected by page styles. Use `{ mode: 'open' }` or `{ mode: 'closed' }`.

> **Caveat:** Custom elements require JavaScript. If JavaScript fails or is blocked, the element is treated as an unknown inline element. Design graceful fallbacks.

---

## 15. HTML Performance and Loading

### Script loading

```html
<!-- Blocks HTML parsing while downloading and executing -->
<script src="app.js"></script>

<!-- Downloads in parallel, executes in order, blocks parsing at execution -->
<script defer src="app.js"></script>

<!-- Downloads in parallel, executes immediately when downloaded (order not guaranteed) -->
<script async src="analytics.js"></script>
```

| Attribute | Behavior | Use when |
|-----------|----------|----------|
| (none) | Blocks parse; executes immediately | Critical inline scripts |
| `defer` | Downloads parallel; executes in order after parse | App scripts needing DOM |
| `async` | Downloads parallel; executes when ready (no order) | Analytics, ads, independent widgets |
| `type="module"` | Treats as ES module; deferred by default | Modern component-based JS |

### Link preloading

```html
<link rel="preload" href="font.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="hero.jpg" as="image">
<link rel="preconnect" href="https://api.example.com">
<link rel="dns-prefetch" href="https://analytics.example.com">
```

| Attribute | Purpose |
|-----------|---------|
| `preload` | Fetch resource early for current navigation |
| `preconnect` | Early connection (DNS + TLS) to third-party domain |
| `dns-prefetch` | Early DNS resolution only |

### Images and layout shift

Always specify `width` and `height` on `<img>` so the browser reserves space before the image loads, preventing Cumulative Layout Shift (CLS):

```html
<img src="photo.jpg" alt="Description" width="800" height="600" loading="lazy">
```

For responsive images, CSS can preserve aspect ratio:

```css
img {
  width: 100%;
  height: auto;
  aspect-ratio: 800 / 600;
}
```

---

## 16. Debugging and Validation

### Validation

```html
<!-- W3C Markup Validation Service -->
<!-- https://validator.w3.org/ -->
```

### Browser DevTools

- **Elements panel:** Inspect DOM, edit HTML live, see computed styles.
- **Console:** View JavaScript errors, log messages.
- **Network:** Inspect requests, response headers, timing.
- **Accessibility panel:** Check ARIA, contrast, keyboard focus order.
- **Lighthouse:** Audit performance, accessibility, SEO, best practices.

### Common HTML lint rules

- Close all void elements properly (`<br>`, `<img>`, `<input>` are void in HTML5; no closing tag needed, self-closing `/>` is optional).
- Quote attribute values: `<div class="foo">` not `<div class=foo>`.
- Use lowercase tag and attribute names.
- Avoid duplicate `id` values on a page.
- Use `alt` on all `` elements (empty `alt=""` for decorative images).

### Accessibility testing checklist

- [ ] Page navigable with keyboard only (Tab, Enter, Space, arrows).
- [ ] Focus visible on all interactive elements.
- [ ] Images have `alt` text (or `alt=""` if decorative).
- [ ] Form fields have associated `<label>`.
- [ ] Headings don't skip ranks.
- [ ] Color contrast meets WCAG AA (4.5:1 normal text, 3:1 large text).
- [ ] `lang` attribute on `<html>`.
- [ ] Skip link present.
- [ ] ARIA attributes used correctly and sparingly.

---

## 17. Common Pitfalls and Best Practices

### Pitfalls

| Pitfall | Problem | Fix |
|---------|---------|-----|
| Using `<div>` for buttons | Not keyboard-focusable, no screen-reader role | Use `<button>` |
| Skipping heading ranks | Screen-reader outline breaks | Use `<h1>`→`<h2>`→`<h3>` sequentially |
| Missing `alt` on images | Screen readers read filename or nothing | Add descriptive `alt`; `alt=""` for decorative |
| `target="_blank"` without `rel` | Tabnabbing security vulnerability | Add `rel="noopener noreferrer"` |
| Tables for layout | Accessibility and responsive problems | Use CSS Grid/Flexbox; tables only for data |
| Inline styles/scripts | Breaks separation of concerns | External CSS/JS files |
| No `<meta name="viewport">` | Mobile zooms/layout issues | Add viewport meta tag |
| Multiple `<h1>` per page | Confusing document outline | One `<h1>` per page (best practice) |

### Best practices

- Write semantic HTML first; style with CSS afterward.
- Validate markup with the W3C validator.
- Test with keyboard and a screen reader (NVDA, JAWS, VoiceOver).
- Keep `<head>` lean; put `<meta charset>` and `<meta name="viewport">` first.
- Lazy-load offscreen images and iframes.
- Use `loading="lazy"` on non-critical images.
- Provide captions and transcripts for media.
- Use `autocomplete` attributes on forms to help password managers and autofill.

---

## 18. Practical Examples

### 18.1 Semantic page template

```html
<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="description" content="Product page for running shoes.">
    <title>Running Shoes — Acme Store</title>
    <link rel="stylesheet" href="/css/main.css">
  </head>
  <body>
    <a href="#main" class="skip-link">Skip to main content</a>

    <header>
      <nav aria-label="Main navigation">
        <ul>
          <li><a href="/">Home</a></li>
          <li><a href="/products">Products</a></li>
          <li><a href="/cart" aria-label="Shopping cart (0 items)">Cart</a></li>
        </ul>
      </nav>
    </header>

    <main id="main">
      <article>
        <header>
          <h1>TrailRunner Pro</h1>
          <p>By Acme Footwear</p>
        </header>

        <figure>
          <img src="shoe.jpg" alt="TrailRunner Pro running shoe in blue" width="600" height="600" loading="lazy">
          <figcaption>TrailRunner Pro — waterproof trail running shoe.</figcaption>
        </figure>

        <section>
          <h2>Description</h2>
          <p>The TrailRunner Pro offers superior grip on mixed terrain...</p>
        </section>

        <section>
          <h2>Specifications</h2>
          <dl>
            <dt>Weight</dt>
            <dd>320 g</dd>
            <dt>Drop</dt>
            <dd>8 mm</dd>
            <dt>Waterproof</dt>
            <dd>Yes (Gore-Tex)</dd>
          </dl>
        </section>

        <form action="/api/cart/add" method="POST">
          <fieldset>
            <legend>Purchase</legend>
            <label for="size">Size</label>
            <select id="size" name="size" required>
              <option value="">Select size</option>
              <option value="8">8</option>
              <option value="9">9</option>
              <option value="10">10</option>
            </select>

            <label for="quantity">Quantity</label>
            <input type="number" id="quantity" name="quantity" min="1" max="10" value="1" required>

            <button type="submit">Add to Cart</button>
          </fieldset>
        </form>
      </article>

      <aside aria-label="Related products">
        <h2>You may also like</h2>
        <ul>
          <li><a href="/products/trailrunner-lite">TrailRunner Lite</a></li>
        </ul>
      </aside>
    </main>

    <footer>
      <p>&copy; 2024 Acme Store. <a href="/privacy">Privacy</a> | <a href="/terms">Terms</a></p>
    </footer>

    <script defer src="/js/main.js"></script>
  </body>
</html>
```

### 18.2 Accessible disclosure (FAQ accordion)

```html
<details>
  <summary>What is your return policy?</summary>
  <p>You may return unworn items within 30 days of purchase for a full refund.</p>
</details>

<details>
  <summary>Do you ship internationally?</summary>
  <p>Yes, we ship to over 50 countries. Shipping rates vary by destination.</p>
</details>
```

### 18.3 JSON-LD structured data

```html
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "Product",
  "name": "TrailRunner Pro",
  "image": "https://acme.example.com/shoe.jpg",
  "description": "Waterproof trail running shoe.",
  "brand": {
    "@type": "Brand",
    "name": "Acme Footwear"
  },
  "offers": {
    "@type": "Offer",
    "url": "https://acme.example.com/products/trailrunner-pro",
    "priceCurrency": "USD",
    "price": "129.99",
    "availability": "https://schema.org/InStock"
  }
}
</script>
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What does HTML stand for?**
**A:** HTML stands for Hypertext Markup Language. It is the standard markup language used to structure content on web pages.

---

**Q2. What is the difference between HTML, CSS, and JavaScript?**
**A:** HTML defines structure and meaning (semantics). CSS defines presentation (colors, layout, fonts). JavaScript defines behavior (interactivity, network requests, animations).

---

**Q3. What is the purpose of the `<!DOCTYPE html>` declaration?**
**A:** It tells the browser to render the document in standards mode rather than quirks mode, ensuring consistent behavior across browsers.

---

**Q4. What is the `<html lang="en">` attribute for?**
**A:** It declares the document's primary language so screen readers apply correct pronunciation rules and search engines can index the language appropriately.

---

**Q5. What is a semantic HTML element?**
**A:** A semantic element clearly describes its meaning to both the browser and the developer (e.g., `<article>`, `<nav>`, `<footer>`), as opposed to non-semantic elements like `<div>` and `<span>`.

---

**Q6. Why should you use one `<h1>` per page?**
**A:** The `<h1>` represents the main topic of the page. Screen readers and search engines use it as the primary heading; multiple `<h1>`s can confuse the document outline.

---

**Q7. What is the `alt` attribute on ``?**
**A:** `alt` provides a text alternative for the image, read by screen readers when the image cannot be seen. For decorative images, use `alt=""`.

---

**Q8. What does the `required` attribute do on form inputs?**
**A:** It marks a field as mandatory. The browser will prevent form submission and show a built-in error message if the field is empty.

---

**Q9. What is the viewport meta tag?**
**A:** `<meta name="viewport" content="width=device-width, initial-scale=1.0">` tells mobile browsers to set the viewport width to the device width and not zoom, enabling responsive layouts.

---

**Q10. What is the difference between `<ul>` and `<ol>`?**
**A:** `<ul>` is an unordered list where order doesn't matter (bullets). `<ol>` is an ordered list where order matters (numbers).

---

**Q11. What is `rel="noopener noreferrer"` on a link?**
**A:** When opening a link in a new tab (`target="_blank"`), `noopener` prevents the new page from accessing the originating page's `window.opener` (tabnabbing attack), and `noreferrer` omits the `Referer` header.

---

**Q12. What is a void element in HTML?**
**A:** A void element cannot have content and does not require a closing tag, such as `<br>`, `<img>`, `<input>`, `<meta>`, `<link>`, and `<hr>`.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the document outline and why does heading rank matter?**
**A:** The document outline is the hierarchical structure of headings on a page. Screen-reader users navigate by headings, so ranks must not be skipped (e.g., `<h1>` → `<h2>` → `<h3>`) to preserve a logical outline.

---

**Q14. What is the difference between `<article>`, `<section>`, and `<div>`?**
**A:** `<article>` is a self-contained composition (blog post, product). `<section>` is a thematic grouping with a heading. `<div>` is a generic container with no semantic meaning, used only as a styling hook.

---

**Q15. How does HTML form validation work?**
**A:** Attributes like `required`, `min`, `max`, `pattern`, and `type="email"` trigger built-in browser validation. The browser blocks submission and reports errors before the form is sent to the server.

---

**Q16. Why is client-side validation not enough for security?**
**A:** Clients can bypass or modify HTML/JavaScript validation. All data must be re-validated on the server to prevent malicious or malformed input.

---

**Q17. What is ARIA and when should you use it?**
**A:** ARIA (Accessible Rich Internet Applications) adds semantics to elements that HTML cannot express natively (e.g., custom widgets). Use it only when no native HTML element provides the needed semantics.

---

**Q18. What are the five rules of ARIA?**
**A:** (1) Use native HTML semantics when available. (2) Do not change native semantics unnecessarily. (3) All ARIA controls must be keyboard accessible. (4) Do not hide focusable elements with `aria-hidden` or `role="presentation"`. (5) All interactive elements must have an accessible name.

---

**Q19. What is the purpose of `<th scope="col">` and `scope="row">`?**
**A:** `scope` associates header cells with data cells in tables, helping screen readers announce which header applies to each cell. `scope="col"` for column headers, `scope="row"` for row headers.

---

**Q20. What is `loading="lazy"` on images and iframes?**
**A:** It defers loading offscreen resources until the user scrolls near them, reducing initial page load time and data usage.

---

**Q21. What is the difference between `defer` and `async` on `<script>`?**
**A:** `defer` downloads in parallel and executes in order after HTML parsing completes. `async` downloads in parallel and executes as soon as it finishes, with no guaranteed order. `defer` is for app scripts needing the DOM; `async` is for independent scripts like analytics.

---

**Q22. What is Cumulative Layout Shift (CLS) and how do `width` and `height` help?**
**A:** CLS measures unexpected layout movement during page load. Specifying `width` and `height` on images reserves space before the image loads, preventing content from jumping.

---

**Q23. What is the `<main>` element and how many should a page have?**
**A:** `<main>` wraps the dominant, unique content of the `<body>`. A page should have only one `<main>` element (not hidden, not repeated in fragments).

---

**Q24. What is the purpose of `<label for="id">`?**
**A:** It associates a text label with a form control by matching `for` to the control's `id`. Clicking the label focuses the control, and screen readers announce the label when the control receives focus.

---

**Q25. What is `autocomplete` on form inputs used for?**
**A:** `autocomplete` tells the browser what kind of information the field expects (e.g., `email`, `name`, `postal-code`, `current-password`), enabling password managers and browser autofill.

---

**Q26. What is a skip link?**
**A:** A skip link is an anchor at the top of the page (often visually hidden until focused) that lets keyboard users bypass repetitive navigation and jump directly to main content.

---

**Q27. What is JSON-LD and how does it differ from microdata?**
**A:** JSON-LD is structured data embedded in a `<script type="application/ld+json">` block. Unlike microdata, it is not mixed into HTML tags, keeps markup clean, and is recommended by Google for rich results.

---

**Q28. What is the `sandbox` attribute on `<iframe>`?**
**A:** `sandbox` restricts what the embedded content can do (e.g., run scripts, submit forms, navigate the top window). It is a security measure for iframes, especially with untrusted content.

---

**Q29. What is the difference between `<svg>` and `<canvas>`?**
**A:** `<svg>` is declarative, DOM-accessible, resolution-independent vector graphics. `<canvas>` is an imperative, pixel-based bitmap drawn via JavaScript, suitable for games and visualizations.

---

**Q30. What is the `accept` attribute on `<input type="file">`?**
**A:** `accept` tells the browser which file types to show in the file picker (e.g., `accept="image/*"` or `accept=".pdf"`). It is a hint, not a restriction — server-side validation is still required.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does the browser convert HTML into pixels?**
**A:** The browser parses HTML into the DOM, parses CSS into the CSSOM, combines them into a render tree, computes layout (geometry), paints pixels, and composites layers to the screen.

---

**Q32. What is quirks mode and how is it triggered?**
**A:** Quirks mode emulates old-browser bugs for legacy pages. It is triggered by an absent, incorrect, or outdated DOCTYPE. Always use `<!DOCTYPE html>` to force standards mode.

---

**Q33. What is the difference between `itemscope`/`itemprop` microdata and JSON-LD?**
**A:** Microdata embeds structured data directly in HTML attributes (`itemscope`, `itemprop`), intertwining it with markup. JSON-LD is a separate `<script>` block, keeping HTML clean and separating data from presentation.

---

**Q34. How does the `picture` element differ from `img` with `srcset`?**
**A:** `<picture>` lets you declare different image sources for different conditions (art direction, format fallback). `srcset`/`sizes` on `img` lets the browser choose the best resolution for the device. Use `<picture>` for format/art-direction switching; use `srcset` for resolution switching.

---

**Q35. What is tabnabbing and how does `rel="noopener"` prevent it?**
**A:** Tabnabbing is when a page opened with `target="_blank"` uses `window.opener` to navigate the original tab to a malicious URL. `rel="noopener"` sets `window.opener` to `null`, preventing the attack.

---

**Q36. How do you make a custom element accessible?**
**A:** Give it a meaningful name (via `aria-label` or inner text), ensure keyboard focusability and activation (Enter/Space), manage focus inside shadow DOM, and use ARIA roles/states (`aria-expanded`, `aria-pressed`) for custom widgets.

---

**Q37. What is the `inert` attribute and when is it useful?**
**A:** `inert` makes an element and its descendants non-focusable and non-interactive, and removes them from the accessibility tree. Use it for modals, off-screen side panels, or content blocked by a loading state.

---

**Q38. What are the WCAG contrast requirements?**
**A:** WCAG AA requires 4.5:1 contrast for normal text and 3:1 for large text (18pt+ or 14pt+ bold). AAA requires 7:1 normal and 4.5:1 large. Contrast applies to text against its background.

---

**Q39. How do you handle missing image fallback text for decorative images?**
**A:** Use `alt=""` (empty alt) so screen readers skip the image. Do not omit `alt` entirely — that causes some screen readers to read the filename or URL.

---

**Q40. What is the difference between `preload` and `preconnect`?**
**A:** `preload` fetches a specific resource early for the current navigation. `preconnect` performs early DNS, TCP, and TLS handshakes to a third-party domain so future requests to it start faster.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A screen-reader user reports that your custom menu button isn't announced properly. How do you fix it?**
**A:**
1. Inspect the element: is it a `<div>` or `<span>` styled to look like a button?
2. Replace it with a native `<button>` (correct role, keyboard focus, Enter/Space activation).
3. If a custom element is unavoidable, add `role="button"` and `aria-label` with a descriptive name.
4. Ensure `aria-expanded` reflects the menu state and toggles correctly.
5. Verify keyboard navigation: Tab reaches the button, Enter/Space opens the menu, Escape closes it and returns focus to the button.
6. Test with NVDA/JAWS/VoiceOver to confirm announcement.

---

**Q42. Your page has a large hero image that causes layout shift on load. How do you fix it?**
**A:**
1. Add explicit `width` and `height` attributes to the `` so the browser reserves space before the image downloads.
2. Add `style="width:100%; height:auto;"` in CSS to make it responsive.
3. Use `aspect-ratio` in CSS to preserve proportions.
4. Add `loading="lazy"` only if the image is below the fold; for above-fold hero images, use `loading="eager"` (default) and consider `fetchpriority="high"`.
5. Verify with Chrome DevTools Performance panel or Lighthouse that CLS drops to near zero.

---

**Q43. A form submits empty required fields in production despite HTML `required` attributes. What's happening and how do you fix it?**
**A:**
1. Confirm the form doesn't have `novalidate` on the `<form>` tag.
2. Check if JavaScript is calling `form.submit()` directly — this bypasses constraint validation. Use `requestSubmit()` or a submit button click instead.
3. Verify no JavaScript is disabling validation or intercepting the submit event and proceeding regardless.
4. Fix: remove `novalidate`, use `requestSubmit()`, and add server-side validation as the authoritative check.
5. Add server-side validation to reject incomplete submissions regardless of client state.

---

**Q44. You need to embed a third-party payment widget on your checkout page. How do you do it securely?**
**A:**
1. Use an `<iframe>` with a `title` attribute for accessibility.
2. Add `sandbox` to restrict the iframe (e.g., `sandbox="allow-same-origin allow-scripts allow-popups"`), omitting unnecessary permissions.
3. Do not include `allow-top-navigation` unless the widget legitimately needs to navigate the top window.
4. Set `referrerpolicy` if needed to control referrer information.
5. Validate that the iframe source is served over HTTPS.
6. Test that keyboard users can tab into and interact with the widget.

---

**Q45. Your semantic HTML page isn't getting rich results in Google. What do you check?**
**A:**
1. Add JSON-LD structured data (`<script type="application/ld+json">`) with `schema.org` types relevant to your content (Product, Article, Organization, BreadcrumbList).
2. Validate the JSON-LD with Google's Rich Results Test or Schema Markup Validator.
3. Ensure structured data matches visible content (no hidden or mismatched data).
4. Check `robots.txt` isn't blocking the page.
5. Submit the page via Google Search Console and wait for indexing; rich results are not guaranteed even with valid markup.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **ARIA** | Accessible Rich Internet Applications — attributes that add accessibility semantics to HTML. |
| **Attribute** | Name-value pair on an HTML element providing additional information (e.g., `src`, `alt`). |
| **DOM** | Document Object Model — the in-memory tree representation of an HTML document. |
| **DOCTYPE** | Declaration that triggers standards mode in browsers. |
| **Element** | A component of HTML defined by a start tag, content, and end tag (e.g., `<p>...</p>`). |
| **HTTPS** | HTTP over TLS; encrypted web traffic. |
| **Semantic HTML** | HTML that uses elements whose meaning describes the content (e.g., `<article>`, `<nav>`). |
| **SR** | Screen reader — assistive software that reads on-screen content aloud. |
| **Tabnabbing** | Attack where a page opened in a new tab redirects the originating tab. |
| **Void element** | HTML element that cannot have content and has no closing tag (e.g., `<img>`, `<br>`). |
| **WCAG** | Web Content Accessibility Guidelines — international accessibility standards. |

---

## 21. Further Reading

- *HTML & CSS: Design and Build Websites* — Jon Duckett
- *Inclusive Design Patterns* — Heydon Pickering
- *A Web for Everyone* — Sarah Horton & Whitney Quesenbery
- [HTML Living Standard (WHATWG)](https://html.spec.whatwg.org/)
- [MDN Web Docs — HTML](https://developer.mozilla.org/en-US/docs/Web/HTML)
- [W3C Markup Validation Service](https://validator.w3.org/)
- [WebAIM — WCAG Checklist](https://webaim.org/standards/wcag/checklist)
- [W3C — ARIA Authoring Practices](https://www.w3.org/WAI/ARIA/apg/)
- [schema.org — Structured Data](https://schema.org/)
- [Google — Rich Results Test](https://search.google.com/test/rich-results)

---

### ✅ Summary

> **HTML** is the structural foundation of the web. Semantic HTML (`<article>`, `<nav>`, `<main>`, `<button>`, `<form>`) gives meaning to content for browsers, search engines, and assistive technology. Key practices: one `<h1>` per page, no skipped heading ranks, `alt` on all images, labels on all form controls, `rel="noopener noreferrer"` on `target="_blank"` links, `loading="lazy"` on offscreen media, and validating markup with the W3C validator. Accessibility starts with native semantics; ARIA supplements where HTML falls short. Forms need both client-side validation (UX) and server-side validation (security).

*End of document.*
