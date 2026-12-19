---
title: Web Performance & Core Web Vitals
topic: web-performance
role: frontend
license_note: Original engineering handbook material.
---

# Web Performance & Core Web Vitals — A Complete Guide

> **Author's note:** This document is a self-contained reference on web performance for frontend engineers. It covers Core Web Vitals (LCP, INP, CLS), the RAIL model, the Critical Rendering Path, resource loading optimization, render blocking, lazy loading, image and font optimization, JavaScript performance, bundle analysis, rendering performance (layout, paint, composite), measurement tools (Lighthouse, WebPageTest, CrUX, Navigation Timing, Long Tasks), performance budgets, monitoring (RUM vs synthetic), and performance budgets. It assumes familiarity with HTML/CSS/JavaScript and the browser DOM but goes deep enough to be useful for measuring, optimizing, and monitoring production frontend performance. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Web Performance](#1-introduction-to-web-performance)
2. [Why Performance Matters](#2-why-performance-matters)
3. [Core Web Vitals](#3-core-web-vitals)
4. [The RAIL Model](#4-the-rail-model)
5. [The Critical Rendering Path](#5-the-critical-rendering-path)
6. [Resource Loading Optimization](#6-resource-loading-optimization)
7. [Render Blocking and Render Blocking Resources](#7-render-blocking-and-render-blocking-resources)
8. [Image Optimization](#8-image-optimization)
9. [Font Optimization](#9-font-optimization)
10. [JavaScript Performance](#10-javascript-performance)
11. [Bundle Size and Code Splitting](#11-bundle-size-and-code-splitting)
12. [Rendering Performance: Layout, Paint, Composite](#12-rendering-performance-layout-paint-composite)
13. [Long Tasks and Main Thread Blocking](#13-long-tasks-and-main-thread-blocking)
14. [Caching Strategies for Frontend Assets](#14-caching-strategies-for-frontend-assets)
15. [Service Workers and Offline Performance](#15-service-workers-and-offline-performance)
16. [Measurement Tools](#16-measurement-tools)
17. [Performance Budgets](#17-performance-budgets)
18. [Monitoring: RUM vs Synthetic](#18-monitoring-rum-vs-synthetic)
19. [Optimization Checklist](#19-optimization-checklist)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to Web Performance

**Web performance** is the practice of making websites and web applications load fast, respond quickly to user input, and remain visually stable. It is measured through user-centric metrics and directly affects user experience, conversion, and business outcomes.

### Performance is user experience

Users judge performance subjectively: "Is it fast?", "Is it responsive?", "Does it jump around?". Performance metrics attempt to quantify these perceptions.

| User question | Metric |
|---------------|--------|
| Is it happening? | First Contentful Paint (FCP) |
| Is it useful? | Largest Contentful Paint (LCP) |
| Is it responsive? | Interaction to Next Paint (INP) |
| Is it stable? | Cumulative Layout Shift (CLS) |

### The cost of slow performance

- **Conversion:** Every 100ms of latency can reduce conversion by ~1–7% depending on the study and industry.
- **Bounce rate:** Pages taking >3s to load see significantly higher bounce rates, especially on mobile.
- **SEO:** Google uses Core Web Vitals as a ranking signal.
- **Accessibility:** Slow or janky interfaces disproportionately affect users on low-end devices and slow networks.

---

## 2. Why Performance Matters

### User experience research (representative findings)

| Finding | Source/Context |
|---------|----------------|
| 53% of mobile visits abandoned if page takes >3s | Google / DoubleClick |
| Each 1s delay in mobile load time can reduce conversions by up to 20% | Google |
| Fast sites rank better in search | Google Core Web Vitals as ranking signal |
| 79% of shoppers dissatisfied with performance are less likely to buy again | Akamai |

### Business impact

- **Revenue:** Faster checkout flows directly increase completed purchases.
- **Engagement:** Faster page loads increase pages per session and time on site.
- **Accessibility and inclusion:** Users on low-end devices, rural networks, or older browsers benefit most from performance optimizations.

> **Principle:** Performance is a feature, not an afterthought. It should be measured, budgeted, and regressions should block releases just like functional bugs.

---

## 3. Core Web Vitals

**Core Web Vitals (CWV)** are a set of user-centric performance metrics defined by Google. They measure loading, interactivity, and visual stability, and are used as search ranking signals.

### LCP — Largest Contentful Paint

**Definition:** The time when the largest visible content element (image, text block, video poster) is rendered within the viewport.

| Threshold | Classification |
|-----------|----------------|
| ≤ 2.5s | Good |
| ≤ 4.0s | Needs improvement |
| > 4.0s | Poor |

**What affects LCP:**
- Slow server response times (TTFB).
- Render-blocking JavaScript and CSS.
- Resource load times (images, fonts).
- Client-side rendering without server-side rendering or static generation.

**How to improve LCP:**
- Optimize TTFB (server, CDN, caching).
- Use `<link rel="preload">` for hero images and critical fonts.
- Serve responsive, compressed images (WebP/AVIF).
- Eliminate render-blocking resources.
- Use SSR/SSG for initial content.

### INP — Interaction to Next Paint

**Definition:** Measures the latency of all interactions (clicks, taps, keyboard) throughout the page lifecycle, reporting the worst (or near-worst) interaction latency. Replaces FID (First Input Delay) as of March 2024.

| Threshold | Classification |
|-----------|----------------|
| ≤ 200ms | Good |
| ≤ 500ms | Needs improvement |
| > 500ms | Poor |

**What affects INP:**
- Long tasks blocking the main thread.
- Expensive event handlers.
- Large component trees re-rendering (React/Vue overhead).
- Layout thrashing.

**How to improve INP:**
- Break up long tasks (yield to main thread via `setTimeout`, `scheduler.yield`, `isInputPending`).
- Use `requestIdleCallback` or `requestAnimationFrame` for non-urgent work.
- Debounce/throttle event handlers.
- Virtualize long lists (react-window).
- Use web workers for CPU-intensive work.

### CLS — Cumulative Layout Shift

**Definition:** The sum of all unexpected layout shift scores that occur during the page lifespan. A layout shift happens when a visible element changes its start position.

| Threshold | Classification |
|-----------|----------------|
| ≤ 0.1 | Good |
| ≤ 0.25 | Needs improvement |
| > 0.25 | Poor |

**Layout shift score formula:** `impact fraction × distance fraction`

**Common causes:**
- Images without `width`/`height` or `aspect-ratio`.
- Ads, embeds, iframes injected without reserved space.
- Fonts causing FOUC/FOIT (content reflows when web fonts load).
- Dynamically injected content above existing content.
- Animations that change layout properties (not just transform/opacity).

**How to improve CLS:**
- Always set `width` and `height` (or `aspect-ratio`) on images and iframes.
- Reserve space for ads and dynamic content.
- Avoid inserting content above existing content (append below or use skeletons).
- Use `font-display: optional` or `swap` to minimize font-related layout shifts.
- Animate only `transform` and `opacity` (compositor-only properties).

### Other Web Vitals (context)

| Metric | What it measures | Relation to CWV |
|--------|-----------------|-----------------|
| FCP | First contentful paint | Loading precursor to LCP |
| TTFB | Time to first byte | Server responsiveness precursor |
| TBT | Total blocking time | Main thread blocking precursor to INP |
| FID | First input delay | Predecessor to INP (discontinued as CWV) |

---

## 4. The RAIL Model

**RAIL** is a user-centric performance model that breaks performance into four contexts, each with a target:

| RAIL letter | Context | Target | User perception |
|-------------|---------|--------|-----------------|
| **R**esponse | Response to user input | < 100ms | Instant |
| **A**nimation | Animation frame production | 60 fps (16.7ms per frame) | Smooth |
| **I**dle | Work during idle periods | Maximize idle time | Ready for input |
| **L**oad | Page load and content visibility | < 1s (LCP good range) | Fast |

### Applying RAIL

- **Response:** Event handlers should complete within 50ms; defer work to idle if needed.
- **Animation:** Keep per-frame work under 16.7ms; animate only transform/opacity.
- **Idle:** Use idle periods to prefetch, preload, or do deferred work without blocking input.
- **Load:** Deliver content quickly; prioritize above-the-fold resources.

---

## 5. The Critical Rendering Path

The critical rendering path (CRP) is the sequence of steps the browser goes through to convert HTML, CSS, and JavaScript into pixels on the screen.

```
HTML ──► DOM ──┐
               ├─► Render Tree ──► Layout ──► Paint ──► Composite ──► Screen
CSS  ──► CSSOM ─┘
JS   ──► modifies DOM/CSSOM ─┘
```

### Steps

1. **DOM construction:** Parse HTML into the DOM tree.
2. **CSSOM construction:** Parse CSS into the CSS Object Model.
3. **Render tree:** Combine DOM and CSSOM, excluding invisible nodes (`display: none`).
4. **Layout (reflow):** Calculate exact position and size of each render tree node.
5. **Paint:** Fill in pixels (colors, borders, text, images).
6. **Composite:** Combine layers into frames and display.

### Blocking resources

- **CSS** is render-blocking: the browser won't render until the CSSOM is built.
- **JavaScript** is parser-blocking (unless `async`/`defer`): the browser pauses HTML parsing to execute scripts.
- Scripts can read/modify the DOM and CSSOM, so the browser waits for CSS before executing JS (CSS is a blocking dependency for JS).

### Optimizing the CRP

- **Inline critical CSS:** Include above-the-fold styles directly in `<head>`.
- **Defer non-critical CSS:** Use `media="print"` then `onload="this.media='all'"` for non-critical stylesheets.
- **Use `defer`/`async` on scripts:** Don't block parsing.
- **Minimize critical resources:** Fewer files, smaller files.
- **Critical path length:** The longer the chain of dependent resources (HTML → CSS → JS → more CSS), the slower the render.

---

## 6. Resource Loading Optimization

### Resource priorities

Browsers assign priorities to resources:
- Highest: HTML, CSS, sync scripts (parser blocking).
- High: images in viewport, fonts.
- Medium: images below fold, async scripts.
- Low: prefetch, offscreen images.

### Preloading

```html
<link rel="preload" as="script" href="critical.js" fetchpriority="high">
<link rel="preload" as="image" href="hero.jpg">
<link rel="preload" as="font" href="font.woff2" type="font/woff2" crossorigin>
```

`preload` tells the browser to fetch a resource early because it's needed for the current navigation. Use sparingly — over-preloading wastes bandwidth.

### Preconnect and DNS-prefetch

```html
<link rel="preconnect" href="https://api.example.com">
<link rel="dns-prefetch" href="https://analytics.example.com">
```

- `preconnect`: Performs DNS, TCP, and TLS handshake early. Use for domains you know you'll need.
- `dns-prefetch`: DNS resolution only (cheaper, less certain benefit).

### Prefetching

```html
<link rel="prefetch" href="/next-page.html">
<link rel="modulepreload" href="route-chunk.js">
```

`prefetch` fetches resources for likely future navigation at low priority. `modulepreload` preloads ES modules.

### Fetchpriority

```html
<img src="hero.jpg" fetchpriority="high">
<img src="below-fold.jpg" loading="lazy" fetchpriority="low">
<link rel="preload" as="script" href="critical.js" fetchpriority="high">
```

`fetchpriority` hints to the browser about relative priority within a resource class.

### Loading attribute

```html
<img src="hero.jpg" loading="eager">   <!-- load immediately -->
<img src="below-fold.jpg" loading="lazy"> <!-- defer until near viewport -->
```

`loading="lazy"` defers offscreen images and iframes until the user scrolls near them. It's the default for `img` and `iframe` in modern browsers when not specified (browsers may treat as lazy).

### Connection reuse (HTTP/2)

HTTP/2 multiplexes multiple requests over a single TCP connection. Domain sharding (splitting assets across multiple domains) is no longer needed and can hurt performance due to extra handshakes.

---

## 7. Render Blocking and Render Blocking Resources

### Render-blocking CSS

CSS blocks rendering because the render tree needs the CSSOM. The browser won't paint until all stylesheets are loaded and parsed.

**Solutions:**
- Inline critical CSS for above-the-fold content.
- Split CSS: critical inline, non-critical deferred.
- Use `media` attributes to conditionally apply stylesheets:
  ```html
  <link rel="stylesheet" href="print.css" media="print" onload="this.media='all'">
  ```

### Render-blocking JavaScript

Scripts block HTML parsing unless `async` or `defer`:
- `defer`: Downloads in parallel, executes in order after parsing.
- `async`: Downloads in parallel, executes when ready (no order guarantee).
- `type="module"`: Treated as deferred by default.

```html
<script defer src="app.js"></script>
<script async src="analytics.js"></script>
```

### Inline scripts

Inline scripts block parsing too. Move them to external files with `defer`, or place them at the end of `<body>`.

---

## 8. Image Optimization

Images are often the largest resources on a page. Optimizing them has outsized impact on LCP and CLS.

### Serve correct sizes

Don't serve a 2000px image for a 300px thumbnail. Use responsive images:

```html
<img src="small.jpg"
     srcset="small.jpg 480w, medium.jpg 800w, large.jpg 1200w"
     sizes="(max-width: 600px) 480px, (max-width: 900px) 800px, 1200px"
     alt="Description"
     width="800" height="600"
     loading="lazy">
```

### Use modern formats

| Format | Browser support | Best for |
|--------|----------------|----------|
| WebP | All modern browsers | Photos, general images (25–35% smaller than JPEG) |
| AVIF | All modern browsers | Best compression, HDR support |
| JPEG | Universal | Photos (fallback) |
| PNG | Universal | Transparency, simple graphics |
| SVG | Universal | Icons, logos, illustrations (infinitely scalable) |

```html
<picture>
  <source srcset="image.avif" type="image/avif">
  <source srcset="image.webp" type="image/webp">
  <img src="image.jpg" alt="Description" width="800" height="600">
</picture>
```

### Always specify dimensions

```html
<img src="photo.jpg" alt="Description" width="800" height="600" loading="lazy">
```

Or use `aspect-ratio` in CSS:
```css
img { aspect-ratio: 800 / 600; width: 100%; height: auto; }
```

This reserves space before the image loads, preventing CLS.

### Lazy loading

Use `loading="lazy"` for below-the-fold images. Don't lazy-load above-the-fold (hero) images — they should load eagerly (`loading="eager"` or default).

### Compression

- Use lossy compression for photos (JPEG quality 80–85, WebP quality 75–85).
- Strip metadata (EXIF) from images.
- Use responsive image breakpoints (don't serve desktop images to mobile).

---

## 9. Font Optimization

Web fonts can cause layout shifts (FOUC/FOIT) and block rendering.

### font-display values

| Value | Behavior |
|-------|----------|
| `auto` | Browser default (usually block) |
| `block` | Hide text until font loads (up to ~3s), then swap |
| `swap` | Show fallback immediately, swap when font loads |
| `fallback` | Short block (~100ms), short swap (~3s) |
| `optional` | Use fallback if font doesn't load immediately; font loads in background for next visit |

```css
@font-face {
  font-family: 'Inter';
  src: url('inter.woff2') format('woff2');
  font-display: swap; /* or optional for best CLS */
}
```

### Self-host vs CDN

- **Self-hosted fonts:** Full control, no third-party dependency, can preload.
- **Google Fonts / CDN:** Easier, but adds a third-party connection (DNS + TCP + TLS).

If self-hosting:
```html
<link rel="preload" as="font" href="/fonts/inter.woff2" type="font/woff2" crossorigin>
```

### Variable fonts

A single variable font file can express multiple weights and styles, reducing the number of font requests:
```css
font-family: 'Inter var';
font-weight: 345;
font-variation-settings: 'wght' 345;
```

### Avoid invisible text

Never use `font-display: block` without a timeout strategy — it can hide text for up to 3 seconds if the font is slow. Prefer `swap` or `optional`.

---

## 10. JavaScript Performance

### Parse and compile cost

JavaScript is expensive: download → parse → compile → execute. On mobile, parse/compile can dominate load time.

### Reduce JS usage

- Ship only what's needed (tree-shaking).
- Code-split routes and features.
- Avoid heavy libraries when native APIs suffice (e.g., `date-fns` instead of `moment.js`, which is large and deprecated).

### Avoid main-thread blocking

Long tasks (>50ms) block input and raise INP. Strategies:
- Break up long tasks: `await new Promise(r => setTimeout(r, 0))` or `scheduler.yield()` between chunks.
- Use Web Workers for CPU-intensive work (image processing, data parsing).
- Debounce/throttle frequent events (scroll, resize, input).

### Example: yielding to main thread

```javascript
async function processLargeData(items) {
  const results = [];
  for (const item of items) {
    results.push(process(item));
    if (results.length % 100 === 0) {
      await scheduler.yield(); // let the browser handle input/rendering
    }
  }
  return results;
}
```

### Event delegation

Attach one listener to a parent instead of many listeners to children:
```javascript
document.getElementById('list').addEventListener('click', (event) => {
  const target = event.target.closest('.delete-button');
  if (target) deleteItem(target.dataset.id);
});
```

---

## 11. Bundle Size and Code Splitting

### Why bundle size matters

Larger bundles = more download, more parse/compile time, slower time-to-interactive, especially on mobile.

### Code splitting strategies

| Strategy | Description |
|----------|-------------|
| **Route-based splitting** | Each route loads its own chunk (React.lazy, Vue async components) |
| **Vendor splitting** | Third-party libraries (react, lodash) in a separate chunk |
| **Dynamic imports** | `import()` loads modules on demand |

### Example: React.lazy

```javascript
import { lazy, Suspense } from 'react';

const Dashboard = lazy(() => import('./pages/Dashboard'));

function App() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <Dashboard />
    </Suspense>
  );
}
```

### Bundle analysis

- `webpack-bundle-analyzer` (webpack)
- `rollup-plugin-visualizer` (Rollup/Vite)
- `source-map-explorer`

Look for: duplicate libraries, large unused dependencies, unexpectedly large chunks.

### Tree-shaking

Ensure unused exports are eliminated. Requires ES modules and production mode. Check `sideEffects: false` in library `package.json` where appropriate.

---

## 12. Rendering Performance: Layout, Paint, Composite

The browser rendering pipeline:
1. **JavaScript** → 2. **Style** (calculate styles) → 3. **Layout** (geometry) → 4. **Paint** (pixels) → 5. **Composite** (layers to screen).

### Properties that trigger what

| Property change | Triggers | Cost |
|-----------------|----------|------|
| `width`, `height`, `margin`, `padding`, `top`, `left`, `font-size` | Layout → Paint → Composite | High |
| `color`, `background`, `box-shadow`, `text-decoration` | Paint → Composite | Medium |
| `transform`, `opacity`, `filter`, `will-change` | Composite only | Low |

### Best practice: animate only transform and opacity

```css
/* Good: compositor-only */
.card:hover {
  transform: translateY(-4px);
  opacity: 0.9;
  transition: transform 0.2s, opacity 0.2s;
}

/* Bad: triggers layout */
.card:hover {
  top: -4px; /* layout + paint + composite */
}
```

### will-change

```css
.card {
  will-change: transform, opacity;
}
```

Tells the browser to promote to its own layer. Use sparingly — too many layers consume memory.

### Layout thrashing

Reading layout properties then writing styles causes forced synchronous layouts:
```javascript
// Bad: read/write interleaving
for (let i = 0; i < elements.length; i++) {
  elements[i].style.top = elements[i - 1].offsetTop + 'px';
}

// Good: batch reads then writes
const tops = elements.map(el => el.offsetTop);
elements.forEach((el, i) => { el.style.top = tops[i - 1] + 'px'; });
```

### requestAnimationFrame

Use for visual updates synchronized with the display refresh:
```javascript
function animate(time) {
  // update positions
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
```

---

## 13. Long Tasks and Main Thread Blocking

### Long tasks

A task that blocks the main thread for >50ms is a "long task." It delays input responsiveness (raises INP/TBT).

### Detecting long tasks

- Chrome DevTools Performance panel (red bars in Main track).
- Long Tasks API:
  ```javascript
  const observer = new PerformanceObserver((list) => {
    for (const entry of list.getEntries()) {
      console.log('Long task:', entry.duration, 'ms');
    }
  });
  observer.observe({ entryTypes: ['longtask'] });
  ```

### Reducing long tasks

- Break up work with `scheduler.yield()` or `setTimeout(chunk, 0)`.
- Use Web Workers for CPU work.
- Defer non-critical work to idle (`requestIdleCallback`).

---

## 14. Caching Strategies for Frontend Assets

### Cache-Control headers

| Asset type | Header |
|------------|--------|
| Versioned assets (content hash) | `Cache-Control: public, max-age=31536000, immutable` |
| HTML (index.html) | `Cache-Control: no-cache` |
| Non-versioned assets | `Cache-Control: public, max-age=600, must-revalidate` |
| Sensitive/user data | `Cache-Control: private, no-store` |

### Long-term caching with content hashes

```
main.a1b2c3d4.js
```

When content changes, hash changes, URL changes. Browser caches the old URL forever and fetches the new URL.

### Service Worker caching

```javascript
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open('v1').then(cache => cache.addAll([
      '/',
      '/index.html',
      '/_app/chunks/index.a1b2c3.js',
    ]))
  );
});
```

---

## 15. Service Workers and Offline Performance

A service worker is a background script that intercepts network requests, enabling:
- Offline support (cached shells).
- Cache-first strategies for repeat visits.
- Background sync.
- Push notifications.

### Common strategies

| Strategy | Use case |
|----------|----------|
| **Cache-first** | Static assets (shell, images, fonts) |
| **Network-first** | Dynamic data (API responses) |
| **Stale-while-revalidate** | Balance freshness and speed |
| **Network-only** | Critical mutations (form submissions) |

### Workbox

Google's Workbox library simplifies service worker implementation:
```javascript
import { registerRoute } from 'workbox-routing';
import { CacheFirst, StaleWhileRevalidate } from 'workbox-strategies';

registerRoute(
  ({ request }) => request.destination === 'image',
  new CacheFirst()
);

registerRoute(
  ({ url }) => url.origin === 'https://api.example.com',
  new StaleWhileRevalidate({
    cacheName: 'api-cache',
    plugins: [new ExpirationPlugin({ maxEntries: 50 })],
  })
);
```

---

## 16. Measurement Tools

### Lab (synthetic) tools

| Tool | Description |
|------|-------------|
| **Lighthouse** | Audits performance, accessibility, SEO, PWA. Runs in DevTools, CLI, CI. |
| **WebPageTest** | Detailed waterfall, multiple locations/devices, comparison. |
| **Lighthouse CI** | Automated Lighthouse in CI with budgets. |

### Field (RUM) tools

| Tool | Description |
|------|-------------|
| **CrUX** | Chrome User Experience Report — real user CrUX data (public dataset). |
| **Web Vitals JS library** | Measures CWV in production and sends to analytics. |
| **PageSpeed Insights** | Combines CrUX (field) and Lighthouse (lab). |

### Web Vitals library

```javascript
import { onLCP, onINP, onCLS } from 'web-vitals';

onLCP((metric) => console.log('LCP:', metric.value));
onINP((metric) => console.log('INP:', metric.value));
onCLS((metric) => console.log('CLS:', metric.value));
```

### Navigation Timing API

```javascript
window.addEventListener('load', () => {
  const nav = performance.getEntriesByType('navigation')[0];
  console.log('TTFB:', nav.responseStart - nav.requestStart);
  console.log('DOM content loaded:', nav.domContentLoadedEventEnd - nav.fetchStart);
  console.log('Load complete:', nav.loadEventEnd - nav.fetchStart);
});
```

### Long Tasks API

(see Section 13)

### Chrome DevTools

- **Performance panel:** Record and analyze CPU, rendering, paint, long tasks.
- **Lighthouse panel:** Audit a page.
- **Coverage panel:** Unused CSS/JS.
- **Network panel:** Request timings, waterfall, compression.

---

## 17. Performance Budgets

A performance budget is a set of limits on performance metrics or asset sizes that the team agrees not to exceed.

### Example budget

| Metric | Budget |
|--------|--------|
| LCP | < 2.5s |
| INP | < 200ms |
| CLS | < 0.1 |
| Total JS | < 150 KB (gzipped) |
| Total CSS | < 30 KB (gzipped) |
| Image weight | < 500 KB per page |
| Requests | < 50 (HTTP/2 context) |

### Enforcing budgets

- **Lighthouse CI:** `lighthouserc.json` with budgets.
- **size-limit:** `npm` package that fails CI if bundles exceed limits.
- **WebPageTest:** Can fail tests on budget violations.

```javascript
// size-limit.config.js
module.exports = [
  { path: "dist/**/*.js", limit: "150 kB" },
  { path: "dist/**/*.css", limit: "30 kB" },
];
```

### Budget process

1. Set baseline (measure current).
2. Set targets (slightly ambitious).
3. Enforce in CI (fail builds that exceed).
4. Review and tighten quarterly.

---

## 18. Monitoring: RUM vs Synthetic

### RUM (Real User Monitoring)

**Pros:** Measures real users, devices, networks, locations; captures CrUX-relevant data.
**Cons:** No control over conditions, data is retrospective (after users suffer).

### Synthetic (lab)

**Pros:** Controlled environment, repeatable, can test before deployment (CI).
**Cons:** Doesn't represent all real-world conditions.

### Hybrid approach

Use both: synthetic for pre-release gating (Lighthouse CI, WebPageTest), RUM for post-release monitoring (CrUX, Web Vitals library, Datadog/New Relic RUM).

### Example monitoring dashboard

- LCP p75 over time (field).
- INP distribution.
- CLS rate > 0.1.
- JavaScript errors.
- Core Web Vitals pass rate (% of page views meeting all three thresholds).

---

## 19. Optimization Checklist

### Loading

- [ ] Enable HTTP/2 (or HTTP/3).
- [ ] Compress text assets (gzip/Brotli).
- [ ] Serve responsive images (srcset/sizes).
- [ ] Use modern image formats (WebP/AVIF).
- [ ] Set `width`/`height` or `aspect-ratio` on all images.
- [ ] `loading="lazy"` on below-the-fold images/iframes.
- [ ] `loading="eager"` on hero images.
- [ ] Preload critical resources (fonts, hero images, critical JS).
- [ ] Preconnect to third-party domains.
- [ ] Inline critical CSS; defer non-critical CSS.
- [ ] `defer`/`async` on non-critical scripts.
- [ ] Eliminate render-blocking resources.
- [ ] Use `font-display: swap` or `optional`.
- [ ] Self-host fonts or preconnect to font host.
- [ ] Content-hashed assets with long-term caching.
- [ ] HTML (`index.html`) not cached long-term.

### Interactivity

- [ ] Long tasks < 50ms.
- [ ] Break up long tasks with `scheduler.yield()`.
- [ ] Debounce/throttle frequent handlers.
- [ ] Animate only `transform`/`opacity`.
- [ ] Virtualize long lists.
- [ ] Code-split routes.
- [ ] Web Workers for CPU work.

### Visual stability

- [ ] No dynamic content injected above existing content.
- [ ] Reserve space for ads/embeds.
- [ ] Fonts don't cause shifts (`font-display: swap`/`optional`).
- [ ] No layout-triggering animations.

### Monitoring

- [ ] Core Web Vitals measured in lab and field.
- [ ] Performance budgets in CI.
- [ ] Performance regressions block releases.

---

## 20. Practical Examples

### 20.1 Image optimization with responsive images

```html
<picture>
  <source media="(min-width: 900px)" srcset="hero-large.avif" type="image/avif">
  <source media="(min-width: 900px)" srcset="hero-large.webp" type="image/webp">
  <source srcset="hero-small.avif" type="image/avif">
  <source srcset="hero-small.webp" type="image/webp">
  <img src="hero-small.jpg" alt="Hero description" width="1200" height="600" loading="eager" fetchpriority="high">
</picture>
```

### 20.2 Critical CSS inline + deferred stylesheet

```html
<head>
  <style>
    /* Critical above-the-fold CSS inlined */
    .hero { ... }
    .nav { ... }
  </style>
  <link rel="stylesheet" href="styles.css" media="print" onload="this.media='all'">
  <noscript><link rel="stylesheet" href="styles.css"></noscript>
</head>
```

### 20.3 font-display and preload

```html
<link rel="preload" as="font" href="/fonts/inter-var.woff2" type="font/woff2" crossorigin>

<style>
  @font-face {
    font-family: 'Inter var';
    src: url('/fonts/inter-var.woff2') format('woff2');
    font-weight: 1 1000;
    font-display: swap;
  }
  body { font-family: 'Inter var', system-ui, sans-serif; }
</style>
```

### 20.4 Web Vitals measurement and reporting

```javascript
import { onLCP, onINP, onCLS, onTTFB } from 'web-vitals';

function sendToAnalytics(metric) {
  // Send to your analytics endpoint
  fetch('/api/perf', {
    method: 'POST',
    body: JSON.stringify({
      name: metric.name,
      value: metric.value,
      rating: metric.rating,
      id: metric.id,
    }),
    keepalive: true,
  });
}

onLCP(sendToAnalytics);
onINP(sendToAnalytics);
onCLS(sendToAnalytics);
onTTFB(sendToAnalytics);
```

### 20.5 Lighthouse CI budget config

```json
// .lighthouserc.json
{
  "ci": {
    "collect": [
      { "url": "/", "settings": { "onlyCategories": ["performance"] } }
    ],
    "assert": {
      "assertions": [
        { "categories": { "performance": { "minScore": 0.9 } } },
        { "metric": { "name": "largest-contentful-paint", "minScore": 0.9 } },
        { "metric": { "name": "cumulative-layout-shift", "minScore": 0.9 } }
      ]
    }
  }
}
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is web performance?**
**A:** Web performance is the practice of making websites load fast, respond quickly to user input, and remain visually stable, measured through user-centric metrics.

---

**Q2. What are Core Web Vitals?**
**A:** Core Web Vitals are Google's user-centric performance metrics: Largest Contentful Paint (loading), Interaction to Next Paint (interactivity), and Cumulative Layout Shift (visual stability).

---

**Q3. What is LCP and what is a good score?**
**A:** LCP (Largest Contentful Paint) measures when the largest visible content element renders. Good: ≤ 2.5s; Needs improvement: ≤ 4.0s; Poor: > 4.0s.

---

**Q4. What is INP and what is a good score?**
**A:** INP (Interaction to Next Paint) measures the latency of user interactions throughout the page lifecycle. Good: ≤ 200ms; Needs improvement: ≤ 500ms; Poor: > 500ms.

---

**Q5. What is CLS and what is a good score?**
**A:** CLS (Cumulative Layout Shift) measures unexpected layout movement during page load. Good: ≤ 0.1; Needs improvement: ≤ 0.25; Poor: > 0.25.

---

**Q6. What causes layout shift?**
**A:** Images without dimensions, dynamically injected content above existing content, ads/embeds without reserved space, font loading causing reflow, and animations on layout properties.

---

**Q7. What is the Critical Rendering Path?**
**A:** The sequence of steps the browser takes to convert HTML, CSS, and JavaScript into rendered pixels: DOM → CSSOM → render tree → layout → paint → composite.

---

**Q8. What is render-blocking CSS?**
**A:** CSS that blocks rendering because the browser needs the CSSOM to build the render tree and paint. Non-critical CSS should be deferred.

---

**Q9. What is `loading="lazy"`?**
**A:** An attribute that defers loading of offscreen images and iframes until the user scrolls near them, improving initial load performance.

---

**Q10. What is `font-display: swap`?**
**A:** A font-display value that shows fallback text immediately and swaps to the web font when it loads, avoiding invisible text during font loading.

---

**Q11. What is TTFB?**
**A:** Time to First Byte — the time from the request to the first byte of the response. It reflects server and network responsiveness.

---

**Q12. What is a performance budget?**
**A:** A set of agreed-upon limits on performance metrics or asset sizes (e.g., LCP < 2.5s, total JS < 150 KB) that the team enforces, often in CI.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between LCP and FCP?**
**A:** FCP (First Contentful Paint) measures when any content renders. LCP measures when the largest content element renders — a better indicator of when the page is useful.

---

**Q14. What is INP and how does it differ from FID?**
**A:** INP (Interaction to Next Paint) measures all interactions and reports near-worst latency. FID (First Input Delay) only measured the first input. INP replaced FID as a Core Web Vital in March 2024.

---

**Q15. What is TBT?**
**A:** Total Blocking Time measures the total time between FCP and TTI where the main thread was blocked by long tasks (>50ms). It's a lab precursor to INP.

---

**Q16. What is preload and when should you use it?**
**A:** `<link rel="preload">` tells the browser to fetch a resource early because it's needed for the current navigation. Use for critical assets (hero images, critical fonts, critical JS).

---

**Q17. What is preconnect?**
**A:** `<link rel="preconnect">` performs early DNS, TCP, and TLS handshake to a third-party domain, reducing connection latency when resources from that domain are needed.

---

**Q18. What is fetchpriority?**
**A:** `fetchpriority` hints to the browser about the relative priority of a resource (e.g., `high` for hero images, `low` for below-fold images) within its resource class.

---

**Q19. What is HTTP/2 multiplexing?**
**A:** HTTP/2 allows multiple requests and responses to be multiplexed over a single TCP connection, eliminating the need for domain sharding and reducing connection overhead.

---

**Q20. What is code splitting and how does it help performance?**
**A:** Code splitting divides the JavaScript bundle into multiple chunks loaded on demand (e.g., per route), reducing initial parse/compile time and time-to-interactive.

---

**Q21. What is tree-shaking?**
**A:** Tree-shaking removes unused exports from the final bundle during the build process, reducing bundle size. Requires ES modules and production minification.

---

**Q22. What is will-change?**
**A:** `will-change` hints to the browser that an element will change (e.g., transform), allowing it to promote to its own compositor layer. Use sparingly.

---

**Q23. What is layout thrashing and how do you prevent it?**
**A:** Layout thrashing is repeated forced synchronous layouts caused by interleaving layout reads and writes. Prevent by batching reads, then writes, and using `requestAnimationFrame`.

---

**Q24. What properties are safe to animate?**
**A:** `transform` and `opacity` are compositor-only and don't trigger layout or paint. Avoid animating `top`, `left`, `width`, `height`, `margin`.

---

**Q25. What is `requestAnimationFrame`?**
**A:** It schedules a callback before the next repaint, used for smooth animations synced to the display refresh rate (typically 60 fps = 16.7ms per frame).

---

**Q26. What is a long task?**
**A:** A long task is a main thread task that blocks for more than 50ms, delaying input responsiveness and raising INP/TBT.

---

**Q27. What is the RAIL model?**
**A:** RAIL is a user-centric performance model: Response (<100ms), Animation (60 fps), Idle (maximize idle time), Load (<1s content visible).

---

**Q28. What is `scheduler.yield()`?**
**A:** It yields to the main thread, allowing the browser to handle input and rendering between chunks of work, helping break up long tasks.

---

**Q29. What is `requestIdleCallback`?**
**A:** It schedules work during idle periods when the browser is not handling urgent tasks. Use for deferred, non-urgent work.

---

**Q30. What is CrUX?**
**A:** The Chrome User Experience Report is a public dataset of real user performance metrics from Chrome users, used for Core Web Vitals field data.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does the layout shift score formula work?**
**A:** Layout shift score = impact fraction × distance fraction. Impact fraction is the portion of the viewport affected by unstable elements; distance fraction is how far they moved relative to the viewport.

---

**Q32. What is the difference between lab and field data?**
**A:** Lab data (Lighthouse) is synthetic and controlled; field data (CrUX/RUM) is from real users. Both are needed: lab for pre-release gating, field for real-world truth.

---

**Q33. What is the Critical Rendering Path and how does JavaScript block it?**
**A:** The CRP is DOM → CSSOM → render tree → layout → paint → composite. JavaScript blocks parsing and execution pauses while CSS is loading (CSS is a dependency of JS execution).

---

**Q34. What is render-blocking vs. parser-blocking?**
**A:** CSS is render-blocking (blocks painting, not parsing). External scripts without async/defer are parser-blocking (pause HTML parsing until downloaded and executed).

---

**Q35. How does HTTP/2 improve performance over HTTP/1.1?**
**A:** HTTP/2 multiplexes multiple requests over one TCP connection, uses header compression (HPACK), and supports server push. It removes the need for domain sharding and reduces latency.

---

**Q36. What is `scheduler.yield()` and when use it?**
**A:** It yields control to the main thread so the browser can process input and rendering between work chunks. Use it to break up long tasks and improve INP.

---

**Q37. What is the Navigation Timing API?**
**A:** It provides timing data for page navigation (DNS, TCP, TLS, request, response, DOM events), accessible via `performance.getEntriesByType('navigation')`.

---

**Q38. What is the Long Tasks API?**
**A:** It surfaces tasks that block the main thread for >50ms via `PerformanceObserver` with `entryTypes: ['longtask']`, helping identify INP problems.

---

**Q39. What is `font-display: optional` and when use it?**
**A:** `optional` uses the fallback font if the web font isn't available immediately, and loads the web font in the background for subsequent visits. Best for minimizing CLS when font loading is unreliable.

---

**Q40. How do you measure CLS in the field?**
**A:** Use the `web-vitals` library's `onCLS` callback, or read `PerformanceObserver` entries with `entryType: 'layout-shift'`, filtering out sessions with `hadRecentInput` (user-initiated shifts are excluded).

---

### 🧪 Scenario-Based (≥ 5)

**Q41. LCP is poor (>4s) on mobile but fine in lab tests. What do you do?**
**A:**
1. Check CrUX/RUM data to confirm real-user LCP distribution and identify the worst pages.
2. Compare lab vs field: lab may use fast connections/devices; field includes slow 3G and low-end phones.
3. Check TTFB — slow server response on mobile networks is a common LCP cause.
4. Identify the LCP element via DevTools (Performance panel, LCP element highlighted) or CrUX.
5. Optimize: preload the LCP image, serve responsive/compressed images, eliminate render-blocking resources, use SSR/SSG.
6. Re-measure in lab and field after changes.

---

**Q42. INP is poor because of long tasks on the main thread. How do you reduce them?**
**A:**
1. Use the Long Tasks API or DevTools Performance panel to find long tasks (>50ms).
2. Identify the source: large component re-renders, expensive event handlers, data processing.
3. Break up work with `scheduler.yield()` or chunk processing with `setTimeout`.
4. Move CPU-intensive work to Web Workers.
5. Debounce/throttle scroll/resize/input handlers.
6. Virtualize long lists (react-window).
7. Re-measure INP after changes.

---

**Q43. CLS is high because of web font loading (FOUT/FOIT). How do you fix it?**
**A:**
1. Use `font-display: swap` or `optional` to avoid invisible text.
2. Self-host fonts and preload them with `<link rel="preload" as="font">`.
3. Use `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override` in `@font-face` to match fallback metrics to the web font, reducing reflow.
4. Use variable fonts to reduce font file count.
5. Verify CLS drops in lab and field.

---

**Q44. Images are causing CLS because they load without dimensions. How do you fix it?**
**A:**
1. Add explicit `width` and `height` attributes to all `` tags, or use CSS `aspect-ratio`.
2. This reserves space before the image loads, so the browser doesn't reflow when it arrives.
3. For responsive images, use `srcset`/`sizes` with consistent aspect ratios.
4. Verify with DevTools (Layout Shift regions highlighted) and CrUX.

---

**Q45. Your Lighthouse performance score dropped after a release. How do you investigate?**
**A:**
1. Check what changed in the release (new dependencies, larger bundles, new images, removed lazy loading).
2. Run Lighthouse locally and compare metrics (LCP, INP, CLS, TBT).
3. Check the Opportunities and Diagnostics sections for specific recommendations.
4. Compare against the previous release using Lighthouse CI history or WebPageTest comparison.
5. Roll back or fix the regression, then re-audit.
6. Add performance budgets to CI to catch regressions before deployment.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **LCP** | Largest Contentful Paint — when the largest visible content renders |
| **INP** | Interaction to Next Paint — interaction latency throughout the page lifecycle |
| **CLS** | Cumulative Layout Shift — unexpected layout movement |
| **FCP** | First Contentful Paint — when any content renders |
| **TTFB** | Time to First Byte — server response time |
| **TBT** | Total Blocking Time — main thread blocked time between FCP and TTI |
| **CRP** | Critical Rendering Path — steps to render pixels |
| **RAIL** | Response, Animation, Idle, Load — user-centric performance model |
| **Preload** | Hint to fetch a resource early |
| **Preconnect** | Hint to perform early DNS/TLS handshake |
| **Fetchpriority** | Hint about relative resource priority |
| **Layout thrashing** | Forced synchronous layouts from interleaved reads/writes |
| **Long task** | Main thread task >50ms |
| **RUM** | Real User Monitoring |
| **Synthetic** | Lab testing under controlled conditions |
| **CrUX** | Chrome User Experience Report (field data) |
| **Performance budget** | Agreed limits on metrics or asset sizes |
| **Tree-shaking** | Removing unused exports from bundles |
| **Code splitting** | Dividing bundles into on-demand chunks |
| **FOUC/FOIT** | Flash of Unstyled Text / Flash of Invisible Text (font loading issues) |

---

## 23. Further Reading

- *Web Performance in Action* — Jeremy Wagner
- *High Performance Browser Networking* — Ilya Grigorik (https://hpbn.co)
- [web.dev — Core Web Vitals](https://web.dev/vitals/)
- [web.dev — Optimize LCP](https://web.dev/optimize-lcp/)
- [web.dev — Optimize INP](https://web.dev/optimize-inp/)
- [web.dev — Optimize CLS](https://web.dev/optimize-cls/)
- [Lighthouse Documentation](https://developer.chrome.com/docs/lighthouse/)
- [WebPageTest](https://www.webpagetest.org/)
- [Chrome DevTools Performance](https://developer.chrome.com/docs/devtools/evaluate-performance/)
- [Navigation Timing API — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Navigation_timing_API)

---

### ✅ Summary

> **Web performance** is measured through user-centric metrics, led by Core Web Vitals: LCP (loading), INP (interactivity), and CLS (visual stability). Performance is a business feature affecting conversion, SEO, and accessibility. Optimize the Critical Rendering Path by eliminating render-blocking resources, inlining critical CSS, and deferring non-critical scripts. Optimize images (responsive, modern formats, dimensions), fonts (`font-display: swap`, preload), and JavaScript (code splitting, tree-shaking, breaking up long tasks). Animate only `transform`/`opacity`, prevent layout thrashing, and enforce performance budgets in CI. Measure with both lab tools (Lighthouse, WebPageTest) and field data (CrUX, RUM), and treat performance regressions as blockers.

*End of document.*
