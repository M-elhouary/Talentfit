---
title: Frontend Testing
topic: frontend-testing
role: frontend
license_note: Original engineering handbook material.
---

# Frontend Testing — A Complete Guide

> **Author's note:** This document is a self-contained reference on frontend testing for frontend engineers and QA engineers. It covers the testing pyramid for frontend, unit testing (functions, hooks, components), component testing with React Testing Library, interaction testing, user-event vs fireEvent, mocking (API, timers, modules), snapshot testing, integration testing, end-to-end testing with Playwright/Cypress, visual regression testing, accessibility testing, performance testing, CI integration, flaky tests, test data management, mock service worker (MSW), and strategy. It assumes familiarity with React and JavaScript but goes deep enough to be useful for building a reliable, maintainable frontend test suite. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Frontend Testing](#1-introduction-to-frontend-testing)
2. [The Frontend Testing Pyramid](#2-the-frontend-testing-pyramid)
3. [Unit Testing](#3-unit-testing)
4. [Component Testing with React Testing Library](#4-component-testing-with-react-testing-library)
5. [Interactions and user-event](#5-interactions-and-userevent)
6. [Queries and Accessibility](#6-queries-and-accessibility)
7. [Mocking (API, Timers, Modules)](#7-mocking-api-timers-modules)
8. [Mock Service Worker (MSW)](#8-mock-service-worker-msw)
9. [Snapshot Testing](#9-snapshot-testing)
10. [Testing Hooks](#10-testing-hooks)
11. [Testing Forms](#11-testing-forms)
12. [Integration Testing](#12-integration-testing)
13. [End-to-End Testing](#13-end-to-end-testing)
14. [Visual Regression Testing](#14-visual-regression-testing)
15. [Accessibility Testing](#15-accessibility-testing)
16. [Performance Testing](#16-performance-testing)
17. [Test Data Management](#17-test-data-management)
18. [CI/CD Integration](#18-ci-cd-integration)
19. [Flaky Tests](#19-flaky-tests)
20. [Test Strategy and Planning](#20-test-strategy-and-planning)
21. [Practical Examples](#21-practical-examples)
22. [Questions & Answers](#22-questions--answers)
23. [Glossary](#23-glossary)
24. [Further Reading](#24-further-reading)

---

## 1. Introduction to Frontend Testing

**Frontend testing** verifies that client-side applications render correctly, respond to user input, handle data and errors, remain accessible, and perform acceptably across browsers and devices. Unlike backend testing, frontend testing must account for the DOM, asynchronous rendering, user interactions, browser APIs, and network variability.

### Goals

| Goal | Description |
|------|-------------|
| **Correctness** | UI renders expected content; interactions produce expected results |
| **Regression protection** | Changes don't break existing behavior |
| **Accessibility** | UI is usable by people with disabilities |
| **Performance** | Rendering and interactions meet latency budgets |
| **Confidence to deploy** | Teams can ship frequently without fear |
| **Documentation** | Tests serve as executable specification of behavior |

### Frontend testing challenges

- The DOM is mutable and global.
- Rendering is asynchronous (React batches updates, Suspense, data fetching).
- User interactions are varied (click, type, scroll, keyboard, touch).
- Network requests are asynchronous and can fail.
- Browser APIs (localStorage, geolocation, matchMedia) vary by environment.
- Cross-browser and cross-device differences.

---

## 2. The Frontend Testing Pyramid

```
        /\
       /  \      E2E (few, slow, brittle — full browser flows)
      /    \
     /      \   Integration (moderate — multiple components + mock API)
    /________\
   Unit       (many, fast — hooks, utilities, pure functions)
   Component  (many — single components in isolation)
```

| Level | Scope | Speed | Tools | Quantity |
|-------|-------|-------|-------|----------|
| **Unit** | Pure functions, hooks, custom logic | Fast (<50ms) | Vitest/Jest | Many |
| **Component** | Single component + DOM | Fast (<200ms) | React Testing Library | Many |
| **Integration** | Component + API mocks + router | Moderate | RTL + MSW | Some |
| **E2E** | Full browser flow (navigate, click, assert) | Slow | Playwright/Cypress | Few |

### Guideline ratios (approximate)

- **50–70% unit + component tests**
- **20–30% integration tests**
- **5–10% E2E tests** (critical happy paths only)

> **Principle:** Push as much logic as possible into pure functions and custom hooks (unit-testable). Keep components thin. E2E tests should cover critical user flows only (signup, checkout, login).

---

## 3. Unit Testing

Unit tests verify a single unit of work in isolation — a function, custom hook, or utility — with no DOM and no external dependencies.

### Example: utility function

```javascript
// utils/currency.js
export function formatCurrency(amount, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
  }).format(amount);
}

// utils/currency.test.js
import { formatCurrency } from './currency';

test('formats USD amount', () => {
  expect(formatCurrency(1234.5)).toBe('$1,234.50');
});

test('formats EUR amount', () => {
  expect(formatCurrency(1234.5, 'EUR')).toBe('€1,234.50');
});

test('handles zero', () => {
  expect(formatCurrency(0)).toBe('$0.00');
});
```

### Example: custom hook

```javascript
// hooks/useCounter.js
import { useState } from 'react';

export function useCounter(initialValue = 0) {
  const [count, setCount] = useState(initialValue);
  const increment = () => setCount(c => c + 1);
  const decrement = () => setCount(c => c - 1);
  const reset = () => setCount(initialValue);
  return { count, increment, decrement, reset };
}

// hooks/useCounter.test.js
import { renderHook, act } from '@testing-library/react';
import { useCounter } from './useCounter';

test('increments count', () => {
  const { result } = renderHook(() => useCounter(0));
  expect(result.current.count).toBe(0);
  act(() => {
    result.current.increment();
  });
  expect(result.current.count).toBe(1);
});

test('reset restores initial value', () => {
  const { result } = renderHook(() => useCounter(5));
  act(() => {
    result.current.increment();
    result.current.decrement();
    result.current.reset();
  });
  expect(result.current.count).toBe(5);
});
```

### Unit testing best practices

- Test behavior, not implementation (don't assert on internal state names).
- One logical assertion per test where possible.
- Use descriptive test names: `should_increment_count_when_increment_called`.
- Avoid testing third-party library internals.

---

## 4. Component Testing with React Testing Library

**React Testing Library (RTL)** tests components as a user would — by querying the DOM and interacting with it. It discourages testing implementation details (state, refs, internal methods).

### Setup

```javascript
// test setup (setupTests.js or vitest setup)
import '@testing-library/jest-dom/vitest'; // or @testing-library/jest-dom
```

### Basic render and query

```javascript
import { render, screen } from '@testing-library/react';
import Button from './Button';

test('renders button text and calls onClick', () => {
  const handleClick = vi.fn();
  render(<Button onClick={handleClick}>Submit</button>);
  
  const button = screen.getByRole('button', { name: /submit/i });
  expect(button).toBeInTheDocument();
  
  fireEvent.click(button);
  expect(handleClick).toHaveBeenCalledTimes(1);
});
```

### Common queries (in priority order)

| Query | Use when |
|-------|----------|
| `getByRole` | Elements with ARIA roles (button, link, textbox, heading) |
| `getByLabelText` | Form inputs associated with labels |
| `getByPlaceholderText` | Fallback when no label |
| `getByText` | Non-interactive text elements |
| `getByTestId` | Last resort (data-testid attributes) |
| `getByAltText` | Images |
| `getByTitle` | Elements with title attribute |

> **Rule:** Prefer queries that reflect how users find things (role, label text, text). Avoid `data-testid` unless no semantic alternative exists.

### Rendering with context/providers

```javascript
const customRender = (ui, options = {}) => {
  return render(ui, { wrapper: AuthProvider, ...options });
};

// Usage
customRender(<Dashboard />);
const user = screen.getByText(/welcome, alice/i);
```

### Testing props and state indirectly

```javascript
// Don't do this (implementation detail):
// expect(component.state.count).toBe(1);

// Do this (observe behavior):
render(<Counter />);
fireEvent.click(screen.getByText('+'));
expect(screen.getByText('Count: 1')).toBeInTheDocument();
```

### async rendering (findBy)

```javascript
test('shows user after async fetch', async () => {
  render(<UserProfile userId={1} />);
  // findBy* returns a promise and retries until found/timeout
  const name = await screen.findByText(/alice/i);
  expect(name).toBeInTheDocument();
});
```

---

## 5. Interactions and user-event

### fireEvent vs user-event

| | fireEvent | user-event |
|---|-----------|------------|
| Dispatches events | Yes | Yes |
| Realistic (typing, blur, focus order) | No | Yes |
| Async (returns promises) | No | Yes |
| Recommended | Simple unit tests | User-facing interactions |

### user-event example

```javascript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import LoginForm from './LoginForm';

test('logs in user with valid credentials', async () => {
  const user = userEvent.setup();
  render(<LoginForm />);
  
  await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
  await user.type(screen.getByLabelText(/password/i), 'secret123');
  await user.click(screen.getByRole('button', { name: /sign in/i }));
  
  expect(screen.getByText(/welcome/i)).toBeInTheDocument();
});
```

### Common interactions

```javascript
await user.click(element);
await user.dblClick(element);
await user.type(element, 'text');
await user.clear(element);
await user.selectOptions(select, 'option');
await user.hover(element);
await user.unhover(element);
await user.tab(); // keyboard navigation
await user.keyboard('{Enter}');
```

---

## 6. Queries and Accessibility

### Writing accessible queries

Tests that query by role and label naturally verify accessibility:

```javascript
// Good: finds button by accessible name
const btn = screen.getByRole('button', { name: /submit/i });

// Good: finds input by associated label
const input = screen.getByLabelText(/email/i);

// Bad: finds by class (implementation detail)
const btn = screen.getByClassName('btn-submit'); // avoid
```

### Accessibility assertions with jest-dom

```javascript
expect(button).toBeDisabled();
expect(input).toHaveFocus();
expect(dialog).toBeAccessible();
expect(element).toHaveAttribute('aria-expanded', 'true');
expect(element).toHaveStyle('color: red');
expect(link).toHaveAttribute('href', '/about');
```

### Testing keyboard navigation

```javascript
test('closes modal on Escape key', async () => {
  const user = userEvent.setup();
  render(<Modal isOpen />);
  
  await user.keyboard('{Escape}');
  expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
});
```

### Testing focus management

```javascript
test('moves focus to modal on open', async () => {
  const user = userEvent.setup();
  render(<App />);
  
  await user.click(screen.getByRole('button', { name: /open modal/i }));
  expect(screen.getByRole('dialog')).toHaveFocus();
});
```

---

## 7. Mocking (API, Timers, Modules)

### Mocking API with vi.fn (Vitest) or jest.fn

```javascript
import { vi } from 'vitest';

// Mock a module
vi.mock('../api/user', () => ({
  fetchUser: vi.fn().mockResolvedValue({ id: 1, name: 'Alice' }),
}));

import { fetchUser } from '../api/user';

test('fetches user', async () => {
  const user = await fetchUser(1);
  expect(fetchUser).toHaveBeenCalledWith(1);
  expect(user.name).toBe('Alice');
});
```

### Mocking timers

```javascript
test('calls callback after delay', async () => {
  vi.useFakeTimers();
  const callback = vi.fn();
  
  setTimeout(callback, 1000);
  expect(callback).not.toHaveBeenCalled();
  
  vi.advanceTimersByTime(1000);
  expect(callback).toHaveBeenCalledTimes(1);
  
  vi.useRealTimers();
});
```

### Mocking modules

```javascript
vi.mock('uuid', () => ({ v4: () => 'fixed-uuid-123' }));

test('uses fixed uuid', () => {
  expect(createItem()).toHaveProperty('id', 'fixed-uuid-123');
});
```

### Mocking window.matchMedia (common in responsive tests)

```javascript
vi.stubGlobal('matchMedia', (query) => ({
  matches: false,
  media: query,
  onchange: null,
  addListener: vi.fn(), // deprecated
  removeListener: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
  dispatchEvent: vi.fn(),
}));
```

---

## 8. Mock Service Worker (MSW)

**MSW** intercepts network requests at the service worker level, letting you mock REST/GraphQL APIs in tests and development.

### Setup (Vitest + React)

```javascript
// src/mocks/handlers.js
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('/api/users/:id', ({ params }) => {
    return HttpResponse.json({ id: params.id, name: 'Alice' });
  }),
  http.post('/api/login', async ({ request }) => {
    const { email } = await request.json();
    if (email === 'admin@example.com') {
      return HttpResponse.json({ token: 'abc' }, { status: 200 });
    }
    return HttpResponse.json({ error: 'invalid' }, { status: 401 });
  }),
];

// test/setupTests.js
import { setupServer } from 'msw/node';
import { handlers } from '../src/mocks/handlers';

const server = setupServer(...handlers);

beforeAll(() => server.listen());
afterEach(() => server.resetHandlers());
afterAll(() => server.close());
```

### Usage in tests

```javascript
test('shows error on 401', async () => {
  // Override handler for this test
  server.use(
    http.post('/api/login', () => HttpResponse.json({ error: 'invalid' }, { status: 401 }))
  );
  
  render(<LoginForm />);
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/email/i), 'wrong@example.com');
  await user.type(screen.getByLabelText(/password/i), 'pw');
  await user.click(screen.getByRole('button', { name: /sign in/i }));
  
  expect(screen.getByText(/invalid/i)).toBeInTheDocument();
});
```

### Dynamic response based on request

```javascript
http.get('/api/items', ({ request }) => {
  const url = new URL(request.url);
  const page = url.searchParams.get('page') || '1';
  return HttpResponse.json({ items: [], page: Number(page) });
});
```

### Benefits

- Tests run against real fetch/XHR, no module mocking of fetch needed.
- Same mocks can be used in development and tests.
- Network errors, delays, and status codes are easy to simulate.

```javascript
// Simulate slow network
server.use(
  http.get('/api/slow', () => {
    return new Promise((resolve) => {
      setTimeout(() => resolve(HttpResponse.json({ data: 'ok' })), 5000);
    });
  })
);

// Simulate network failure
http.get('/api/fail', () => {
  return HttpResponse.error();
});
```

---

## 9. Snapshot Testing

**Snapshot tests** capture a serialized render output and compare against a stored snapshot on future runs. Useful for catching unintended UI changes.

### Basic usage

```javascript
test('renders user profile snapshot', () => {
  const { container } = render(<UserProfile user={{ name: 'Alice' }} />);
  expect(container.firstChild).toMatchSnapshot();
});
```

### When to use

- Stable UI components (design system components).
- Detecting accidental changes to rendered markup.

### When NOT to use

- Frequently changing UI (snapshots become noise).
- As a substitute for behavior assertions (snapshots don't assert correctness).
- Large complex snapshots (hard to review in PRs).

### Best practices

- Review snapshots in PRs.
- Use `toMatchInlineSnapshot()` for small components (keeps snapshot in test file).
- Update snapshots intentionally (`-u` flag) only after confirming changes are correct.
- Never snapshot dynamic values (timestamps, random IDs) — use mocks or `expect.anything()`.

```javascript
expect(container).toMatchInlineSnapshot(`
  <div>
    <h1>Hello, Alice</h1>
  </div>
`);
```

---

## 10. Testing Hooks

Use `renderHook` from `@testing-library/react` to test custom hooks in isolation.

```javascript
import { renderHook, act } from '@testing-library/react';
import { useCounter } from './useCounter';

test('increments and decrements', () => {
  const { result } = renderHook(() => useCounter(0));
  
  act(() => result.current.increment());
  expect(result.current.count).toBe(1);
  
  act(() => result.current.decrement());
  expect(result.current.count).toBe(0);
});
```

### Hooks with dependencies

```javascript
test('refetches when userId changes', async () => {
  const { result, rerender } = renderHook(
    ({ id }) => useUser(id),
    { initialProps: { id: 1 } }
  );
  
  expect(result.current.data).toBeUndefined();
  await waitFor(() => expect(result.current.data?.name).toBe('Alice'));
  
  rerender({ id: 2 });
  await waitFor(() => expect(result.current.data?.name).toBe('Bob'));
});
```

---

## 11. Testing Forms

```javascript
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SignupForm from './SignupForm';

test('submits form data', async () => {
  const onSubmit = vi.fn();
  render(<SignupForm onSubmit={onSubmit} />);
  
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/email/i), 'alice@example.com');
  await user.type(screen.getByLabelText(/password/i), 'password123');
  await user.click(screen.getByRole('button', { name: /sign up/i }));
  
  expect(onSubmit).toHaveBeenCalledWith({
    email: 'alice@example.com',
    password: 'password123',
  });
});

test('shows validation error for empty email', async () => {
  const user = userEvent.setup();
  render(<SignupForm />);
  
  await user.click(screen.getByRole('button', { name: /sign up/i }));
  
  expect(screen.getByText(/email is required/i)).toBeInTheDocument();
});
```

### Testing controlled vs uncontrolled

- Controlled: assert `value` prop reflects state; assert `onChange` updates state.
- Uncontrolled: assert `ref.current.value` after interaction; test submit handler reads ref.

---

## 12. Integration Testing

Integration tests verify multiple components work together, often with mocked APIs (MSW).

```javascript
test('checkout flow end-to-end within component tree', async () => {
  const user = userEvent.setup();
  render(<CheckoutFlow />);
  
  await user.click(screen.getByText(/proceed to checkout/i));
  await user.type(screen.getByLabelText(/card number/i), '4242424242424242');
  await user.click(screen.getByRole('button', { name: /pay/i }));
  
  await waitFor(() => expect(screen.getByText(/order confirmed/i)).toBeInTheDocument());
});
```

### What integration tests cover

- Multi-step flows (wizards, checkout).
- Component + API interaction (list → detail → edit → save).
- Router navigation between pages.
- Global state (Context/Redux/Zustand) + components.

---

## 13. End-to-End Testing

**E2E tests** run in a real browser and verify complete user flows across the application (and often against a real or staging backend).

### Playwright example

```javascript
// tests/checkout.spec.ts
import { test, expect } from '@playwright/test';

test('user can complete checkout', async ({ page }) => {
  await page.goto('/products');
  await page.click('text=Add to cart >> nth=0');
  await page.click('text=Checkout');
  await page.fill('input[name="email"]', 'alice@example.com');
  await page.click('button:has-text("Place order")');
  await expect(page.locator('.confirmation')).toContainText('Order confirmed');
});
```

### Cypress example

```javascript
// cypress/e2e/checkout.cy.js
it('completes checkout', () => {
  cy.visit('/products');
  cy.contains('Add to cart').first().click();
  cy.contains('Checkout').click();
  cy.get('input[name="email"]').type('alice@example.com');
  cy.contains('Place order').click();
  cy.get('.confirmation').should('contain.text', 'Order confirmed');
});
```

### E2E best practices

- Test critical paths only (login, signup, checkout, core workflow).
- Use stable selectors (`data-testid` or accessible roles) — avoid brittle class names.
- Wait for network/idle state explicitly (`waitForResponse`, `cy.wait`).
- Run against a staging environment or local production build, not `npm run dev`.
- Screenshot/video on failure for debugging.
- Keep E2E suite small; it's the slowest and most brittle.

### E2E vs integration

| Aspect | Integration | E2E |
|--------|-------------|-----|
| Browser | jsdom (simulated) | Real browser |
| Network | Mocked (MSW) | Real or stubbed |
| Speed | Fast | Slow |
| Reliability | High | Lower |
| Scope | Component tree | Whole app + navigation |

---

## 14. Visual Regression Testing

**Visual regression testing** compares screenshots of UI components against baseline images to detect unintended visual changes.

### Tools

- **Storybook + Storyshots** (snapshot stories as images).
- **Percy**, **Chromatic**, **Loki** (visual review platforms).
- **Playwright** (`page.screenshot()` + `toMatchSnapshot`).

### Example with Playwright

```javascript
test('dashboard matches baseline', async ({ page }) => {
  await page.goto('/dashboard');
  await expect(page).toHaveScreenshot('dashboard.png');
});
```

### Best practices

- Test key pages and components (homepage, pricing, dashboard).
- Run on a single, consistent browser/viewport.
- Review visual diffs in PRs.
- Update baselines intentionally after design changes.
- Combine with accessibility tests (visual doesn't guarantee accessible).

> **Caveat:** Visual tests are sensitive to fonts, OS rendering, anti-aliasing, and dynamic content (dates, ads). Use them sparingly.

---

## 15. Accessibility Testing

### Automated a11y testing

**jest-axe** or **axe-core** integration:

```javascript
import { configure, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';

configure({ rules: {} }); // optional rule config

expect.extend(toHaveNoViolations);

test('page should not have accessibility violations', async () => {
  const { container } = render(<Form />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### Manual a11y checklist

- [ ] All images have `alt` text (or `alt=""` for decorative).
- [ ] All form inputs have associated `<label>` or `aria-label`.
- [ ] Color contrast meets WCAG AA (4.5:1 normal text, 3:1 large).
- [ ] Keyboard navigation works (Tab order, Enter/Space activation).
- [ ] Focus visible on interactive elements.
- [ ] ARIA attributes used correctly (`aria-expanded`, `aria-live`, `aria-controls`).
- [ ] Page has a sensible heading hierarchy (h1 → h2 → h3).
- [ ] Skip link present for keyboard users.
- [ ] Color is not the only means of conveying information.

### Testing keyboard navigation

```javascript
test('tab order follows DOM order', async () => {
  const user = userEvent.setup();
  render(<Form />);
  
  await user.tab();
  expect(screen.getByLabelText(/name/i)).toHaveFocus();
  await user.tab();
  expect(screen.getByLabelText(/email/i)).toHaveFocus();
});
```

### Testing screen reader announcements

```javascript
test('announces successful form submission', async () => {
  const user = userEvent.setup();
  render(<Form />);
  
  await user.type(screen.getByLabelText(/name/i), 'Alice');
  await user.click(screen.getByRole('button', { name: /submit/i }));
  
  expect(await screen.findByRole('status')).toHaveTextContent('Form submitted successfully');
});
```

---

## 16. Performance Testing

### What to test

- Initial render time.
- Time to interactive for key pages.
- Re-render cost on state updates.
- Bundle size impact of changes.

### React Profiler

```javascript
import { Profiler } from 'react';

function onRenderCallback(id, phase, actualDuration, baseDuration) {
  console.log(`${id} ${phase} took ${actualDuration.toFixed(2)}ms`);
}

<Profiler id="App" onRender={onRenderCallback}>
  <App />
</Profiler>
```

### Bundle size testing

```javascript
// size-limit.config.js
module.exports = [
  { path: "dist/*.js", limit: "150 kB" },
  { path: "dist/*.css", limit: "30 kB" },
];
```

### Core Web Vitals in tests

| Metric | Target |
|--------|--------|
| LCP | < 2.5s |
| INP | < 200ms |
| CLS | < 0.1 |

Use Playwright metrics or Lighthouse CI.

---

## 17. Test Data Management

### Strategies

| Strategy | Description | Trade-off |
|----------|-------------|-----------|
| **Fixtures** | Static JSON data files | Deterministic, but brittle as schema changes |
| **Factories** | Programmatic data generation (factory-bot, faker) | Flexible, realistic |
| **MSW handlers** | API responses per test | Realistic request/response cycle |
| **Database seeding** | Real DB for E2E | Most realistic, slowest |

### Best practices

- One logical dataset per test.
- Avoid shared mutable state between tests (parallel test isolation).
- Deterministic data (fixed IDs, timestamps; no `Date.now()` or `Math.random()` in assertions).
- Clean up after tests (MSW `resetHandlers`, localStorage cleanup).
- Never use production data (PII) in tests.

### Factory example

```javascript
// factories/user.js
import { faker } from '@faker-js/faker';

export function makeUser(overrides = {}) {
  return {
    id: faker.string.uuid(),
    email: faker.internet.email(),
    name: faker.person.fullName(),
    role: 'user',
    ...overrides,
  };
}

// Usage in test
const user = makeUser({ role: 'admin' });
```

---

## 18. CI/CD Integration

### CI pipeline example (GitHub Actions)

```yaml
name: Frontend Tests

on:
  push:
    branches: [main]
  pull_request:

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
      - run: npm ci
      - run: npm run lint
      - run: npm run test -- --coverage
      - run: npm run build
      - uses: codecov/codecov-action@v3
        with:
          file: ./coverage/lcov.info
```

### Playwright CI

```yaml
- run: npx playwright install --with-deps
- run: npx playwright test
```

### Best practices

- Run unit/component tests on every push (fast feedback).
- Run E2E on PRs or nightly (slower).
- Fail the build on test failure.
- Publish coverage reports.
- Keep CI pipeline under 10–15 minutes (parallelize).
- Cache `node_modules` and browser binaries (Playwright).

---

## 19. Flaky Tests

**Flaky tests** pass sometimes and fail sometimes without code changes. They erode trust in the suite.

### Common causes

| Cause | Fix |
|-------|-----|
| Timing / race conditions | Use `waitFor`/`findBy` instead of fixed sleeps |
| Async data not resolved | `await screen.findBy...` or `waitFor` |
| Shared state (localStorage, MSW handlers) | Reset state between tests |
| Test order dependence | Run tests in random order to detect; isolate |
| Third-party flakiness (network) | Mock all external APIs with MSW |
| DOM not cleaned up | `cleanup()` after each test (RTL auto-cleans) |

### Handling flaky tests

1. **Detect:** Run tests repeatedly (`vitest --retry 3`, `jest --runInBand` multiple times).
2. **Quarantine:** Move flaky tests to a separate suite that doesn't block merges.
3. **Fix:** Address root cause (don't just retry blindly).
4. **Retry cautiously:** Only retry known-flaky tests with a cap and tracking.

> **Rule:** Never leave a flaky test in the main suite "because it usually passes." It trains the team to ignore failures.

---

## 20. Test Strategy and Planning

### Risk-based testing

| Risk area | Testing emphasis |
|-----------|-----------------|
| Payments, financial transactions | Extensive unit + integration + E2E |
| Authentication/authorization | Security-focused tests, multiple user roles |
| Core business logic | Heavy unit test coverage |
| Read-only reports/dashboards | Fewer tests; monitor in production |
| Internal admin tools | Lighter testing |

### Test strategy one-pager

- Test levels and ratios (pyramid).
- Tools (Vitest, RTL, Playwright, MSW, axe).
- Test data approach (factories, MSW).
- Environments (local, CI, staging).
- Flaky test policy.
- Coverage targets (70–80% lines/branches — diagnostic, not goal).
- Definition of done (testing).

### Definition of done (testing)

- [ ] Unit tests for new logic/hooks.
- [ ] Component tests for new components.
- [ ] Integration tests for new flows.
- [ ] Accessibility checks (axe).
- [ ] All tests pass in CI.
[CI] [No new flaky tests.]

---

## 21. Practical Examples

### 21.1 Component test (RTL + user-event)

```javascript
// components/TodoList.test.tsx
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import TodoList from './TodoList';

test('adds and deletes todo', async () => {
  const user = userEvent.setup();
  render(<TodoList />);
  
  await user.type(screen.getByLabelText(/todo/i), 'Buy milk');
  await user.click(screen.getByRole('button', { name: /add/i }));
  
  await waitFor(() => expect(screen.getByText('Buy milk')).toBeInTheDocument());
  
  await user.click(screen.getByRole('button', { name: /delete.*buy milk/i }));
  await waitFor(() => expect(screen.queryByText('Buy milk')).not.toBeInTheDocument());
});
```

### 21.2 Hook test

```javascript
// hooks/useForm.test.tsx
import { renderHook, act } from '@testing-library/react';
import { useForm } from './useForm';

test('handles change and reset', () => {
  const { result } = renderHook(() => useForm({ email: '' }));
  
  act(() => {
    result.current.handleChange({ target: { name: 'email', value: 'a@b.com' } });
  });
  
  expect(result.current.values.email).toBe('a@b.com');
  
  act(() => result.current.reset());
  expect(result.current.values.email).toBe('');
});
```

### 21.3 MSW test

```javascript
// src/mocks/handlers.js
import { http, HttpResponse } from 'msw';

export const handlers = [
  http.get('/api/user', () => HttpResponse.json({ id: 1, name: 'Alice' })),
];

// test
test('displays user name', async () => {
  render(<Profile />);
  await waitFor(() => expect(screen.getByText('Alice')).toBeInTheDocument());
});
```

### 21.4 axe accessibility test

```javascript
import { configure, toHaveNoViolations } from 'jest-axe';
import { render } from '@testing-library/react';

configure({});
expect.extend(toHaveNoViolations);

test('login form has no a11y violations', async () => {
  const { container } = render(<LoginForm />);
  const results = await axe(container);
  expect(results).toHaveNoViolations();
});
```

### 21.5 Playwright E2E test

```javascript
// tests/checkout.spec.ts
import { test, expect } from '@playwright/test';

test('checkout flow', async ({ page }) => {
  await page.goto('/');
  await page.click('text=Add to cart');
  await page.click('text=Checkout');
  await page.fill('input[name="email"]', 'test@example.com');
  await page.click('button:has-text("Place order")');
  await expect(page.locator('.confirmation')).toBeVisible();
});
```

---

## 22. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is frontend testing?**
**A:** Frontend testing verifies that client-side applications render correctly, respond to user input, handle data and errors, remain accessible, and perform acceptably.

---

**Q2. What is the frontend testing pyramid?**
**A:** A model suggesting most tests should be fast unit/component tests at the base, fewer integration tests in the middle, and the fewest slow end-to-end tests at the top.

---

**Q3. What is React Testing Library (RTL)?**
**A:** RTL is a library for testing React components as a user would — by querying the DOM and interacting with elements — without testing implementation details.

---

**Q4. What is the difference between `fireEvent` and `user-event`?**
**A:** `fireEvent` dispatches a single DOM event synchronously. `user-event` simulates realistic user interactions (typing moves focus, clicks blur, etc.) asynchronously.

---

**Q5. What is `getByRole`?**
**A:** `getByRole` queries elements by their ARIA role (e.g., `button`, `textbox`, `link`) and accessible name, reflecting how assistive technology and users find elements.

---

**Q6. What is `renderHook`?**
**A:** `renderHook` from `@testing-library/react` renders a custom hook in isolation so you can test its state and updaters without rendering a full component.

---

**Q7. What is `waitFor`?**
**A:** `waitFor` retries a callback until it succeeds or a timeout elapses, used for waiting on asynchronous updates (data fetching, animations).

---

**Q8. What is MSW?**
**A:** Mock Service Worker intercepts network requests at the service worker level, letting you mock REST/GraphQL APIs in tests and development without mocking `fetch` directly.

---

**Q9. What is a snapshot test?**
**A:** A snapshot test captures a serialized render output and compares it against a stored snapshot on future runs, detecting unintended UI changes.

---

**Q10. What is `jest-axe`?**
**A:** `jest-axe` integrates axe-core accessibility testing into Jest, asserting that rendered output has no accessibility violations.

---

**Q11. What is E2E testing?**
**A:** End-to-end testing runs in a real browser and verifies complete user flows across the application (e.g., login → checkout → confirmation).

---

**Q12. What is Playwright?**
**A:** Playwright is a modern E2E testing framework that automates Chromium, Firefox, and WebKit browsers with auto-waiting and rich debugging.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `getBy*` and `findBy*` queries?**
**A:** `getBy*` synchronously throws if no match is found. `findBy*` returns a promise and retries (with polling) until the element appears or a timeout elapses — used for async content.

---

**Q14. What is `screen` in RTL?**
**A:** `screen` is a utility for querying the rendered document without needing the `container` returned by `render`. It's preferred because it works regardless of how many components are rendered.

---

**Q15. What is `cleanup` in RTL?**
**A:** `cleanup` unmounts mounted components and removes event listeners after each test, preventing DOM leakage between tests. RTL calls it automatically in most test runners.

---

**Q16. What is `act`?**
**A:** `act` wraps state updates and ensures all associated updates (effects, re-renders) are processed before assertions, preventing "not wrapped in act" warnings.

---

**Q17. What is MSW's `resetHandlers`?**
**A:** `resetHandlers` restores the original request handlers between tests, preventing handlers added in one test from leaking into another.

---

**Q18. What is `server.listen()` / `server.close()` in MSW?**
**A:** `listen` starts the service worker that intercepts requests; `close` stops it. Typically called in `beforeAll` and `afterAll` of the test setup file.

---

**Q19. What is `vi.fn()` / `jest.fn()`?**
**A:** It creates a mock function that records calls, arguments, and return values, used for spying on callbacks and replacing modules.

---

**Q20. What is `vi.mock` / `jest.mock`?**
**A:** It replaces a module with a mock implementation, used to isolate the code under test from dependencies (API modules, timers, etc.).

---

**Q21. What is `useFakeTimers`?**
**A:** It replaces native timers (`setTimeout`, `setInterval`, `Date`) with mock versions, allowing tests to control time deterministically.

---

**Q22. What is `toBeInTheDocument`?**
**A:** A jest-dom matcher that asserts an element is present in the DOM (more semantic than `toBeTruthy()` on a query result).

---

**Q23. What is `toHaveNoViolations` (jest-axe)?**
**A:** A matcher that asserts the given DOM container has no accessibility violations according to axe-core rules.

---

**Q24. What is `userEvent.setup()`?**
**A:** It creates a user-event instance with configurable options (delay, advanceTimers), used to simulate realistic user interactions in tests.

---

**Q25. What is `data-testid` and when should you use it?**
**A:** `data-testid` is a custom attribute for querying elements. Use it only as a last resort when no semantic query (role, label, text) is possible.

---

**Q26. What is `fireEvent.change`?**
**A:** It dispatches a `change` event on an element, used to simulate user input changes (e.g., typing in an input, selecting a checkbox).

---

**Q27. What is `getByLabelText`?**
**A:** It queries form elements by their associated `<label>` text, reflecting how users and assistive technology identify inputs.

---

**Q28. What is `getByPlaceholderText`?**
**A:** It queries elements by their placeholder attribute, used as a fallback when no visible label exists (though labels are preferred).

---

**Q29. What is `toHaveFocus`?**
**A:** A jest-dom matcher that asserts an element currently has keyboard focus.

---

**Q30. What is `toBeDisabled`?**
**A:** A jest-dom matcher that asserts an interactive element is disabled (has `disabled` attribute or is inside a disabled fieldset).

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you test a component that uses `navigator.geolocation`?**
**A:** Mock `navigator.geolocation` with `vi.stubGlobal` or `vi.spyOn`, returning a mock position object, and test both success and error callbacks.

---

**Q32. How do you test `matchMedia` (responsive breakpoints)?**
**A:** Stub `window.matchMedia` to return `{ matches: true/false }` for the queried media, and toggle `matches` to test responsive behavior changes.

---

**Q33. How do you test localStorage behavior?**
**A:** Mock `localStorage` with `vi.spyOn(Storage.prototype, 'getItem')` or use a fake implementation, then assert items are set/removed correctly.

---

**Q34. How do you test WebSocket connections?**
**A:** Mock the `WebSocket` constructor with a class that emits `open`, `message`, and `close` events programmatically, or use a library like `jest-websocket-mock`.

---

**Q35. How do you test a component that uses `IntersectionObserver`?**
**A:** Mock `IntersectionObserver` with a jest.fn that immediately invokes the callback with a mock entry, or manually trigger the callback in tests.

---

**Q36. How do you test React Query hooks?**
**A:** Wrap the component in a `QueryClientProvider` with a fresh `QueryClient`, mock API calls with MSW, and use `waitFor` to assert loading/data/error states.

---

**Q37. How do you test a custom hook that uses `navigator.onLine`?**
**A:** Mock `navigator.onLine` and dispatch `online`/`offline` events on `window` to test reconnection/disconnection behavior.

---

**Q38. What is a test wrapper and why use it?**
**A:** A test wrapper is a component that provides context/providers (e.g., `QueryClientProvider`, `AuthProvider`) to all tests, avoiding repetition in every test file.

---

**Q39. How do you test error boundaries?**
**A:** Render a component that throws inside an error boundary, then assert the fallback UI renders and the error is logged/reported.

---

**Q40. How do you test portals (modals)?**
**A:** Render the component and query the portal content via `screen` queries (RTL searches the whole document, including portals). No special handling needed.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A test passes locally but fails in CI intermittently with "element not found". How do you investigate?**
**A:**
1. Reproduce locally by running the test in a loop (`vitest --retry` or a bash loop).
2. Check for async data not resolved — replace `getBy` with `findBy` or wrap in `waitFor`.
3. Check for MSW handler leaks between tests — ensure `server.resetHandlers()` runs in `afterEach`.
4. Check for shared state (localStorage) not cleaned between tests.
5. Check test order dependence — run tests in random order to detect.
6. Fix the root cause (deterministic waits, isolated state); if it can't be fixed quickly, quarantine it.

---

**Q42. A test asserts `screen.getByText('Submit')` but fails because there are two buttons with that text. How do you fix it?**
**A:**
1. Use a more specific query: `getByRole('button', { name: /submit/i, exact: false })` won't help if both match.
2. Add accessible names or `aria-label` to distinguish buttons.
3. Scope the query within a container: `within(getByTestId('form')).getByRole('button', { name: /submit/i })`.
4. Add `data-testid` as a last resort if semantic distinctions are impossible.
5. Update the test and confirm the accessibility of the distinction.

---

**Q43. Your E2E test for checkout is flaky — sometimes the "Place order" button isn't clickable yet. How do you fix it?**
**A:**
1. Use Playwright's auto-waiting: `await page.click('button:has-text("Place order")')` waits for the element to be actionable.
2. Wait for the network to be idle or for a specific API response: `await page.waitForResponse('/api/checkout')`.
3. Wait for the button to be visible and enabled: `await page.locator('button:has-text("Place order")').waitFor({ state: 'visible' })`.
4. Avoid arbitrary `page.waitForTimeout(5000)` — it's slow and still flaky.
5. Ensure the test navigates to a stable state before clicking (e.g., cart page fully loaded).

---

**Q44. A snapshot test fails after a legitimate design change. How do you handle it?**
**A:**
1. Review the diff to confirm the change is intentional and correct.
2. Update the snapshot intentionally (`vitest -u` or `jest -u`).
3. Commit the updated snapshot with the design change.
4. Add a comment or test name documenting what changed, if the change is subtle.
5. Review snapshots in PRs like code — don't blindly update.

---

**Q45. Your test suite takes 20 minutes and PRs are waiting. How do you speed it up?**
**A:**
1. Profile the suite — find the slowest test files (Vitest `--reporter=verbose` or timing output).
2. Parallelize test execution across CI containers/jobs.
3. Split unit/component tests (run on every push) from E2E (run on merge or nightly).
4. Mock slow external services with MSW instead of hitting real APIs.
5. Target < 10 minutes for PR-blocking tests; defer slower suites to nightly.
6. Use `vitest`'s built-in parallelism or Jest's `--maxWorkers`.

---

## 23. Glossary

| Term | Meaning |
|------|---------|
| **Frontend testing** | Testing client-side applications (DOM, interactions, network, accessibility, performance) |
| **Testing pyramid** | Distribution: many unit/component, fewer integration, fewest E2E |
| **RTL** | React Testing Library — test components via DOM queries and user interactions |
| **user-event** | Library simulating realistic user interactions (typing, clicking, tabbing) |
| **MSW** | Mock Service Worker — intercepts network requests to mock APIs |
| **Snapshot test** | Captures and compares serialized render output |
| **jest-axe** | Accessibility testing via axe-core in Jest |
| **renderHook** | Tests custom hooks in isolation |
| **E2E** | End-to-end test in a real browser |
| **Playwright** | Modern E2E testing framework (Chromium, Firefox, WebKit) |
| **Cypress** | Popular E2E testing framework |
| **Flaky test** | Test that passes/fails intermittently without code changes |
| **waitFor** | Retries until condition met or timeout — for async content |
| **fireEvent** | Dispatches a single DOM event synchronously |
| **axe-core** | Automated accessibility testing engine |
| **Coverage** | % of code executed by tests |
| **CI/CD** | Continuous integration/continuous deployment |

---

## 24. Further Reading

- *Testing JavaScript Applications* — Lucas da Costa
- [React Testing Library Documentation](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Library — Queries](https://testing-library.com/docs/queries/about/)
- [Mock Service Worker (MSW)](https://mswjs.io/)
- [Playwright Documentation](https://playwright.dev/)
- [Cypress Documentation](https://docs.cypress.io/)
- [axe-core — Accessibility Testing](https://github.com/dequelabs/axe-core)
- [Vitest Documentation](https://vitest.dev/)
- [jest-dom matchers](https://github.com/testing-library/jest-dom)
- [Kent C. Dodds — "Common Testing Mistakes"](https://kentcdodds.com/blog/common-testing-mistakes)

---

### ✅ Summary

> **Frontend testing** relies on the testing pyramid: many fast unit and component tests, fewer integration tests, and a small set of E2E tests for critical flows. Test behavior through DOM queries (`getByRole`, `getByLabelText`) rather than implementation details. Use `user-event` for realistic interactions, MSW for API mocking, and `waitFor`/`findBy` for async content. Test accessibility with jest-axe, run E2E in real browsers (Playwright/Cypress), and keep suites fast and flake-free. Integrate testing into CI, treat coverage as a diagnostic not a target, and quarantine flaky tests rather than ignoring them.

*End of document.*
