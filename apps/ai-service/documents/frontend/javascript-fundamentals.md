---
title: JavaScript Fundamentals
topic: javascript-fundamentals
role: frontend
license_note: Original engineering handbook material.
---

# JavaScript Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on modern JavaScript for frontend engineers. It covers the language runtime, types, functions, closures, scope, asynchronous programming (callbacks, promises, async/await), the event loop, modules, classes, prototypes, DOM events, error handling, performance, and debugging. It assumes familiarity with HTML/CSS but no prior JavaScript knowledge, and goes deep enough to be useful for building interactive web applications. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to JavaScript](#1-introduction-to-javascript)
2. [The JavaScript Runtime and Event Loop](#2-the-javascript-runtime-and-event-loop)
3. [Values, Types, and Variables](#3-values-types-and-variables)
4. [Operators and Expressions](#4-operators-and-expressions)
5. [Control Flow](#5-control-flow)
6. [Functions](#6-functions)
7. [Scope and Closures](#7-scope-and-closures)
8. [Objects and Prototypes](#8-objects-and-prototypes)
9. [Classes](#9-classes)
10. [Arrays and Collections](#10-arrays-and-collections)
11. [Asynchronous JavaScript](#11-asynchronous-javascript)
12. [Promises](#12-promises)
13. [Async/Await](#13-async-await)
14. [Modules](#14-modules)
15. [Error Handling](#15-error-handling)
16. [The DOM and Events](#16-the-dom-and-events)
17. [Modern JavaScript Features](#17-modern-javascript-features)
18. [Performance and Memory](#18-performance-and-memory)
19. [Debugging and Tooling](#19-debugging-and-tooling)
20. [Practical Examples](#20-practical-examples)
21. [Questions & Answers](#21-questions--answers)
22. [Glossary](#22-glossary)
23. [Further Reading](#23-further-reading)

---

## 1. Introduction to JavaScript

**JavaScript** (JS) is a high-level, dynamic, multi-paradigm programming language that is one of the core technologies of the web, alongside HTML and CSS. It runs in browsers (client-side) and on servers (Node.js), enabling interactivity on web pages.

### What JavaScript does

JavaScript makes pages dynamic:
- Responds to user actions (clicks, input, key presses)
- Manipulates the DOM (adds, removes, changes elements)
- Makes network requests (fetch, XMLHttpRequest)
- Validates forms and manages state
- Animates and renders graphics (Canvas, WebGL via libraries)

### JavaScript characteristics

| Characteristic | Meaning |
|----------------|---------|
| **High-level** | Abstracts memory management (garbage collected) |
| **Dynamic** | Types are associated with values, not variables |
| **Multi-paradigm** | Supports imperative, object-oriented, and functional styles |
| **Single-threaded** | One call stack; concurrency via the event loop |
| **Just-in-time compiled** | Modern engines (V8, SpiderMonkey) compile to machine code at runtime |

### Where JavaScript runs

```
Client-side: Browser (DOM, fetch, localStorage, IndexedDB)
Server-side: Node.js (file system, network, databases)
Mobile: React Native, Capacitor
Desktop: Electron
```

---

## 2. The JavaScript Runtime and Event Loop

JavaScript is single-threaded: one call stack executes one piece of code at a time. Concurrency is handled by the runtime (browser or Node) through the **event loop**.

### Event loop components

```
┌─────────────────────────────────────────────┐
│  Call Stack                                 │  ← currently executing code
├─────────────────────────────────────────────┤
│  Web APIs / Node APIs                       │  ← timers, fetch, DOM events
├─────────────────────────────────────────────┤
│  Task Queue (macrotasks)                    │  ← setTimeout, I/O, UI events
│  Microtask Queue                            │  ← promise callbacks
└─────────────────────────────────────────────┘
```

### Event loop order

1. Execute the current call stack (synchronous code).
2. When the stack is empty, execute **all** microtasks (promise `.then` callbacks) until the microtask queue is empty.
3. Render (if needed).
4. Execute one macrotask from the task queue (e.g., a `setTimeout` callback).
5. Return to step 2.

### Example

```javascript
console.log('1: start');

setTimeout(() => console.log('2: timeout'), 0);

Promise.resolve().then(() => console.log('3: promise'));

console.log('4: end');

// Output:
// 1: start
// 4: end
// 3: promise      ← microtask runs before macrotask
// 2: timeout      ← macrotask runs after
```

> **Key point:** Microtasks (promises) have priority over macrotasks (setTimeout, I/O). Never block the call stack with long-running synchronous work — it freezes the UI.

---

## 3. Values, Types, and Variables

### Data types

JavaScript has eight types:

| Type | Example | Notes |
|------|---------|-------|
| `String` | `"hello"` | Text |
| `Number` | `42`, `3.14`, `NaN` | All numbers are IEEE 754 doubles |
| `BigInt` | `9007199254740991n` | Arbitrary precision integers |
| `Boolean` | `true`, `false` | Logical |
| `Undefined` | `undefined` | Declared but not assigned |
| `Null` | `null` | Intentional absence |
| `Symbol` | `Symbol('id')` | Unique, immutable identifier |
| `Object` | `{}`, `[]`, `function` | Key-value collections |

`typeof` returns a string, but has quirks:
- `typeof null === 'object'` (historical bug)
- `typeof [] === 'object'` (arrays are objects)

### Variables

| Declaration | Scope | Reassignable? | Redeclarable? | Hoisted? |
|-------------|-------|---------------|---------------|----------|
| `var` | Function | Yes | Yes | Yes (initialized `undefined`) |
| `let` | Block | Yes | No | Yes (temporal dead zone) |
| `const` | Block | No | No | Yes (temporal dead zone) |

```javascript
let count = 0;      // reassignable
const PI = 3.14;    // constant binding (object contents can still change)
const user = { name: 'Alice' };
user.name = 'Bob';  // OK — mutating the object, not reassigning the variable
// user = {};        // TypeError — cannot reassign const
```

> **Recommendation:** Prefer `const` by default. Use `let` only when reassignment is needed. Avoid `var` in modern code.

### Temporal dead zone

`let` and `const` declarations are hoisted but not initialized. Accessing them before declaration throws a `ReferenceError`:

```javascript
console.log(x);   // ReferenceError (TDZ)
let x = 5;
```

---

## 4. Operators and Expressions

### Arithmetic

`+`, `-`, `*`, `/`, `%`, `**` (exponentiation), `++`, `--`

### Comparison

| Operator | Meaning | Coercion? |
|----------|---------|-----------|
| `==` | Loose equality | Yes (type coercion) |
| `===` | Strict equality | No |
| `!=` | Loose inequality | Yes |
| `!==` | Strict inequality | No |
| `>`, `<`, `>=`, `<=` | Comparison | Yes (coerces to number) |

```javascript
1 == '1'    // true   (coercion)
1 === '1'   // false  (different types)
null == undefined  // true
null === undefined // false
NaN === NaN   // false (NaN is never equal to itself)
```

> **Rule:** Always use `===` and `!==`. Avoid `==`/`!=` to prevent silent type-coercion bugs.

### Logical

- `||` (OR), `&&` (AND), `!` (NOT)
- Nullish coalescing: `??` (returns right side only if left is `null` or `undefined`)
- Optional chaining: `?.` (short-circuits if left side is `null`/`undefined`)

```javascript
const name = user?.profile?.name ?? 'Guest';
```

### Bitwise

`&`, `|`, `^`, `~`, `<<`, `>>`, `>>>`. Operate on 32-bit integers; rarely needed in application code.

---

## 5. Control Flow

### Conditionals

```javascript
if (condition) {
  // ...
} else if (other) {
  // ...
} else {
  // ...
}
```

### Ternary

```javascript
const status = isLoggedIn ? 'Welcome' : 'Please log in';
```

### Switch

```javascript
switch (status) {
  case 'pending':
    showSpinner();
    break;
  case 'success':
    showResult();
    break;
  default:
    showError();
}
```

### Loops

```javascript
// for
for (let i = 0; i < items.length; i++) { }

// for...of (iterables)
for (const item of items) { }

// for...in (object keys — avoid for arrays)
for (const key in obj) { }

// while
while (condition) { }

// do...while
do { } while (condition);
```

### `break` and `continue`

- `break` exits the loop.
- `continue` skips to the next iteration.

> **Best practice:** Prefer `for...of` and array methods (`map`, `filter`, `forEach`) over manual index loops for readability.

---

## 6. Functions

### Function declarations

```javascript
function add(a, b) {
  return a + b;
}
add(2, 3); // 5
```

### Function expressions

```javascript
const add = function(a, b) {
  return a + b;
};
```

### Arrow functions

```javascript
const add = (a, b) => a + b;

const square = x => x * x;

const log = (...args) => console.log(...args);
```

Arrow functions:
- Have lexical `this` (do not bind their own `this`).
- Cannot be used as constructors (`new`).
- Do not have `arguments` object.

### Default parameters

```javascript
function greet(name = 'Guest') {
  return `Hello, ${name}`;
}
```

### Rest and spread

```javascript
// Rest: gather remaining args into array
function sum(...numbers) {
  return numbers.reduce((total, n) => total + n, 0);
}

// Spread: expand array/object
const arr = [1, 2, 3];
const copied = [...arr];
const obj = { a: 1, ...{ b: 2 } };
```

### Immediately Invoked Function Expressions (IIFE)

```javascript
(async () => {
  const data = await fetchData();
  console.log(data);
})();
```

---

## 7. Scope and Closures

### Scope

Scope determines where variables are accessible:
- **Global scope:** Accessible everywhere.
- **Function scope:** `var` is function-scoped.
- **Block scope:** `let`/`const` are scoped to `{}` blocks.

```javascript
if (true) {
  let blockScoped = 'inside';
  var functionScoped = 'inside';
}
console.log(blockScoped);   // ReferenceError
console.log(functionScoped); // 'inside'
```

### Closures

A **closure** is a function that remembers variables from its outer (lexical) scope even after the outer function has returned.

```javascript
function makeCounter() {
  let count = 0;
  return function() {
    count += 1;
    return count;
  };
}

const counter = makeCounter();
console.log(counter()); // 1
console.log(counter()); // 2
```

`count` is private — only the returned function can access it.

### Common closure pitfall

```javascript
// Bug: all callbacks see the final value of i
for (var i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100); // logs 3, 3, 3
}

// Fix: use let (block-scoped per iteration)
for (let i = 0; i < 3; i++) {
  setTimeout(() => console.log(i), 100); // logs 0, 1, 2
}
```

> **Rule:** Use `let` in loops to avoid closure-over-loop-variable bugs.

---

## 8. Objects and Prototypes

### Object literals

```javascript
const user = {
  name: 'Alice',
  age: 30,
  greet() {
    return `Hi, I'm ${this.name}`;
  },
};
```

### Property access

```javascript
user.name;        // dot notation
user['age'];      // bracket notation (dynamic keys)
```

### Prototypes

Every object has a prototype (another object it inherits from). Property lookup walks the prototype chain.

```javascript
const animal = { speaks: true };
const dog = Object.create(animal);
dog.barks = true;

console.log(dog.speaks); // true (inherited from animal)
```

### `this`

`this` refers to the execution context and depends on how a function is called:

| Call pattern | `this` |
|--------------|--------|
| `obj.method()` | `obj` |
| `func()` | `undefined` (strict mode) / `globalThis` (sloppy) |
| `new Func()` | The new instance |
| `func.call(obj, ...)` | `obj` |
| Arrow function | Lexical `this` (from enclosing scope) |

```javascript
const obj = {
  name: 'Alice',
  greet: function() { console.log(this.name); },
};
obj.greet(); // 'Alice'

const fn = obj.greet;
fn(); // undefined (lost context)
```

> **Best practice:** Use arrow functions for callbacks to preserve `this`, or explicitly bind (`obj.greet.bind(obj)`).

---

## 9. Classes

Classes (ES6+) are syntactic sugar over prototype-based inheritance.

```javascript
class Person {
  #id;                      // private field (modern)
  static count = 0;         // static property

  constructor(name, age) {
    this.name = name;
    this.age = age;
    Person.count += 1;
  }

  greet() {
    return `Hi, I'm ${this.name}`;
  }

  static getCount() {
    return Person.count;
  }
}

class Employee extends Person {
  constructor(name, age, title) {
    super(name, age);       // call parent constructor
    this.title = title;
  }

  greet() {
    return `${super.greet()} I'm a ${this.title}`;
  }
}

const e = new Employee('Bob', 30, 'Engineer');
console.log(e.greet());     // 'Hi, I'm Bob I'm a Engineer'
console.log(Employee.getCount()); // 1
```

### Class features

- `constructor`: initialization
- `super()`: call parent constructor (required in derived classes before `this`)
- `static`: belongs to the class, not instances
- `#field`: truly private fields (enforced at runtime)
- `extends`: inheritance

---

## 10. Arrays and Collections

### Arrays

```javascript
const nums = [1, 2, 3, 4, 5];

// Common methods (non-mutating preferred)
nums.map(n => n * 2);        // [2, 4, 6, 8, 10]
nums.filter(n => n > 2);     // [3, 4, 5]
nums.reduce((acc, n) => acc + n, 0); // 15
nums.find(n => n === 3);     // 3
nums.findIndex(n => n === 3); // 2
nums.some(n => n > 4);       // true
nums.every(n => n > 0);      // true
nums.forEach(n => console.log(n));
```

### Array mutability

Methods that **mutate** the original array: `push`, `pop`, `shift`, `unshift`, `splice`, `sort`, `reverse`.  
Methods that **return new arrays**: `map`, `filter`, `slice`, `concat`, `flat`, `flatMap`.

> **Best practice:** Prefer non-mutating methods in frontend frameworks (React, etc.) where state immutability matters.

### Other collections

| Collection | Use | Key features |
|------------|-----|--------------|
| `Map` | Key-value with any key type | Preserves insertion order, `size` property |
| `Set` | Unique values | `add`, `has`, `delete`, `size` |
| `WeakMap` | Keys are objects, GC-friendly | No iteration |
| `WeakSet` | Unique objects, GC-friendly | No iteration |

```javascript
const cache = new Map();
cache.set('key', 'value');
cache.get('key');

const tags = new Set(['a', 'b', 'a']);
tags.has('a');   // true
tags.size;       // 2
```

---

## 11. Asynchronous JavaScript

JavaScript is single-threaded but handles async operations through the event loop and Web APIs / Node APIs.

### Callbacks (legacy)

```javascript
fs.readFile('file.txt', (err, data) => {
  if (err) handleError(err);
  else process(data);
});
```

Problems: "callback hell," inverted control, hard error handling.

### Promises (modern)

A Promise represents a value that will be available eventually (or an error).

```javascript
const promise = fetch('/api/data');
promise
  .then(response => response.json())
  .then(data => console.log(data))
  .catch(error => console.error(error));
```

Promise states: `pending`, `fulfilled`, `rejected`.

---

## 12. Promises

### Creating promises

```javascript
const delay = (ms) => new Promise((resolve, reject) => {
  setTimeout(() => {
    if (ms < 0) reject(new Error('Negative delay'));
    else resolve(ms);
  }, ms);
});
```

### Consuming promises

```javascript
delay(100)
  .then(value => console.log(value))
  .catch(err => console.error(err))
  .finally(() => console.log('done'));
```

### Promise combinators

| Combinator | Behavior |
|------------|----------|
| `Promise.all([p1, p2])` | Resolves when all resolve; rejects if any rejects |
| `Promise.race([p1, p2])` | Settles when first settles |
| `Promise.allSettled([p1, p2])` | Waits for all, returns status for each |
| `Promise.any([p1, p2])` | Resolves when first fulfills |

```javascript
// Fetch multiple in parallel, fail fast
const [users, posts] = await Promise.all([
  fetch('/api/users').then(r => r.json()),
  fetch('/api/posts').then(r => r.json()),
]);

// All settle regardless of failure
const results = await Promise.allSettled([p1, p2, p3]);
const successes = results.filter(r => r.status === 'fulfilled');
```

> **Rule:** Always attach `.catch()` or use `try/catch` with `async/await` to avoid unhandled rejections.

---

## 13. Async/Await

`async`/`await` (ES2017) lets you write asynchronous code that reads synchronously.

```javascript
async function fetchUser(id) {
  const response = await fetch(`/api/users/${id}`);
  if (!response.ok) throw new Error('Failed');
  const data = await response.json();
  return data;
}
```

### Sequential vs. parallel

```javascript
// Sequential (slower — second waits for first)
const user = await fetchUser(1);
const posts = await fetchPosts();

// Parallel (faster — both start at once)
const [user, posts] = await Promise.all([
  fetchUser(1),
  fetchPosts(),
]);
```

### Error handling

```javascript
async function safeFetch() {
  try {
    const data = await riskyOperation();
    return data;
  } catch (error) {
    console.error(error);
    return null;
  } finally {
    cleanup();
  }
}
```

> **Rule:** An `async` function always returns a Promise. `await` only works inside `async` functions (or top-level await in modules).

---

## 14. Modules

JavaScript modules (ESM) let you split code into files with explicit imports/exports.

```javascript
// utils.js
export const PI = 3.14;
export function add(a, b) { return a + b; }
export default function multiply(a, b) { return a * b; }

// main.js
import { PI, add } from './utils.js';
import multiply from './utils.js';

console.log(add(2, 3));
```

### Module characteristics

- Strict mode is automatic.
- Top-level variables are module-scoped (not global).
- Imports are live bindings (re-exports update).
- Modules are singletons (executed once, cached).
- `type="module"` in `<script>` tag.

### Dynamic imports

```javascript
const module = await import('./utils.js');
module.add(2, 3);
```

Use dynamic imports for code splitting (lazy loading) in frontend applications.

---

## 15. Error Handling

### `try/catch/finally`

```javascript
try {
  const data = JSON.parse(input);
} catch (error) {
  console.error('Parse failed:', error.message);
} finally {
  console.log('Always runs');
}
```

### Throwing errors

```javascript
throw new Error('Something went wrong');
throw { code: 404, message: 'Not found' }; // can throw any value
```

### Error types

| Type | Use |
|------|-----|
| `Error` | General |
| `TypeError` | Wrong type |
| `ReferenceError` | Undefined variable |
| `SyntaxError` | Invalid syntax |
| `RangeError` | Value out of range |

### Unhandled rejections

```javascript
window.addEventListener('unhandledrejection', (event) => {
  console.error('Unhandled promise rejection:', event.reason);
});
```

> **Best practice:** Create custom error classes for application-specific errors (`class ValidationError extends Error`), and always handle async errors.

---

## 16. The DOM and Events

### Selecting elements

```javascript
const el = document.getElementById('id');
const els = document.querySelectorAll('.class');
const first = document.querySelector('.class');
```

### Manipulating elements

```javascript
el.textContent = 'New text';
el.innerHTML = '<strong>bold</strong>';  // caution: XSS risk
el.setAttribute('aria-label', 'Close');
el.classList.add('active');
el.classList.remove('hidden');
el.style.color = 'red';
```

### Creating and removing

```javascript
const div = document.createElement('div');
div.textContent = 'Hello';
parent.appendChild(div);
parent.removeChild(div);
// or
div.remove();
```

### Events

```javascript
button.addEventListener('click', (event) => {
  console.log('clicked', event.target);
  event.preventDefault();   // stop default (form submit, link)
  event.stopPropagation();  // stop bubbling to parents
});
```

### Event phases

1. **Capture:** window → target
2. **Target:** at the target element
3. **Bubble:** target → window

```javascript
el.addEventListener('click', handler, { capture: true });  // capture phase
```

### Event delegation

Attach one listener to a parent instead of many listeners to children:

```javascript
document.getElementById('list').addEventListener('click', (event) => {
  if (event.target.matches('button.delete')) {
    deleteItem(event.target.dataset.id);
  }
});
```

> **Best practice:** Use `addEventListener` (not inline `onclick`), prefer event delegation for dynamic lists, and always `removeEventListener` or use `AbortController` to prevent memory leaks.

---

## 17. Modern JavaScript Features

| Feature | Example |
|---------|---------|
| Optional chaining | `user?.address?.city` |
| Nullish coalescing | `value ?? 'default'` |
| Logical assignment | `a ||= b`, `a &&= b`, `a ??= b` |
| Numeric separators | `1_000_000` |
| Private fields | `class A { #x = 1; }` |
| `Object.entries/values/keys` | Object inspection |
| `Array.prototype.flat/flatMap` | Array flattening |
| `String.prototype.trimStart/trimEnd` | String trimming |
| `Promise.allSettled/any` | Promise combinators |
| `Intl` | Internationalization (dates, numbers, currencies) |

```javascript
const formatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
});
formatter.format(1234.56); // "$1,234.56"
```

---

## 18. Performance and Memory

### Common issues

| Issue | Cause | Fix |
|-------|-------|-----|
| Blocking main loop | Long sync computation | Use Web Workers, chunk work |
| Memory leaks | Forgotten listeners, closures | Remove listeners, weak maps |
| Excessive reflows | DOM read/write thrashing | Batch DOM reads/writes |
| Large bundles | Unused code | Tree-shaking, code splitting |

### Memory management

JavaScript is garbage-collected. Memory leaks happen when references are unintentionally retained:

```javascript
// Leak: listener never removed
element.addEventListener('click', handler);
// Fix:
const handler = () => {};
element.addEventListener('click', handler);
element.removeEventListener('click', handler);

// Or with AbortController
const controller = new AbortController();
element.addEventListener('click', handler, { signal: controller.signal });
controller.abort(); // removes listener
```

### WeakMap/WeakSet

Allow garbage collection of objects used as keys:

```javascript
const cache = new WeakMap();
cache.set(obj, data);  // obj can be GC'd if no other references
```

---

## 19. Debugging and Tooling

### Console

```javascript
console.log(value);
console.table(arrayOfObjects);
console.time('label');
// ... code ...
console.timeEnd('label');
console.trace();   // stack trace
console.assert(condition, message);
```

### Debugger

```javascript
debugger;  // pauses execution if DevTools open
```

### Common debugging techniques

- `console.log` for quick checks (but don't leave in production).
- `debugger` statement for breakpoints.
- Chrome/Firefox DevTools: Sources panel (breakpoints, step-through, scope), Network panel (XHR/fetch), Performance panel (profiling), Memory panel (heap snapshots).
- `Error.stack` for stack traces.
- `window.onerror` for global error handling.

---

## 20. Practical Examples

### 20.1 Fetch with async/await and error handling

```javascript
async function fetchJson(url, options = {}) {
  try {
    const response = await fetch(url, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error(`Fetch failed for ${url}:`, error);
    throw error;
  }
}

// Usage
fetchJson('/api/users/1')
  .then(user => console.log(user))
  .catch(err => alert(err.message));
```

### 20.2 Event delegation for a dynamic list

```html
<ul id="todo-list">
  <li data-id="1"><button class="delete">Delete</button> Buy milk</li>
  <li data-id="2"><button class="delete">Delete</button> Walk dog</li>
</ul>
```

```javascript
document.getElementById('todo-list').addEventListener('click', (event) => {
  const button = event.target.closest('.delete');
  if (!button) return;
  const li = button.closest('li');
  const id = li.dataset.id;
  deleteTodo(id);
  li.remove();
});

async function deleteTodo(id) {
  await fetchJson(`/api/todos/${id}`, { method: 'DELETE' });
}
```

### 20.3 Module-based counter (private state via closure)

```javascript
// counter.js
export function createCounter() {
  let count = 0;
  return {
    increment: () => ++count,
    decrement: () => --count,
    get: () => count,
  };
}

// main.js
import { createCounter } from './counter.js';
const c = createCounter();
c.increment();
console.log(c.get()); // 1
```

### 20.4 Promise.all with error handling

```javascript
async function loadDashboard() {
  try {
    const [user, notifications, settings] = await Promise.all([
      fetchJson('/api/user'),
      fetchJson('/api/notifications'),
      fetchJson('/api/settings'),
    ]);
    return { user, notifications, settings };
  } catch (error) {
    // One failed call rejects all — handle gracefully
    console.error('Dashboard load failed:', error);
    throw error;
  }
}

// For partial tolerance, use Promise.allSettled:
async function loadDashboardTolerant() {
  const results = await Promise.allSettled([
    fetchJson('/api/user'),
    fetchJson('/api/notifications'),
  ]);
  return results.map((r, i) =>
    r.status === 'fulfilled' ? r.value : { error: r.reason, source: i }
  );
}
```

---

## 21. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is JavaScript?**
**A:** JavaScript is a high-level, dynamic, multi-paradigm programming language that is a core technology of the web, used to add interactivity to web pages and run servers via Node.js.

---

**Q2. What are the primitive data types in JavaScript?**
**A:** String, Number, BigInt, Boolean, Undefined, Null, and Symbol. Objects (including arrays and functions) are the non-primitive type.

---

**Q3. What is the difference between `let`, `const`, and `var`?**
**A:** `let` and `const` are block-scoped; `var` is function-scoped. `const` cannot be reassigned. `let` and `const` have a temporal dead zone (cannot be accessed before declaration); `var` is hoisted and initialized as `undefined`.

---

**Q4. What is `typeof null`?**
**A:** `typeof null` returns `'object'`, which is a long-standing bug in JavaScript. `null` is its own type but reports as `'object'`.

---

**Q5. What is the difference between `==` and `===`?**
**A:** `==` performs type coercion before comparing; `===` compares both value and type without coercion. Always prefer `===` and `!==`.

---

**Q6. What is hoisting?**
**A:** Hoisting is JavaScript's behavior of moving declarations to the top of their scope during compilation. `var` declarations are initialized as `undefined`; `let`/`const` declarations are hoisted but uninitialized (temporal dead zone).

---

**Q7. What is a closure?**
**A:** A closure is a function that retains access to variables from its outer (lexical) scope even after the outer function has returned.

---

**Q8. What is `this` in JavaScript?**
**A:** `this` refers to the execution context and depends on how a function is invoked: method call (`obj.method()`), `new`, `call`/`apply`, or arrow functions (lexical `this`).

---

**Q9. What is the event loop?**
**A:** The event loop is the mechanism that allows JavaScript to handle asynchronous operations despite being single-threaded, by processing the call stack, then microtasks, then macrotasks.

---

**Q10. What is a Promise?**
**A:** A Promise represents the eventual completion (or failure) of an asynchronous operation and its resulting value. It can be pending, fulfilled, or rejected.

---

**Q11. What is `async`/`await`?**
**A:** `async` declares a function that returns a Promise; `await` pauses execution until a Promise settles, letting asynchronous code read like synchronous code.

---

**Q12. What are ES modules?**
**A:** ES modules (`import`/`export`) let you split code into files with explicit dependencies. They are strict-mode, singleton-cached, and use live bindings.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the temporal dead zone?**
**A:** The temporal dead zone is the period between entering scope and the actual `let`/`const` declaration, during which accessing the variable throws a `ReferenceError`.

---

**Q14. What is the difference between `null` and `undefined`?**
**A:** `undefined` means a variable has been declared but not assigned. `null` is an assigned value meaning intentional absence of an object reference. `null == undefined` is true, but `null === undefined` is false.

---

**Q15. What is `NaN`?**
**A:** `NaN` (Not-a-Number) is a special numeric value resulting from invalid math operations. `NaN !== NaN`; use `Number.isNaN()` to check for it.

---

**Q16. What is arrow function `this` binding?**
**A:** Arrow functions do not bind their own `this`; they inherit `this` lexically from the enclosing scope, making them ideal for callbacks.

---

**Q17. What is the difference between `call`, `apply`, and `bind`?**
**A:** `call` and `apply` invoke a function with a given `this` immediately (`apply` takes arguments as an array); `bind` returns a new function with `this` permanently bound.

---

**Q18. What is prototype chain lookup?**
**A:** When accessing a property, JavaScript checks the object itself, then its prototype, then the prototype's prototype, up to `Object.prototype` and finally `null`.

---

**Q19. What are array iterator methods?**
**A:** `map`, `filter`, `reduce`, `find`, `findIndex`, `some`, `every`, `forEach`, `flat`, `flatMap` transform or inspect arrays without manual loops.

---

**Q20. What is the difference between mutating and non-mutating array methods?**
**A:** Mutating methods (`push`, `splice`, `sort`) change the original array. Non-mutating methods (`map`, `filter`, `slice`) return a new array. Prefer non-mutating for state management.

---

**Q21. What is `Map` vs. plain object for key-value storage?**
**A:** `Map` allows any key type (including objects), preserves insertion order, has a `size` property, and is easier to iterate. Plain objects are simpler but keys are strings/symbols only.

---

**Q22. What is `Set`?**
**A:** `Set` stores unique values of any type. Useful for deduplication and membership testing (`has`).

---

**Q23. What is optional chaining (`?.`)?**
**A:** `?.` short-circuits and returns `undefined` if the left side is `null` or `undefined`, avoiding errors when accessing nested properties (`user?.profile?.name`).

---

**Q24. What is nullish coalescing (`??`)?**
**A:** `??` returns the right-hand side only if the left-hand side is `null` or `undefined` (unlike `||`, which treats all falsy values as missing).

---

**Q25. What is `Promise.all` vs `Promise.allSettled`?**
**A:** `Promise.all` rejects immediately if any promise fails. `Promise.allSettled` waits for all and returns an array of `{status, value/reason}` for each, regardless of outcome.

---

**Q26. What is `Promise.race`?**
**A:** `Promise.race` settles as soon as the first promise in the iterable settles (fulfills or rejects), adopting its outcome.

---

**Q27. What is event delegation?**
**A:** Event delegation attaches a single event listener to a parent element and handles events from child targets using `event.target`, reducing listener count and handling dynamic elements.

---

**Q28. What are the three phases of DOM events?**
**A:** Capture (window → target), Target (at the target), and Bubble (target → window). Listeners can be registered for capture or bubble phase.

---

**Q29. What is `preventDefault()`?**
**A:** `preventDefault()` cancels the browser's default action for an event (e.g., form submission, link navigation) while allowing other handlers to run.

---

**Q30. What is `stopPropagation()`?**
**A:** `stopPropagation()` prevents the event from propagating to parent elements in the bubble (or capture) phase, stopping other listeners on ancestors from firing.

---

### 🔴 Advanced Level (≥ 10)

**Q31. What are microtasks and macrotasks in the event loop?**
**A:** Microtasks (promise callbacks, `queueMicrotask`) run after the current task and before the next macrotask. Macrotasks (`setTimeout`, I/O, UI events) run one per loop iteration. Microtasks are drained completely between macrotasks.

---

**Q32. What is a memory leak in JavaScript?**
**A:** A memory leak occurs when memory is no longer needed but still referenced, preventing garbage collection — common causes include forgotten event listeners, closures, and timers.

---

**Q33. What is `WeakMap` and when is it useful?**
**A:** `WeakMap` holds key-value pairs where keys are objects and are weakly referenced — if the key object is garbage collected, the entry is removed. Use for caching metadata without preventing GC.

---

**Q34. What is tree-shaking?**
**A:** Tree-shaking removes unused exports from the final bundle during bundling (ES modules are statically analyzable), reducing bundle size.

---

**Q35. What is the difference between `import` and dynamic `import()`?**
**A:** Static `import` is evaluated at module load time. Dynamic `import()` returns a Promise and loads the module on demand, enabling code splitting and lazy loading.

---

**Q36. What are private class fields (`#field`)?**
**A:** `#field` declares a truly private field accessible only within the class body, enforced at runtime (unlike naming conventions like `_field`).

---

**Q37. What is a Web Worker?**
**A:** A Web Worker runs JavaScript in a background thread, separate from the main thread, allowing CPU-intensive work without blocking the UI.

---

**Q38. What is `AbortController`?**
**A:** `AbortController` lets you cancel fetch requests and event listeners by calling `abort()`, which rejects the promise or removes listeners associated with its signal.

---

**Q39. What is `Intl`?**
**A:** `Intl` is the Internationalization API for language-sensitive formatting and comparison (dates, numbers, currencies, collation) based on locale.

---

**Q40. What is the difference between `for...in` and `for...of`?**
**A:** `for...in` iterates over enumerable property keys (including inherited ones) — use for objects. `for...of` iterates over iterable values (arrays, strings, maps, sets) — use for arrays.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A click handler on a dynamically added button doesn't fire. What's wrong and how do you fix it?**
**A:**
1. The button was added to the DOM after the listener was attached directly to it, so the listener never bound.
2. Fix: use event delegation — attach the listener to a static parent (e.g., `<ul>` or `document`) and check `event.target.matches('.button-class')` or `event.target.closest('.button-class')`.
3. Verify the selector matches the button and that no other handler calls `stopPropagation()` and blocks the event.
4. Test by adding new buttons dynamically and clicking them.

---

**Q42. A `fetch` call hangs forever and never rejects. How do you handle it?**
**A:**
1. `fetch` does not reject on HTTP error statuses (4xx/5xx) — only on network failure. Always check `response.ok`.
2. Browsers' `fetch` has no timeout by default. Wrap it with `AbortController` and `setTimeout`:
   ```javascript
   const controller = new AbortController();
   const timeout = setTimeout(() => controller.abort(), 5000);
   const response = await fetch(url, { signal: controller.signal });
   clearTimeout(timeout);
   ```
3. Catch `AbortError` separately from other errors.
4. Display a user-friendly timeout message.

---

**Q43. A promise chain has unhandled rejections in production. How do you fix and prevent them?**
**A:**
1. Add `.catch()` to every promise chain, or wrap `async` functions in `try/catch`.
2. Listen to `window.onunhandledrejection` to log and track them in production.
3. Prefer `async/await` with `try/catch` — it makes error handling more visible and harder to forget.
4. In CI, run tests that assert unhandled rejections don't occur.
5. Use a global error boundary (React Error Boundary, Vue errorHandler) for UI errors.

---

**Q44. JavaScript bundles are too large and slow to load. How do you reduce bundle size?**
**A:**
1. Enable tree-shaking by using ES modules and removing unused imports.
2. Code-split with dynamic `import()` so only needed code loads initially.
3. Replace heavy libraries with smaller alternatives (e.g., date-fns instead of moment.js).
4. Analyze the bundle with a tool (webpack-bundle-analyzer, esbuild) to find large dependencies.
5. Lazy-load routes and offscreen components.

---

**Q45. Event listeners cause memory leaks in a single-page application. How do you prevent them?**
**A:**
1. Remove listeners when components unmount (`removeEventListener`).
2. Use `AbortController`: pass `{ signal: controller.signal }` to `addEventListener`, then `controller.abort()` on unmount.
3. Avoid attaching listeners to global objects (`window`, `document`) without cleanup.
4. Use event delegation on a static parent instead of per-element listeners.
5. In React, use the cleanup function of `useEffect`; in Vue, use `unmounted`.

---

## 22. Glossary

| Term | Meaning |
|------|---------|
| **JavaScript** | High-level, dynamic, multi-paradigm language for web interactivity |
| **Event loop** | Mechanism handling async operations in a single-threaded runtime |
| **Call stack** | Stack of functions currently executing |
| **Microtask** | High-priority async job (promise callbacks) |
| **Macrotask** | Lower-priority async job (`setTimeout`, I/O) |
| **Closure** | Function retaining access to outer scope variables |
| **Hoisting** | Declarations moved to top of scope during compilation |
| **Temporal dead zone** | Period before `let`/`const` initialization where access throws |
| **Promise** | Object representing eventual completion of an async operation |
| **Async/await** | Syntax for writing asynchronous code that reads synchronously |
| **ES Module** | Standard module system using `import`/`export` |
| **DOM** | Document Object Model — tree representation of HTML |
| **Event delegation** | Single listener on parent handling child events |
| **Bubbling** | Event phase propagating from target up to ancestors |
| **Tree-shaking** | Removing unused code from bundles |
| **Web Worker** | Background thread for JavaScript execution |

---

## 23. Further Reading

- *You Don't Know JS (2nd Edition)* — Kyle Simpson (6-book series)
- *Eloquent JavaScript* — Marijn Haverbeke
- *Effective JavaScript* — David Herman
- [MDN Web Docs — JavaScript](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
- [JavaScript.info](https://javascript.info/)
- [V8 Blog — JavaScript engine internals](https://v8.dev/blog)
- [TC39 — ECMAScript specification](https://tc39.es/)
- [You Might Not Need jQuery](https://github.com/oneuijs/You-Dont-Need-jQuery)

---

### ✅ Summary

> **JavaScript** is the programming language of the web: single-threaded, dynamic, and event-driven. Master values/types, scope and closures, prototypes/classes, and the event loop. Prefer `const`/`let`, `===`, arrow functions, and ES modules. Handle asynchrony with Promises and `async/await`, always catch errors, and use `Promise.all`/`allSettled` for parallel work. Manipulate the DOM with `querySelector`/`addEventListener`, use event delegation, and clean up listeners to avoid leaks. Optimize by avoiding main-thread blocking, using `transform`/`opacity` for animation, and tree-shaking/code-splitting bundles.

*End of document.*
