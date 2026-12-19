---
title: The Browser & the DOM
topic: browser-dom
role: frontend
license_note: Original engineering handbook material.
---

# The Browser & the DOM — A Complete Guide

> **Author's note:** This document is a self-contained reference on how browsers work and how to program the DOM for frontend engineers. It covers browser architecture, rendering pipeline, navigation and loading, the DOM tree and APIs, events, forms, storage, frames and iframes, performance, security models, and debugging. It assumes familiarity with HTML/CSS/JavaScript fundamentals but goes deep enough to be useful for building fast, reliable client-side applications. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Browsers](#1-introduction-to-browsers)
2. [Browser Architecture](#2-browser-architecture)
3. [The Rendering Pipeline](#3-the-rendering-pipeline)
4. [Navigation and Loading](#4-navigation-and-loading)
5. [The Document Object Model (DOM)](#5-the-document-object-model-dom)
6. [DOM Trees and Nodes](#6-dom-trees-and-nodes)
7. [DOM Traversal and Manipulation](#7-dom-traversal-and-manipulation)
8. [DOM Events](#8-dom-events)
9. [Forms and Validation](#9-forms-and-validation)
10. [Browser Storage](#10-browser-storage)
11. [Frames and iframes](#11-frames-and-iframes)
12. [Same-Origin Policy and CORS](#12-same-origin-policy-and-cors)
13. [Resource Loading and Prioritization](#13-resource-loading-and-prioritization)
14. [Browser Performance](#14-browser-performance)
15. [Browser Security Model](#15-browser-security-model)
16. [DevTools and Debugging](#16-devtools-and-debugging)
17. [Practical Examples](#17-practical-examples)
18. [Questions & Answers](#18-questions--answers)
19. [Glossary](#19-glossary)
20. [Further Reading](#20-further-reading)

---

## 1. Introduction to Browsers

A **web browser** is a user agent that fetches, interprets, and presents web resources. Modern browsers are complex, multi-process applications that combine a networking stack, HTML/CSS parsers, a JavaScript engine, a rendering engine, and a GPU compositor.

### Core responsibilities

| Responsibility | Description |
|----------------|-------------|
| **Fetching** | Resolve DNS, establish TCP/TLS, request resources via HTTP |
| **Parsing** | Convert HTML into the DOM, CSS into the CSSOM |
| **Rendering** | Compute layout, paint pixels, composite layers |
| **Scripting** | Execute JavaScript via an engine (V8, SpiderMonkey, JavaScriptCore) |
| **Storage** | Cookies, localStorage, IndexedDB, Cache API |
| **Security** | Enforce same-origin policy, CORS, mixed-content blocking |
| **Navigation** | Manage history, back/forward, redirects |

### Browser process model (multi-process)

Modern browsers (Chrome, Edge, Firefox with Fission, Safari) use multiple processes for stability and security:

```
Browser Process (UI, network, disk)
├── Renderer Process A (site: example.com)
│   ├── Main thread (DOM, CSS, JS)
│   ├── Worker threads
│   └── Compositor thread
├── Renderer Process B (site: analytics.com)
├── GPU Process
├── Utility Process (audio, video)
└── Plugin / Extension processes
```

Each renderer runs in a sandbox: it cannot directly access the filesystem or network. It communicates with the browser process via IPC (inter-process communication).

> **Implication:** A crash in one tab does not bring down the whole browser. Cross-site iframes can be isolated into separate processes (site isolation), mitigating Spectre-style attacks.

---

## 2. Browser Architecture

### Key components

| Component | Role |
|-----------|------|
| **Browser process** | Coordinates UI, network requests, disk access, and renderer processes |
| **Renderer process** | Parses HTML/CSS, runs JavaScript, produces frames |
| **JavaScript engine** | Parses and executes JS (V8 in Chrome/Node, SpiderMonkey in Firefox, JavaScriptCore in Safari) |
| **Network stack** | DNS, HTTP/2/HTTP/3, TLS, caching |
| **Storage layer** | Cookies, LocalStorage, IndexedDB, service worker caches |
| **Compositor** | Combines painted layers into final frames, handled by GPU process |

### The same origin

Two URLs are same-origin if they share scheme, host, and port:

```
https://example.com/app      vs   https://example.com:8080/app   (different port)
https://example.com/app      vs   https://api.example.com/app    (different host)
https://example.com/app      vs   http://example.com/app         (different scheme)
```

The same-origin policy (SOP) is the foundation of browser security: scripts from one origin cannot read data from another origin.

---

## 3. The Rendering Pipeline

Browsers convert HTML/CSS/JS into pixels through a well-defined pipeline.

### Pipeline stages

```
HTML ───► DOM ───┐
                 ├─► Render Tree ───► Layout ───► Paint ───► Composite ───► Screen
CSS   ───► CSSOM ─┘
JS    ───► modifies DOM/CSSOM ─┘
```

1. **HTML parsing** → DOM tree
2. **CSS parsing** → CSSOM tree
3. **Render tree** → DOM + CSSOM combined, only visible nodes
4. **Layout (reflow)** → compute geometry (position, size) for each node
5. **Paint** → fill pixels (colors, text, borders, images)
6. **Composite** → combine layers into final frame (GPU)

### Blocking resources

- HTML parsing pauses at `` tags unless they have `defer` or `async`.
- CSS is render-blocking: the browser waits for the CSSOM before rendering.
- JavaScript can block parsing (unless deferred/async) and can read/modify the DOM.

### Critical rendering path

Optimize by:
- Inlining critical CSS
- Deferring non-critical JS
- Minimizing layout-thrashing (read/write interleaving)

---

## 4. Navigation and Loading

### Navigation lifecycle

```
User clicks link / types URL
        │
        ▼
Browser checks cache / service worker
        │
        ▼
DNS resolution → TCP/TLS → HTTP request
        │
        ▼
Server responds (HTML)
        │
        ▼
Browser parses HTML, fetches sub-resources
        │
        ▼
DOMContentLoaded event (DOM ready)
        │
        ▼
load event (all resources loaded)
        │
        ▼
Page interactive
```

### Key events

| Event | Meaning |
|-------|---------|
| `DOMContentLoaded` | HTML parsed and DOM ready; stylesheets may block it |
| `load` | All resources (images, stylesheets, iframes) loaded |
| `beforeunload` | User is leaving; can prompt to save changes |
| `unload` | Document is being unloaded |

### Redirects

HTTP 3xx redirects add latency. Chained redirects (A → B → C) compound delay. Minimize them.

### Prefetching / preloading

```html
<link rel="preload" href="font.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preconnect" href="https://api.example.com">
<link rel="dns-prefetch" href="https://analytics.example.com">
<link rel="prefetch" href="/next-page.html">
```

- `preload`: fetch early for current navigation.
- `preconnect`: early DNS + TCP + TLS to third-party domain.
- `dns-prefetch`: DNS only.
- `prefetch`: low-priority fetch for likely next navigation.

---

## 5. The Document Object Model (DOM)

The **DOM** is a programming interface for HTML/XML documents. It represents the page as a tree of objects that JavaScript can read and modify.

### DOM is not HTML

HTML is the text source. The DOM is the live in-memory tree built by the parser. JavaScript can mutate the DOM independently of the original HTML source.

```
HTML source:  <div id="app"><span>Hi</span></div>
DOM tree:     Document
              └─ html
                  ├─ head
                  └─ body
                      └─ div#app
                          └─ span ("Hi")
```

### Node types

| Node type | Constant | Example |
|-----------|----------|---------|
| Document | `Node.DOCUMENT_NODE` (9) | `document` |
| Element | `Node.ELEMENT_NODE` (1) | `<div>`, `<p>` |
| Text | `Node.TEXT_NODE` (3) | "Hello world" |
| Comment | `Node.COMMENT_NODE` (8) | `<!-- note -->` |
| DocumentType | `Node.DOCUMENT_TYPE_NODE` (10) | `<!DOCTYPE html>` |

---

## 6. DOM Trees and Nodes

### Tree relationships

Every node (except Document) has exactly one parent. Elements can have multiple children.

```
document
└─ html (documentElement)
   ├─ head
   └─ body
      ├─ header
      ├─ main
      │   ├─ h1
      │   └─ p
      └─ footer
```

### Key properties

| Property | Returns | Notes |
|----------|---------|-------|
| `node.nodeType` | Number | Node type constant |
| `node.nodeName` | String | Tag name (uppercase for elements) |
| `node.parentNode` | Node | Parent node |
| `node.childNodes` | NodeList | All children (including text) |
| `node.children` | HTMLCollection | Element children only |
| `node.firstChild` / `node.lastChild` | Node | First/last child |
| `node.nextSibling` / `node.previousSibling` | Node | Adjacent siblings |
| `element.children` | HTMLCollection | Live collection of element children |

> **Live collections:** `HTMLCollection` and `NodeList` (from `children`, `getElementsByTagName`) update automatically when the DOM changes. `querySelectorAll` returns a static `NodeList`.

---

## 7. DOM Traversal and Manipulation

### Selection

```javascript
const el = document.getElementById('id');          // by ID
const els = document.getElementsByClassName('cls'); // live HTMLCollection
const els = document.getElementsByTagName('div');  // live HTMLCollection
const first = document.querySelector('.cls');      // first match
const all = document.querySelectorAll('.cls');     // static NodeList
```

### Traversal

```javascript
el.parentElement;        // parent element
el.children;             // element children
el.firstElementChild;    // first element child
el.lastElementChild;     // last element child
el.nextElementSibling;   // next element sibling
el.previousElementSibling; // previous element sibling
el.closest('.selector'); // closest ancestor (including self) matching selector
el.matches('.selector'); // boolean: does element match selector?
```

### Creation and insertion

```javascript
const div = document.createElement('div');
div.textContent = 'Hello';
div.id = 'new-div';

parent.appendChild(div);              // append at end
parent.insertBefore(div, ref);        // insert before ref
parent.prepend(div);                  // insert at start
ref.after(div);                       // insert after ref
ref.before(div);                      // insert before ref

const fragment = document.createDocumentFragment();
fragment.appendChild(div);
fragment.appendChild(span);
parent.appendChild(fragment);         // batch insert (one reflow)
```

### Removal and replacement

```javascript
el.remove();                          // remove itself
parent.removeChild(child);            // remove child
parent.replaceChild(newEl, oldEl);    // replace
oldEl.replaceWith(newEl);             // modern replacement
```

### Attributes and classes

```javascript
el.setAttribute('aria-label', 'Close');
el.getAttribute('aria-label');
el.removeAttribute('aria-label');
el.hasAttribute('aria-label');

el.classList.add('active');
el.classList.remove('hidden');
el.classList.toggle('open');
el.classList.contains('active');

el.dataset.userId = '42';             // data-user-id="42"
el.dataset.userId;                    // "42"
```

### Properties vs attributes

- **Attributes** are from HTML (`getAttribute`).
- **Properties** are DOM object state (`el.value`, `el.checked`).
- Keep them in sync carefully; e.g., `input.value` reflects current user input, `input.getAttribute('value')` reflects the initial HTML value.

---

## 8. DOM Events

### Event model

```javascript
button.addEventListener('click', (event) => {
  console.log('button clicked', event.target);
  event.preventDefault();   // cancel default (form submit, anchor)
  event.stopPropagation();  // stop bubbling to ancestors
}, { once: true, passive: true });
```

### Event listener options

| Option | Purpose |
|--------|---------|
| `capture` | Listen in capture phase instead of bubble |
| `once` | Remove listener after first invocation |
| `passive` | Listener will not call `preventDefault` (improves scroll performance) |

### Event object properties

| Property | Meaning |
|----------|---------|
| `event.type` | Event type string (`'click'`, `'submit'`) |
| `event.target` | Element that dispatched the event |
| `event.currentTarget` | Element the listener is attached to |
| `event.preventDefault()` | Cancel default browser action |
| `event.stopPropagation()` | Stop event from propagating |
| `event.stopImmediatePropagation()` | Stop other listeners on same element |
| `event.buttons` / `event.button` | Mouse button pressed |
| `event.key` / `event.code` | Keyboard key |
| `event.clientX` / `event.clientY` | Mouse position in viewport |

### Common events

| Category | Events |
|----------|--------|
| Mouse | `click`, `dblclick`, `mousedown`, `mouseup`, `mousemove`, `mouseenter`, `mouseleave` |
| Keyboard | `keydown`, `keypress`, `keyup` |
| Form | `submit`, `change`, `input`, `focus`, `blur` |
| Document | `DOMContentLoaded`, `load`, `beforeunload` |
| Window | `resize`, `scroll`, `popstate` |
| Drag | `dragstart`, `dragover`, `drop` |

### Event delegation

Attach one listener on a parent to handle events from many children:

```javascript
document.getElementById('list').addEventListener('click', (event) => {
  const target = event.target.closest('button.delete');
  if (!target) return;
  const id = target.dataset.id;
  deleteItem(id);
});
```

> **Benefit:** Works for dynamically added elements; fewer listeners = less memory.

### Removing listeners

```javascript
const handler = (event) => { ... };
el.addEventListener('click', handler);
el.removeEventListener('click', handler); // must be same function reference

// Or use AbortController
const controller = new AbortController();
el.addEventListener('click', handler, { signal: controller.signal });
controller.abort(); // removes all listeners with this signal
```

---

## 9. Forms and Validation

### Form elements

```html
<form id="signup" action="/api/signup" method="POST" novalidate>
  <label for="email">Email</label>
  <input type="email" id="email" name="email" required>
  
  <label for="password">Password</label>
  <input type="password" id="password" name="password" minlength="8" required>
  
  <button type="submit">Sign up</button>
</form>
```

### Form API

```javascript
const form = document.getElementById('signup');

// Listen to submit
form.addEventListener('submit', async (event) => {
  event.preventDefault(); // stop page reload
  
  const formData = new FormData(form); // key/value pairs
  const data = Object.fromEntries(formData.entries());
  
  // Validate
  if (!form.checkValidity()) {
    form.reportValidity(); // show browser validation UI
    return;
  }
  
  // Submit via fetch
  try {
    const response = await fetch(form.action, {
      method: form.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!response.ok) throw new Error('Submission failed');
    form.reset();
  } catch (error) {
    console.error(error);
  }
});
```

### Constraint validation API

| Property/Method | Meaning |
|-----------------|---------|
| `input.validity.valid` | Boolean: field is valid |
| `input.validity.valueMissing` | Required field empty |
| `input.validity.typeMismatch` | Email/URL format wrong |
| `input.validity.rangeOverflow` | Value exceeds max |
| `input.checkValidity()` | Returns boolean without UI |
| `input.reportValidity()` | Returns boolean and shows UI |
| `input.setCustomValidity(msg)` | Set custom error message |
| `form.checkValidity()` / `form.reportValidity()` | Validate whole form |

### Custom validation

```javascript
const email = document.getElementById('email');
email.addEventListener('input', () => {
  if (email.value.includes('example.com')) {
    email.setCustomValidity('example.com addresses are not allowed');
  } else {
    email.setCustomValidity('');
  }
});
```

---

## 10. Browser Storage

Browsers offer several storage mechanisms with different lifetimes, capacities, and APIs.

| Storage | Capacity | Lifetime | Accessible by | Best for |
|---------|----------|----------|---------------|----------|
| **Memory (JS variables)** | RAM | Page lifetime | Same page | Transient state |
| **localStorage** | ~5–10 MB | Persistent (until cleared) | Same origin | User preferences |
| **sessionStorage** | ~5–10 MB | Tab session | Same origin, same tab | Multi-step form draft |
| **Cookies** | ~4 KB each | Configurable (session or persistent) | Same origin, sent with requests | Session IDs, auth tokens |
| **IndexedDB** | Large (hundreds of MB+) | Persistent | Same origin | Complex structured data, offline apps |
| **Cache API** | Large | Persistent | Same origin | Service worker offline assets |
| **SharedArrayBuffer** | RAM | Page lifetime | Same origin (with headers) | Worker communication |

### localStorage / sessionStorage

```javascript
// Write
localStorage.setItem('theme', 'dark');
sessionStorage.setItem('draft', JSON.stringify({ name: 'Alice' }));

// Read
const theme = localStorage.getItem('theme');
const draft = JSON.parse(sessionStorage.getItem('draft'));

// Remove
localStorage.removeItem('theme');
localStorage.clear();

// Listen to changes (other tabs)
window.addEventListener('storage', (event) => {
  console.log('Storage changed:', event.key, event.newValue);
});
```

### Cookies

```javascript
// Document cookie (legacy, limited)
document.cookie = 'session=abc123; path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=3600';

// Read (parse manually)
const cookies = document.cookie.split('; ').reduce((acc, cookie) => {
  const [name, value] = cookie.split('=');
  acc[name] = value;
  return acc;
}, {});
```

**Attributes:** `HttpOnly` (no JS access), `Secure` (HTTPS only), `SameSite` (Lax/Strict/None), `Max-Age`/`Expires`, `Path`, `Domain`.

> **Best practice:** Store auth tokens in `HttpOnly` `SameSite` cookies, not localStorage, to reduce XSS theft risk.

### IndexedDB (asynchronous, transactional)

```javascript
const request = indexedDB.open('MyApp', 1);

request.onupgradeneeded = (event) => {
  const db = event.target.result;
  db.createObjectStore('users', { keyPath: 'id' });
};

request.onsuccess = (event) => {
  const db = event.target.result;
  const tx = db.transaction('users', 'readwrite');
  const store = tx.objectStore('users');
  store.add({ id: 1, name: 'Alice' });
  tx.oncomplete = () => db.close();
};
```

IndexedDB is full-featured but verbose; libraries like idb or Dexie.js simplify it.

---

## 11. Frames and iframes

An `<iframe>` embeds another HTML document inside the current page.

### Same-origin iframes

```html
<iframe id="frame" src="/dashboard"></iframe>
```

```javascript
const iframe = document.getElementById('frame');
iframe.contentWindow;   // Window object of inner document (same-origin)
iframe.contentDocument; // Document object (same-origin)
iframe.contentWindow.postMessage(data, targetOrigin); // cross-origin messaging
```

The inner document can access the parent via `window.parent` or `window.top` (same-origin only).

### Cross-origin iframes

Direct DOM access is blocked by same-origin policy. Communication uses `postMessage`:

```javascript
// Parent → child
iframe.contentWindow.postMessage({ type: 'greet', text: 'hi' }, 'https://child.example.com');

// Child → parent
window.opener.postMessage({ type: 'ack' }, 'https://parent.example.com');

// Listen
window.addEventListener('message', (event) => {
  if (event.origin !== 'https://trusted.example.com') return; // validate origin
  console.log(event.data);
}, false);
```

**Security:** Always validate `event.origin` before trusting `postMessage` data. Never use `*` as targetOrigin when sending sensitive data.

### sandbox attribute

```html
<iframe src="https://untrusted.example.com" sandbox="allow-same-origin allow-scripts"></iframe>
```

`sandbox` restricts iframe capabilities. Omitting `allow-scripts` blocks JavaScript inside the iframe.

---

## 12. Same-Origin Policy and CORS

### Same-Origin Policy (SOP)

SOP restricts how a document or script from one origin can interact with resources from another origin:
- **Reading** cross-origin responses is blocked (DOM, cookies, XHR/fetch response bodies).
- **Writing** (submitting forms, embedding images/scripts) is generally allowed.

SOP prevents malicious sites from reading your email, bank, or internal dashboard.

### CORS (Cross-Origin Resource Sharing)

CORS is an HTTP-header-based mechanism that lets servers opt into cross-origin access.

```http
# Server response
Access-Control-Allow-Origin: https://app.example.com
Access-Control-Allow-Methods: GET, POST, PUT, DELETE
Access-Control-Allow-Headers: Content-Type, Authorization
Access-Control-Allow-Credentials: true
Access-Control-Max-Age: 86400
```

### Simple vs. preflight requests

| Type | Conditions | Behavior |
|------|-----------|----------|
| **Simple** | GET/HEAD/POST with safe content-type (`text/plain`, `multipart/form-data`, `application/x-www-form-urlencoded`) | Browser sends request directly; checks CORS headers on response |
| **Preflight** | Other methods, custom headers, credentials | Browser sends `OPTIONS` first; if approved, sends actual request |

### `fetch` with credentials

```javascript
// Cross-origin with cookies/HTTP auth
fetch('https://api.example.com/data', {
  credentials: 'include', // sends cookies
});
// Server must respond with:
// Access-Control-Allow-Origin: https://app.example.com (exact origin, not *)
// Access-Control-Allow-Credentials: true
```

> **Rule:** `Access-Control-Allow-Origin: *` cannot be used with `credentials: include`. The server must echo the specific origin.

### Common CORS issues

| Symptom | Cause | Fix |
|---------|-------|-----|
| Blocked by CORS policy | Server doesn't send `Access-Control-Allow-Origin` | Configure server CORS headers |
| Credentials error | `*` origin with credentials | Echo specific origin + `Allow-Credentials: true` |
| Preflight fails | Custom header not allowed | Add header to `Access-Control-Allow-Headers` |

---

## 13. Resource Loading and Prioritization

### Loading order

1. HTML parsing begins.
2. `` blocks parsing unless `defer`/`async`.
3. CSS is render-blocking (blocks rendering until CSSOM built).
4. Images, iframes, scripts load in parallel based on priority.

### Script attributes

| Attribute | Behavior |
|-----------|----------|
| (none) | Blocks parsing; executes immediately |
| `defer` | Downloads in parallel; executes in order after parse |
| `async` | Downloads in parallel; executes when ready (no order) |
| `type="module"` | Deferred by default; strict mode |

```html
<script src="critical.js"></script>
<script defer src="analytics.js"></script>
<script async src="ads.js"></script>
<script type="module" src="app.js"></script>
```

### Resource priorities

Browsers assign priorities:
- Highest: HTML, CSS, sync scripts
- High: images in viewport
- Low: offscreen images, prefetch, async scripts

Use `fetchpriority` and `loading` attributes:

```html
<img src="hero.jpg" fetchpriority="high" loading="eager">
<img src="below-fold.jpg" loading="lazy">
<link rel="preload" as="script" href="critical.js" fetchpriority="high">
```

---

## 14. Browser Performance

### Performance metrics

| Metric | Meaning | Good threshold |
|--------|---------|----------------|
| **FCP** (First Contentful Paint) | First content rendered | < 1.8 s |
| **LCP** (Largest Contentful Paint) | Main content visible | < 2.5 s |
| **CLS** (Cumulative Layout Shift) | Unexpected layout movement | < 0.1 |
| **INP** (Interaction to Next Paint) | Response to user input | < 200 ms |
| **TTFB** (Time to First Byte) | Server response time | < 800 ms |

### Layout thrashing

Reading layout properties then writing causes forced reflows:

```javascript
// Bad: read/write interleaving causes multiple reflows
for (let i = 0; i < elements.length; i++) {
  elements[i].style.top = elements[i - 1].offsetTop + 'px'; // read forces reflow
}

// Good: batch reads, then batch writes
const tops = elements.map(el => el.offsetTop); // read all
elements.forEach((el, i) => { el.style.top = tops[i - 1] + 'px'; }); // write all
```

### rAF (requestAnimationFrame)

Use for animations and visual updates:

```javascript
function animate(timestamp) {
  // update positions
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
```

### Debounce and throttle

```javascript
// Debounce: wait until user stops typing
function debounce(fn, delay) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), delay);
  };
}

// Throttle: at most once per delay
function throttle(fn, limit) {
  let last = 0;
  return (...args) => {
    const now = Date.now();
    if (now - last >= limit) {
      last = now;
      fn(...args);
    }
  };
}
```

---

## 15. Browser Security Model

### Same-Origin Policy

Prevents cross-origin reading of resources. Foundation of browser security.

### Mixed Content

HTTPS pages loading HTTP resources are "mixed content." Modern browsers block mixed active content (scripts, iframes) and may downgrade passive content (images).

### Content Security Policy (CSP)

```http
Content-Security-Policy: default-src 'self'; script-src 'self' https://trusted.cdn.com; object-src 'none'; base-uri 'self';
```

Restricts sources for scripts, styles, images, frames, etc. Mitigates XSS.

### Subresource Integrity (SRI)

```html
<script src="https://cdn.example.com/lib.js"
        integrity="sha384-oqVuAfXRKap7fdgcCY5uykM6+R9GqQ8K/uxy9rx7HNQl3Yl1k"
        crossorigin="anonymous"></script>
```

Browser verifies the hash before executing; blocks if mismatched.

### Feature Policy / Permissions Policy

```http
Permissions-Policy: geolocation=(), camera=(), microphone=()
```

Controls which features the page and embedded iframes can use.

### Other headers

| Header | Purpose |
|--------|---------|
| `X-Content-Type-Options: nosniff` | Prevent MIME sniffing |
| `X-Frame-Options: DENY` | Prevent clickjacking (framing) |
| `Referrer-Policy: no-referrer` | Control referrer leakage |
| `Strict-Transport-Security` | Force HTTPS |

---

## 16. DevTools and Debugging

### Chrome/Firefox DevTools panels

| Panel | Use |
|-------|-----|
| **Elements** | Inspect and edit DOM and CSS live |
| **Console** | Run JS, view logs and errors |
| **Sources** | Breakpoints, step-through, scope inspection |
| **Network** | Inspect requests, timing, headers, payloads |
| **Performance** | Record and analyze CPU, rendering, paint |
| **Memory** | Heap snapshots, leak detection |
| **Application** | Storage (cookies, localStorage, IndexedDB), service workers |
| **Security** | Origin, certificate, mixed content |

### Useful console commands

```javascript
console.log(value);
console.table(data);
console.time('label'); console.timeEnd('label');
debugger; // breakpoint
copy(document.querySelector('h1').textContent); // copy to clipboard
$0 // last selected element in Elements panel
```

### Debugging workflow

1. Reproduce the issue.
2. Check Console for errors/warnings.
3. Use Elements panel to inspect computed styles and DOM state.
4. Set breakpoints in Sources panel; step through.
5. Check Network panel for failed/slow requests.
6. Record Performance profile for jank.
7. Fix, verify, and add a regression test.

---

## 17. Practical Examples

### 17.1 DOM hydration of a user list

```html
<ul id="user-list"></ul>
<template id="user-template">
  <li class="user" data-id="">
    <span class="user-name"></span>
    <button class="delete">Delete</button>
  </li>
</template>
```

```javascript
const template = document.getElementById('user-template');
const list = document.getElementById('user-list');

async function loadUsers() {
  const users = await fetch('/api/users').then(r => r.json());
  const fragment = document.createDocumentFragment();
  
  for (const user of users) {
    const clone = template.content.cloneNode(true);
    const li = clone.querySelector('.user');
    li.dataset.id = user.id;
    li.querySelector('.user-name').textContent = user.name;
    li.querySelector('.delete').addEventListener('click', () => deleteUser(user.id));
    fragment.appendChild(li);
  }
  
  list.replaceChildren(fragment); // clear and append all at once
}

async function deleteUser(id) {
  await fetch(`/api/users/${id}`, { method: 'DELETE' });
  document.querySelector(`.user[data-id="${id}"]`)?.remove();
}

loadUsers();
```

### 17.2 Form submission with validation and fetch

```html
<form id="contact" novalidate>
  <input type="email" name="email" required>
  <textarea name="message" required></textarea>
  <button type="submit">Send</button>
  <div id="error" role="alert" aria-live="polite"></div>
</form>
```

```javascript
const form = document.getElementById('contact');
const errorEl = document.getElementById('error');

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  errorEl.textContent = '';
  
  if (!form.checkValidity()) {
    form.reportValidity();
    return;
  }
  
  const data = Object.fromEntries(new FormData(form).entries());
  
  try {
    const res = await fetch(form.action, {
      method: form.method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) throw new Error('Submission failed');
    form.reset();
    errorEl.textContent = 'Message sent!';
    errorEl.style.color = 'green';
  } catch (err) {
    errorEl.textContent = err.message;
  }
});
```

### 17.3 Cross-origin messaging

```javascript
// Parent page
const iframe = document.getElementById('child');
iframe.contentWindow.postMessage({ type: 'login', token: 'abc' }, 'https://child.example.com');

window.addEventListener('message', (event) => {
  if (event.origin !== 'https://child.example.com') return;
  console.log('Child says:', event.data);
});
```

```javascript
// Child iframe
window.addEventListener('message', (event) => {
  if (event.origin !== 'https://parent.example.com') return;
  console.log('Parent token:', event.data.token);
  window.opener.postMessage({ type: 'ack' }, 'https://parent.example.com');
});
```

---

## 18. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is a web browser?**
**A:** A web browser is a user agent that fetches web resources (HTML, CSS, JS, images), interprets them, and presents them to the user as a rendered page.

---

**Q2. What is the DOM?**
**A:** The DOM (Document Object Model) is a programming interface that represents an HTML document as a tree of objects that JavaScript can read and modify.

---

**Q3. What is the difference between HTML and the DOM?**
**A:** HTML is the text source sent by the server; the DOM is the live, in-memory tree built by the browser's parser, which JavaScript can mutate independently.

---

**Q4. What are node types in the DOM?**
**A:** Common node types include Document (9), Element (1), Text (3), Comment (8), and DocumentType (10).

---

**Q5. What is `document.querySelector`?**
**A:** `querySelector` returns the first element matching a CSS selector; `querySelectorAll` returns all matches as a static NodeList.

---

**Q6. What is event bubbling?**
**A:** Event bubbling is the phase where an event propagates from the target element up through its ancestors to the window, allowing parent elements to handle child events.

---

**Q7. What is event delegation?**
**A:** Event delegation attaches a single listener to a parent element and handles events from child targets, reducing listener count and supporting dynamically added elements.

---

**Q8. What is `preventDefault`?**
**A:** `preventDefault()` cancels the browser's default action for an event (e.g., form submission or link navigation) while allowing other handlers to run.

---

**Q9. What is localStorage?**
**A:** localStorage is a persistent key-value storage API available to same-origin pages, surviving page reloads and browser restarts until explicitly cleared.

---

**Q10. What is sessionStorage?**
**A:** sessionStorage is like localStorage but scoped to a single tab session; data is cleared when the tab or browser is closed.

---

**Q11. What is the same-origin policy?**
**A:** The same-origin policy restricts scripts from one origin from reading data from another origin. Two URLs are same-origin if they share scheme, host, and port.

---

**Q12. What is CORS?**
**A:** CORS (Cross-Origin Resource Sharing) is an HTTP-header mechanism that lets servers opt into allowing cross-origin requests to their resources.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the render tree?**
**A:** The render tree combines the DOM and CSSOM, containing only visible nodes to be laid out and painted (elements with `display: none` are excluded).

---

**Q14. What is layout (reflow)?**
**A:** Layout calculates the geometry (position and size) of every render-tree node. It is triggered by DOM changes, style changes, or window resize.

---

**Q15. What is paint?**
**A:** Paint fills in pixels for render-tree nodes: colors, text, borders, images, shadows. It produces bitmaps or display lists per layer.

---

**Q16. What is compositing?**
**A:** Compositing combines painted layers into the final frame shown on screen, typically handled by the GPU via the compositor thread.

---

**Q17. What is render-blocking CSS?**
**A:** The browser blocks rendering until the CSSOM is built, because styles affect layout and paint. Inline critical CSS and defer non-critical stylesheets.

---

**Q18. What is `defer` vs `async` on scripts?**
**A:** `defer` downloads in parallel and executes in order after HTML parsing. `async` downloads in parallel and executes as soon as it finishes, with no guaranteed order.

---

**Q19. What is `DOMContentLoaded` vs `load`?**
**A:** `DOMContentLoaded` fires when the HTML is parsed and DOM is ready (stylesheets may block it). `load` fires when all resources (images, iframes) are fully loaded.

---

**Q20. What is the same-origin definition?**
**A:** Same origin requires matching scheme (protocol), host (domain), and port. Different any of these means cross-origin.

---

**Q21. What is a preflight request?**
**A:** A preflight is an `OPTIONS` request the browser sends before certain cross-origin requests (non-simple methods or custom headers) to verify the server allows the actual request.

---

**Q22. What is `credentials: 'include'` in fetch?**
**A:** It tells fetch to send cookies and HTTP authentication headers with cross-origin requests. The server must respond with a specific origin (not `*`) and `Access-Control-Allow-Credentials: true`.

---

**Q23. What is the sandbox attribute on iframes?**
**A:** `sandbox` restricts iframe capabilities (scripts, forms, popups, navigation). Omitting `allow-scripts` blocks JavaScript inside the iframe.

---

**Q24. What is postMessage?**
**A:** `postMessage` enables cross-origin communication between windows/iframes by sending structured data with a target origin, received via the `message` event.

---

**Q25. What is `event.origin` in postMessage?**
**A:** `event.origin` is the origin of the sender. Always validate it before trusting message data to avoid accepting messages from malicious sites.

---

**Q26. What are cookies attributes `HttpOnly` and `Secure`?**
**A:** `HttpOnly` prevents JavaScript from reading the cookie (mitigates XSS theft); `Secure` ensures the cookie is only sent over HTTPS.

---

**Q27. What is `SameSite` on cookies?**
**A:** `SameSite` controls whether cookies are sent with cross-site requests (`Strict`, `Lax`, or `None`), mitigating CSRF attacks.

---

**Q28. What is a resource hint (`preload`, `preconnect`)?**
**A:** Resource hints tell the browser to fetch or connect early: `preload` fetches a resource for current navigation; `preconnect` performs early DNS/TLS to a domain.

---

**Q29. What is layout thrashing?**
**A:** Layout thrashing occurs when code repeatedly reads layout properties and writes styles in alternation, forcing the browser to recompute layout many times. Batch reads then writes to avoid it.

---

**Q30. What is `requestAnimationFrame`?**
**A:** `requestAnimationFrame` schedules a callback before the next repaint, used for smooth animations synced to the display refresh rate.

---

### 🔴 Advanced Level (≥ 10)

**Q31. What is site isolation and why does it matter?**
**A:** Site isolation runs cross-site iframes in separate renderer processes, preventing one compromised site from reading another site's memory and mitigating Spectre-style attacks.

---

**Q32. What is the critical rendering path?**
**A:** The critical rendering path is the sequence of steps (DOM, CSSOM, render tree, layout, paint, composite) the browser performs to render the initial view. Optimizing it speeds up first paint.

---

**Q33. What is render-blocking vs. parser-blocking?**
**A:** CSS is render-blocking (blocks rendering but not parsing). External scripts without `defer`/`async` are parser-blocking (pause HTML parsing until downloaded and executed).

---

**Q34. What is a live collection vs. a static NodeList?**
**A:** `HTMLCollection` (from `children`, `getElementsByTagName`) updates automatically as the DOM changes. `querySelectorAll` returns a static `NodeList` that does not update.

---

**Q35. What is the inert attribute?**
**A:** `inert` makes an element and its descendants non-focusable and non-interactive, removing them from the accessibility tree. Useful for modals or off-screen panels.

---

**Q36. What is `will-change`?**
**A:** `will-change` hints to the browser that an element will change (e.g., `transform`), allowing it to optimize by promoting to its own layer. Use sparingly.

---

**Q37. What is passive event listener?**
**A:** A passive listener (`{ passive: true }`) promises not to call `preventDefault`, allowing the browser to optimize scrolling without waiting for the listener.

---

**Q38. What is the Shadow DOM?**
**A:** Shadow DOM encapsulates a DOM subtree attached to an element, with scoped styles and markup that don't leak out or get affected by page styles. Basis of Web Components.

---

**Q39. What is a service worker?**
**A:** A service worker is a background script that intercepts network requests, enables offline caching (Cache API), push notifications, and background sync independent of the page.

---

**Q40. What is `AbortController` and how is it used with fetch?**
**A:** `AbortController` allows cancelling a fetch request (or event listeners) by calling `abort()`, which rejects the fetch promise with an `AbortError`.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A page shows a blank white screen for several seconds before content appears. What do you check?**
**A:**
1. Check the Network tab: is HTML delayed (TTFB) or are critical resources (CSS/JS) slow?
2. Check for render-blocking CSS or synchronous scripts in `<head>` delaying first paint.
3. Look for long tasks in the Performance panel blocking the main thread.
4. Check if a large JS bundle is parsing/executing before rendering.
5. Inline critical CSS, defer non-critical JS, and use `loading="eager"` on the hero image.
6. Add a loading skeleton so users see progress instead of blank screen.

---

**Q42. A cross-origin `fetch` fails with a CORS error, but the same URL works in the browser address bar. What's happening?**
**A:**
1. The browser address bar is a top-level navigation (allowed cross-origin). `fetch` is a script-initiated cross-origin request subject to CORS.
2. Check if the server sends `Access-Control-Allow-Origin` matching your origin (or `*` for non-credential requests).
3. If sending cookies/authorization, the server must echo your exact origin and set `Access-Control-Allow-Credentials: true`, and fetch must use `credentials: 'include'`.
4. Check for preflight (`OPTIONS`) failures if using custom headers or non-simple methods.
5. Contact the API owner to add CORS headers, or route requests through your own same-origin proxy.

---

**Q43. A third-party iframe can't be accessed from your page. What are your options?**
**A:**
1. Direct DOM access to a cross-origin iframe is blocked by SOP.
2. Use `postMessage` with `event.origin` validation to exchange messages.
3. If you control the iframe, have it expose a messaging API (`window.parent.postMessage`).
4. Consider a server-side proxy if you need to fetch and display its data without iframe constraints.

---

**Q44. LocalStorage data is shared across tabs and causing conflicts. How do you handle it?**
**A:**
1. Listen to the `storage` event to react to changes from other tabs.
2. Use unique keys per tab/session (include a tab/session ID) to avoid collisions.
3. For per-tab drafts, prefer `sessionStorage` instead of `localStorage`.
4. For coordinated state across tabs, use a `BroadcastChannel` or `shared worker`.

---

**Q45. Your page janks when scrolling because of an expensive scroll handler. How do you fix it?**
**A:**
1. Throttle or debounce the scroll handler (run at most once per 16 ms for 60 fps).
2. Use a passive listener: `addEventListener('scroll', handler, { passive: true })`.
3. Avoid layout reads/writes inside the handler (no `offsetTop`, `getBoundingClientRect` interleaved with style changes).
4. Move visual updates to `requestAnimationFrame`.
5. Consider `IntersectionObserver` instead of scroll listeners for visibility-based logic.

---

## 19. Glossary

| Term | Meaning |
|------|---------|
| **Browser** | User agent that fetches, parses, and renders web resources |
| **Renderer process** | Browser process that parses HTML/CSS, runs JS, and produces frames |
| **DOM** | Document Object Model — in-memory tree of the page |
| **CSSOM** | CSS Object Model — parsed CSS styles |
| **Render tree** | DOM + CSSOM combined, visible nodes only |
| **Layout / Reflow** | Computing geometry of render-tree nodes |
| **Paint** | Filling pixels for render-tree nodes |
| **Composite** | Combining layers into the final frame |
| **Same-Origin Policy** | Restricts cross-origin script access to data |
| **CORS** | HTTP-header mechanism allowing controlled cross-origin access |
| **preflight** | `OPTIONS` request before certain cross-origin requests |
| **postMessage** | Cross-origin window/iframe messaging API |
| **localStorage** | Persistent same-origin key-value storage |
| **sessionStorage** | Tab-session key-value storage |
| **IndexedDB** | Transactional, structured client-side database |
| **iframe** | Inline frame embedding another HTML document |
| **CSP** | Content Security Policy — restricts resource sources |
| **SRI** | Subresource Integrity — hash verification of fetched resources |
| **FCP** | First Contentful Paint |
| **LCP** | Largest Contentful Paint |
| **CLS** | Cumulative Layout Shift |

---

## 20. Further Reading

- *High Performance Browser Networking* — Ilya Grigorik (https://hpbn.co)
- *How Browsers Work* — Tali Garsiel and Paul Irish
- [MDN Web Docs — DOM](https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model)
- [MDN Web Docs — CORS](https://developer.mozilla.org/en-US/docs/Web/HTTP/CORS)
- [MDN Web Docs — Window.postMessage](https://developer.mozilla.org/en-US/docs/Web/API/Window/postMessage)
- [Web Storage API — MDN](https://developer.mozilla.org/en-US/docs/Web/API/Web_Storage_API)
- [IndexedDB — MDN](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API)
- [Web Vitals — web.dev](https://web.dev/vitals/)
- [Browser Security Handbook — Michał Zalewski](https://github.com/google/BrowserSecurityHandbook/)

---

### ✅ Summary

> **Browsers** are multi-process, sandboxed applications that turn HTML/CSS/JS into pixels through a rendering pipeline (DOM → CSSOM → render tree → layout → paint → composite). The **DOM** is the live, scriptable tree of the page, manipulated through traversal, insertion, removal, and event listeners. **Same-origin policy** is the security foundation; **CORS** and **postMessage** enable controlled cross-origin communication. Browsers offer storage tiers (localStorage, sessionStorage, cookies, IndexedDB) with different lifetimes and capacities. Optimize the critical rendering path, avoid layout thrashing, use passive listeners and `requestAnimationFrame`, and debug with DevTools. Validate origins in `postMessage`, set secure cookie attributes, and use CSP/SRI to harden pages.

*End of document.*
