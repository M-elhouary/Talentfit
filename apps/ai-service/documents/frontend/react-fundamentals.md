---
title: React Fundamentals
topic: react-fundamentals
role: frontend
license_note: Original engineering handbook material.
---

# React Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on React for frontend engineers. It covers React's mental model, components, JSX, props, state, events, hooks (useState, useEffect, useRef, useMemo, useCallback, useContext, custom hooks), forms, side effects, performance optimization (memo, lazy, Suspense), error boundaries, portals, context, testing patterns, and common anti-patterns. It assumes familiarity with JavaScript fundamentals and the DOM but goes deep enough to be useful for building production-quality React applications. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to React](#1-introduction-to-react)
2. [The React Mental Model](#2-the-react-mental-model)
3. [JSX](#3-jsx)
4. [Components and Props](#4-components-and-props)
5. [State and useState](#5-state-and-usestate)
6. [Events and Event Handling](#6-events-and-event-handling)
7. [Lists and Keys](#7-lists-and-keys)
8. [Conditional Rendering](#8-conditional-rendering)
9. [Forms](#9-forms)
10. [Side Effects and useEffect](#10-side-effects-and-useeffect)
11. [Rules of Hooks](#11-rules-of-hooks)
12. [Other Built-in Hooks](#12-other-built-in-hooks)
13. [Custom Hooks](#13-custom-hooks)
14. [Context API](#14-context-api)
15. [Performance Optimization](#15-performance-optimization)
16. [Error Boundaries](#16-error-boundaries)
17. [Portals and Refs](#17-portals-and-refs)
18. [Routing and Data Fetching](#18-routing-and-data-fetching)
19. [Testing React Components](#19-testing-react-components)
20. [Common Anti-Patterns](#20-common-anti-patterns)
21. [Practical Examples](#21-practical-examples)
22. [Questions & Answers](#22-questions--answers)
23. [Glossary](#23-glossary)
24. [Further Reading](#24-further-reading)

---

## 1. Introduction to React

**React** is a JavaScript library for building user interfaces, maintained by Meta and a large community. React lets you describe UIs as a function of state: given the same state, you get the same UI.

### Core ideas

| Idea | Description |
|------|-------------|
| **Declarative** | Describe what the UI should look like for a given state; React updates the DOM |
| **Component-based** | UIs are composed of isolated, reusable components |
| **Learn once, write anywhere** | React renders to DOM (web), native (React Native), and more |
| **Unidirectional data flow** | Data flows down via props; changes flow up via callbacks |

### How React works

```
State change ───► Re-render component ───► New virtual DOM
                                                    │
                                                    ▼
                                              Diff against previous
                                                    │
                                                    ▼
                                              Update real DOM (minimal)
```

React uses a **virtual DOM** — a lightweight JavaScript representation of the real DOM. When state changes, React re-renders components, diffs the new virtual DOM against the previous one, and applies only the necessary changes to the real DOM (reconciliation).

---

## 2. The React Mental Model

### UI = f(state)

The most important mental model in React: the UI is a pure function of state.

```
function App() {
  const [count, setCount] = useState(0);
  return <button onClick={() => setCount(count + 1)}>{count}</button>;
}
```

Whenever `count` changes, React re-renders `App`, producing a new UI. You don't manually manipulate DOM elements (e.g., `document.getElementById(...)`).

### Rules of thinking in React

1. **Break UI into components** — each with a single responsibility.
2. **Identify state** — the minimal changing data.
3. **Identify where state lives** — the lowest common ancestor of components that need it (lift state up).
4. **Data flows down** — props from parent to child.
5. **Events flow up** — callbacks from child to parent.

---

## 3. JSX

**JSX** (JavaScript XML) is a syntax extension that lets you write HTML-like markup in JavaScript. It compiles to `React.createElement` calls.

### JSX basics

```javascript
const element = <h1 className="title">Hello, {name}</h1>;
```

Compiles to:

```javascript
const element = React.createElement('h1', { className: 'title' }, 'Hello, ' + name);
```

### JSX rules

| Rule | Example |
|------|---------|
| Return single root element | `<><>...</></>` (fragment) or one wrapper |
| `className` not `class` | `<div className="card">` |
| `htmlFor` not `for` | `<label htmlFor="email">` |
| Close all tags | `<br />`, `<input />` |
| JavaScript in `{}` | `<h1>{user.name}</h1>` |
| No `if`/`for` directly | Use ternary, `&&`, `.map()` |

### Fragments

```javascript
// Avoids unnecessary wrapper divs
<>
  <h1>Title</h1>
  <p>Content</p>
</>

// With key (rarely needed)
<React.Fragment key={id}>...</React.Fragment>
```

### JSX and security

React escapes values embedded in `{}`, preventing XSS:

```javascript
const name = '<script>alert("xss")</script>';
<h1>{name}</h1> // rendered as text, not executed
```

> **Caveat:** `dangerouslySetInnerHTML={{ __html: html }}` bypasses escaping — only use with trusted, sanitized content.

---

## 4. Components and Props

### Components

A React component is a JavaScript function that returns JSX. Component names must start with a capital letter.

```javascript
function Welcome({ name }) {
  return <h1>Hello, {name}</h1>;
}

// Usage
<Welcome name="Alice" />
```

### Props

Props (properties) are inputs passed from parent to child. They are read-only.

```javascript
function Card({ title, children, onClick }) {
  return (
    <div className="card" onClick={onClick}>
      <h2>{title}</h2>
      {children}
    </div>
  );
}

// Usage
<Card title="Profile" onClick={handleClick}>
  <p>Content goes here</p>
</Card>
```

### Props are read-only

```javascript
// WRONG: mutating props
function Bad({ user }) {
  user.name = 'Changed'; // don't do this
  return <div>{user.name}</div>;
}
```

> **Rule:** Props are immutable. If a child needs to change data, it calls a callback passed as a prop (lifting state up).

### Default props

```javascript
function Greeting({ name = 'Guest' }) {
  return <h1>Hello, {name}</h1>;
}
```

### PropTypes (runtime type checking)

```javascript
import PropTypes from 'prop-types';

function Card({ title, onClick }) { ... }

Card.propTypes = {
  title: PropTypes.string.isRequired,
  onClick: PropTypes.func,
};

Card.defaultProps = {
  onClick: () => {},
};
```

> **Note:** TypeScript is the modern alternative to PropTypes for static type checking.

---

## 5. State and useState

**State** is data that changes over time and triggers re-renders. `useState` is the hook for local component state.

### Basic usage

```javascript
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => setCount(count + 1)}>Increment</button>
      <button onClick={() => setCount(0)}>Reset</button>
    </div>
  );
}
```

### State updates are asynchronous and batched

```javascript
function handleClick() {
  setCount(count + 1);
  setCount(count + 1); // count only increases by 1 in React 18+ automatic batching
}

// Use functional update for correctness
setCount(prevCount => prevCount + 1);
setCount(prevCount => prevCount + 1); // correctly increases by 2
```

### Initial state

```javascript
// Simple value
const [name, setName] = useState('Alice');

// Lazy initialization (expensive computation runs once)
const [data, setData] = useState(() => {
  const initial = computeExpensiveInitialValue();
  return initial;
});
```

### State in objects/arrays

Always create new copies — never mutate state directly.

```javascript
// WRONG: mutation
const [user, setUser] = useState({ name: 'Alice', age: 30 });
user.name = 'Bob';
setUser(user); // React may not detect change

// CORRECT: new object
setUser({ ...user, name: 'Bob' });

// Array
setItems([...items, newItem]);        // add
setItems(items.filter(i => i.id !== id)); // remove
setItems(items.map(i => i.id === id ? { ...i, done: true } : i)); // update
```

---

## 6. Events and Event Handling

React events use camelCase and are passed functions (not strings).

```javascript
function Button({ onClick }) {
  return <button onClick={onClick}>Click me</button>;
}

// Inline handler
<button onClick={() => setIsOpen(true)}>Open</button>

// Prevent default
<form onSubmit={(e) => {
  e.preventDefault();
  // handle submit
}}>
```

### Synthetic events

React wraps native events in a synthetic event system for cross-browser consistency and performance (event pooling). The synthetic event behaves like a native event.

```javascript
<button onClick={(e) => {
  e.preventDefault();
  e.stopPropagation();
  console.log(e.target);
}} />
```

> **Note:** In React 17+, event delegation is at the root container; in React 18+, event pooling was removed.

---

## 7. Lists and Keys

Render lists with `.map()`. Each item needs a `key` prop for React to track identity across re-renders.

```javascript
function TodoList({ todos }) {
  return (
    <ul>
      {todos.map(todo => (
        <li key={todo.id}>
          {todo.text}
        </li>
      ))}
    </ul>
  );
}
```

### Key rules

| Rule | Reason |
|------|--------|
| Keys must be unique among siblings | React uses keys to match elements across re-renders |
| Keys should be stable (IDs, not indices) | Index keys break when items are inserted/deleted |
| Keys only needed for direct children in `.map()` | Not needed for every nested element |

```javascript
// BAD: index as key (problematic with reordering)
{todos.map((todo, index) => <li key={index}>{todo.text}</li>)}

// GOOD: stable ID
{todos.map(todo => <li key={todo.id}>{todo.text}</li>)}
```

---

## 8. Conditional Rendering

React doesn't have special template syntax — use JavaScript.

### Ternary

```javascript
{isLoggedIn ? <Dashboard /> : <Login />}
```

### Logical AND

```javascript
{unreadCount > 0 && <Badge count={unreadCount} />}
```

### Early return

```javascript
function Profile({ user }) {
  if (!user) return null;
  return <div>{user.name}</div>;
}
```

### Switch / helper

```javascript
function Status({ state }) {
  switch (state) {
    case 'loading': return <Spinner />;
    case 'error': return <ErrorMessage />;
    default: return <Content />;
  }
}
```

---

## 9. Forms

### Controlled components

The React state is the "single source of truth" for form inputs.

```javascript
function SignupForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log({ email, password });
  };

  return (
    <form onSubmit={handleSubmit}>
      <label>
        Email:
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
      </label>
      <label>
        Password:
        <input
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </label>
      <button type="submit">Sign up</button>
    </form>
  );
}
```

### Uncontrolled components

The DOM holds the state; React reads it via `ref` when needed.

```javascript
function UncontrolledForm() {
  const inputRef = useRef(null);

  const handleSubmit = (e) => {
    e.preventDefault();
    console.log(inputRef.current.value);
  };

  return (
    <form onSubmit={handleSubmit}>
      <input type="text" ref={inputRef} defaultValue="initial" />
      <button type="submit">Submit</button>
    </form>
  );
}
```

| Controlled | Uncontrolled |
|------------|--------------|
| React state is source of truth | DOM is source of truth |
| Every `onChange` updates state | Read via `ref` on submit |
| Easier to validate and sync | Less code, better for simple forms |
| More re-renders | Fewer re-renders |

> **Recommendation:** Use controlled components for most forms. Use uncontrolled for file inputs, very simple forms, or integrating with non-React libraries.

### File inputs (always uncontrolled)

```javascript
function FileUpload() {
  const handleSubmit = (e) => {
    e.preventDefault();
    const file = fileInput.current.files[0];
    upload(file);
  };

  const fileInput = useRef(null);

  return (
    <form onSubmit={handleSubmit}>
      <input type="file" ref={fileInput} />
      <button type="submit">Upload</button>
    </form>
  );
}
```

---

## 10. Side Effects and useEffect

**Side effects** are operations that interact with the outside world: data fetching, subscriptions, timers, manual DOM manipulation, logging. `useEffect` handles them.

### Basic usage

```javascript
import { useState, useEffect } from 'react';

function Timer() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setCount(c => c + 1), 1000);
    return () => clearInterval(id); // cleanup
  }, []); // empty deps = run once on mount

  return <h1>{count}</h1>;
}
```

### Dependency array

| Array | When effect runs |
|-------|-----------------|
| `[]` | Once after mount |
| `[prop, state]` | On mount + when any dep changes |
| omitted | After every render |

### Common effect patterns

**Data fetch:**

```javascript
useEffect(() => {
  let cancelled = false;
  async function fetchData() {
    const data = await fetchUser(userId);
    if (!cancelled) setUser(data);
  }
  fetchData();
  return () => { cancelled = true; };
}, [userId]);
```

**Subscription:**

```javascript
useEffect(() => {
  const subscription = chatAPI.subscribe(roomId, handleMessage);
  return () => subscription.unsubscribe();
}, [roomId]);
```

### Common mistakes

| Mistake | Problem | Fix |
|---------|---------|-----|
| Missing dependency | Effect uses stale values | Add all referenced values to deps |
| Empty deps with changing values | Effect never re-runs | Add values to deps |
| No cleanup | Subscriptions/timers leak | Return cleanup function |
| Object in deps | New object identity every render = infinite loop | Memoize or use primitives |

> **Rule:** Every value referenced inside `useEffect` must be in the dependency array (or the effect will use stale values / miss re-runs).

---

## 11. Rules of Hooks

Hooks are JavaScript functions but follow two rules:

1. **Only call hooks at the top level** — not inside loops, conditions, or nested functions.
2. **Only call hooks from React functions** — not regular JavaScript functions (except custom hooks).

```javascript
// BAD: hook inside condition
if (condition) {
  const [state, setState] = useState(0); // breaks rules
}

// GOOD
const [state, setState] = useState(0);
if (condition) { ... }
```

### Why these rules?

React relies on the **order** of hook calls to associate state with the correct component. Breaking the rules breaks this association and causes bugs.

The ESLint plugin `eslint-plugin-react-hooks` enforces these rules automatically.

---

## 12. Other Built-in Hooks

### useRef

Returns a mutable ref object whose `.current` property persists across renders without triggering re-renders.

```javascript
const inputRef = useRef(null);
const timerRef = useRef(null);

// Access DOM element
<input ref={inputRef} />
// Store mutable value
timerRef.current = setInterval(...);
```

### useMemo

Memoizes an expensive computation based on dependencies.

```javascript
const sortedList = useMemo(() => {
  return list.sort((a, b) => a.localeCompare(b));
}, [list]);
```

### useCallback

Memoizes a callback function so its identity is stable across renders (useful for props to memoized children).

```javascript
const handleClick = useCallback((id) => {
  onDelete(id);
}, [onDelete]);
```

### useContext

Consumes context without prop drilling.

```javascript
const theme = useContext(ThemeContext);
```

### useReducer

State management for complex state logic (alternative to `useState`).

```javascript
const [state, dispatch] = useReducer(reducer, initialState);
dispatch({ type: 'increment' });
```

---

## 13. Custom Hooks

Custom hooks extract component logic into reusable functions. They must start with `use`.

```javascript
function useForm(initialValues) {
  const [values, setValues] = useState(initialValues);

  const handleChange = (e) => {
    setValues({ ...values, [e.target.name]: e.target.value });
  };

  const reset = () => setValues(initialValues);

  return { values, handleChange, reset };
}

// Usage
function Signup() {
  const { values, handleChange, reset } = useForm({ email: '', password: '' });
  return (
    <form onSubmit={(e) => { e.preventDefault(); console.log(values); }}>
      <input name="email" value={values.email} onChange={handleChange} />
      <input name="password" value={values.password} onChange={handleChange} />
      <button type="reset" onClick={reset}>Reset</button>
    </form>
  );
}
```

### Custom hook rules

- Name starts with `use`.
- Can call other hooks.
- Each call gets isolated state (like calling `useState` multiple times).
- Not a component — doesn't return JSX directly (returns values/objects).

---

## 14. Context API

**Context** passes data through the component tree without manual prop drilling.

### Creating and using context

```javascript
// ThemeContext.js
import { createContext, useContext, useState } from 'react';

const ThemeContext = createContext('light');

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState('light');
  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}

// Component
function Button() {
  const { theme, setTheme } = useTheme();
  return (
    <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
      Theme is {theme}
    </button>
  );
}
```

### Context best practices

- Split context into multiple contexts by concern (e.g., `AuthContext`, `ThemeContext`) so components don't re-render for unrelated changes.
- Memoize the `value` object to avoid consumer re-renders when the provider re-renders for unrelated reasons.
- Avoid putting everything in one global context.

```javascript
// Memoized value
const value = useMemo(() => ({ theme, setTheme }), [theme, setTheme]);
<ThemeContext.Provider value={value}>
```

---

## 15. Performance Optimization

### React.memo

Wraps a component to skip re-render when props are unchanged (shallow comparison).

```javascript
const ExpensiveList = React.memo(function ExpensiveList({ items }) {
  return <ul>{items.map(i => <li key={i.id}>{i.text}</li>)}</ul>;
});

// Custom comparison
const ExpensiveList = React.memo(Component, (prevProps, nextProps) => {
  return prevProps.items === nextProps.items;
});
```

### useMemo / useCallback

Prevents expensive recalculations and stable function identities (see Section 12).

### React.lazy + Suspense

Code-split components at route boundaries.

```javascript
const Dashboard = lazy(() => import('./pages/Dashboard'));

<Suspense fallback={<Loading />}>
  <Dashboard />
</Suspense>
```

### Batching

React 18+ automatically batches state updates (even outside React event handlers, e.g., `setTimeout`, promises).

### Performance checklist

- [ ] Profile with React DevTools Profiler.
- [ ] Memoize expensive calculations (`useMemo`).
- [ ] Memoize callbacks passed to memoized children (`useCallback`).
- [ ] `React.memo` for components receiving large/unchanging props.
- [ ] Lazy-load routes and heavy components.
- [ ] Virtualize long lists (react-window, react-virtualized).
- [ ] Avoid inline objects/functions in JSX passed as props (causes child re-renders).

---

## 16. Error Boundaries

**Error boundaries** are React components that catch JavaScript errors anywhere in their child component tree, log errors, and display a fallback UI.

```javascript
class ErrorBoundary extends React.Component {
  state = { hasError: false };

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    console.error('Error boundary caught:', error, errorInfo);
    // log to error reporting service
  }

  render() {
    if (this.state.hasError) {
      return <h1>Something went wrong.</h1>;
    }
    return this.props.children;
  }
}

// Usage
<ErrorBoundary>
  <MyComponent />
</ErrorBoundary>
```

### Error boundary rules

- Catches errors in rendering, lifecycle methods, and constructors of children.
- Does NOT catch errors in event handlers, async code, or the boundary itself.
- Must be a class component (no functional equivalent yet).
- Place boundaries strategically (around routes, widgets) — not around every component.

---

## 17. Portals and Refs

### Portals

Render children into a different part of the DOM tree (e.g., modals, tooltips, notifications).

```javascript
import { createPortal } from 'react-dom';

function Modal({ children, onClose }) {
  return createPortal(
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {children}
      </div>
    </div>,
    document.getElementById('modal-root')
  );
}
```

### Refs

Access DOM elements or mutable values directly.

```javascript
const inputRef = useRef(null);

useEffect(() => {
  inputRef.current.focus();
}, []);

<input ref={inputRef} />
```

### Forwarding refs

Pass a ref from parent to a child component.

```javascript
const FancyInput = React.forwardRef((props, ref) => (
  <input ref={ref} {...props} />
));

// Parent
const ref = useRef(null);
<FancyInput ref={ref} />
```

---

## 18. Routing and Data Fetching

### React Router (conceptual)

```javascript
import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';

function App() {
  return (
    <BrowserRouter>
      <nav>
        <Link to="/">Home</Link>
        <Link to="/about">About</Link>
      </nav>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/about" element={<About />} />
        <Route path="/users/:id" element={<UserProfile />} />
      </Routes>
    </BrowserRouter>
  );
}
```

### Data fetching in React

```javascript
function UserProfile({ userId }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        setLoading(true);
        const data = await fetch(`/api/users/${userId}`).then(r => r.json());
        if (!cancelled) setUser(data);
      } catch (err) {
        if (!cancelled) setError(err.message);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => { cancelled = true; };
  }, [userId]);

  if (loading) return <div>Loading...</div>;
  if (error) return <div>Error: {error}</div>;
  return <div>{user.name}</div>;
}
```

### Data fetching libraries

| Library | Best for |
|---------|----------|
| **React Query (TanStack Query)** | Server state, caching, background updates |
| **SWR** | Lightweight, stale-while-revalidate |
| **Relay / Apollo** | GraphQL |
| **RTK Query** | Redux Toolkit projects |

> **Best practice:** Use a data-fetching library (React Query/SWR) for server state — they handle caching, retries, dedup, and background refetching out of the box. Reserve local state (`useState`) for UI state only.

---

## 19. Testing React Components

### Testing levels

| Level | Tool | Purpose |
|-------|------|---------|
| Unit | Vitest, Jest | Test hooks, utilities, pure functions |
| Component | React Testing Library (RTL) | Test rendered output and user interactions |
| E2E | Playwright, Cypress | Test full user flows |

### React Testing Library example

```javascript
import { render, screen, fireEvent } from '@testing-library/react';
import Counter from './Counter';

test('increments counter on click', () => {
  render(<Counter />);
  const button = screen.getByRole('button', { name: /increment/i });
  fireEvent.click(button);
  expect(screen.getByText('Count: 1')).toBeInTheDocument();
});

test('shows loading state while fetching', () => {
  render(<UserProfile userId={1} />);
  expect(screen.getByText(/loading/i)).toBeInTheDocument();
});
```

### Testing best practices

- Test behavior, not implementation (don't test internal state directly).
- Query by accessible roles/text (`getByRole`, `getByText`) rather than class names.
- Mock API calls (MSW, jest.mock).
- Test error and loading states.
- Use `user-event` for realistic interactions.

---

## 20. Common Anti-Patterns

| Anti-pattern | Problem | Fix |
|--------------|---------|-----|
| State as props duplication | `const [name, setName] = useState(props.name)` gets stale | Use `props.name` directly or `useEffect` to sync |
| Inline objects/functions as props | Child re-renders every time (new identity) | `useMemo`/`useCallback` |
| State not lifted | Sibling components can't share state | Move state to closest common ancestor |
| Mutating state directly | React doesn't detect change | Always create new objects/arrays |
| `useEffect` for data transformation | Runs after render, causes extra render | Compute during render with `useMemo` or directly |
| Keys as array indices | Breaks on insert/delete/reorder | Use stable IDs |
| Large component doing everything | Hard to test and maintain | Split into smaller components |
| Context for everything | Unnecessary re-renders | Use context sparingly, split by concern |

---

## 21. Practical Examples

### 21.1 Todo app (controlled form, state, list, keys)

```javascript
import { useState } from 'react';

export function TodoApp() {
  const [todos, setTodos] = useState([]);
  const [input, setInput] = useState('');

  const addTodo = (e) => {
    e.preventDefault();
    if (!input.trim()) return;
    const newTodo = { id: Date.now(), text: input, done: false };
    setTodos([...todos, newTodo]);
    setInput('');
  };

  const toggleTodo = (id) => {
    setTodos(todos.map(t => t.id === id ? { ...t, done: !t.done } : t));
  };

  const deleteTodo = (id) => {
    setTodos(todos.filter(t => t.id !== id));
  };

  return (
    <div>
      <form onSubmit={addTodo}>
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="What needs to be done?"
        />
        <button type="submit">Add</button>
      </form>
      <ul>
        {todos.map(todo => (
          <li key={todo.id} style={{ textDecoration: todo.done ? 'line-through' : 'none' }}>
            <input
              type="checkbox"
              checked={todo.done}
              onChange={() => toggleTodo(todo.id)}
            />
            {todo.text}
            <button onClick={() => deleteTodo(todo.id)}>Delete</button>
          </li>
        ))}
      </ul>
    </div>
  );
}
```

### 21.2 Custom hook: useLocalStorage

```javascript
import { useState, useEffect } from 'react';

function useLocalStorage(key, initialValue) {
  const [storedValue, setStoredValue] = useState(() => {
    try {
      const item = window.localStorage.getItem(key);
      return item ? JSON.parse(item) : initialValue;
    } catch (error) {
      console.error(error);
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      window.localStorage.setItem(key, JSON.stringify(storedValue));
    } catch (error) {
      console.error(error);
    }
  }, [key, storedValue]);

  return [storedValue, setStoredValue];
}

// Usage
function Settings() {
  const [theme, setTheme] = useLocalStorage('theme', 'light');
  return (
    <button onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')}>
      Theme: {theme}
    </button>
  );
}
```

### 21.3 Error boundary + lazy route

```javascript
import { lazy, Suspense } from 'react';

const About = lazy(() => import('./pages/About'));

class ErrorBoundary extends React.Component {
  state = { hasError: false };
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    return this.state.hasError ? <h1>Something went wrong.</h1> : this.props.children;
  }
}

export function App() {
  return (
    <ErrorBoundary>
      <Suspense fallback={<div>Loading...</div>}>
        <About />
      </Suspense>
    </ErrorBoundary>
  );
}
```

---

## 22. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is React?**
**A:** React is a JavaScript library for building user interfaces. It lets you describe UIs as a function of state and updates the DOM efficiently via a virtual DOM and reconciliation.

---

**Q2. What is JSX?**
**A:** JSX is a syntax extension that lets you write HTML-like markup in JavaScript. It compiles to `React.createElement` calls and is the standard way to write React component output.

---

**Q3. What is a component in React?**
**A:** A component is a JavaScript function (or class) that returns JSX. Components are reusable, isolated pieces of UI that accept props as inputs.

---

**Q4. What are props?**
**A:** Props are inputs passed from a parent component to a child. They are read-only and configure how a child renders or behaves.

---

**Q5. What is state?**
**A:** State is data that changes over time and triggers re-renders. It is managed within a component via hooks like `useState`.

---

**Q6. What does `useState` do?**
**A:** `useState` declares state in a function component. It returns the current state value and a setter function; calling the setter triggers a re-render.

---

**Q7. Why are state updates asynchronous?**
**A:** React batches state updates for performance. Multiple `setState` calls in the same event handler are processed together, so you should use functional updates (`setCount(c => c + 1)`) when the new state depends on the previous.

---

**Q8. What is the virtual DOM?**
**A:** The virtual DOM is a lightweight JavaScript representation of the real DOM. React re-renders components into the virtual DOM, diffs it against the previous version, and applies only the changed parts to the real DOM.

---

**Q9. What is a key in React lists?**
**A:** A key is a special prop that helps React identify which items changed, were added, or were removed in a list. Keys should be stable and unique among siblings (preferably IDs, not array indices).

---

**Q10. What is `useEffect`?**
**A:** `useEffect` handles side effects in function components (data fetching, subscriptions, timers). It runs after render and can return a cleanup function.

---

**Q11. What is prop drilling?**
**A:** Prop drilling is passing data through many layers of components via props, even when intermediate components don't use it. Context or composition can avoid it.

---

**Q12. What is React.memo?**
**A:** `React.memo` wraps a component to skip re-rendering when its props haven't changed (shallow comparison), improving performance for components receiving stable props.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between controlled and uncontrolled components?**
**A:** Controlled components keep form data in React state (`value` + `onChange`). Uncontrolled components let the DOM hold the data and read it via `ref`. Controlled is preferred for most forms.

---

**Q14. What are the Rules of Hooks?**
**A:** (1) Only call hooks at the top level of a component or custom hook (not inside loops/conditions). (2) Only call hooks from React function components or custom hooks.

---

**Q15. What is `useRef`?**
**A:** `useRef` returns a mutable object with a `.current` property that persists across renders without triggering re-renders. It's used for DOM references and mutable values.

---

**Q16. What is `useMemo`?**
**A:** `useMemo` memoizes the result of an expensive calculation based on dependencies, recomputing only when dependencies change.

---

**Q17. What is `useCallback`?**
**A:** `useCallback` memoizes a callback function so its identity remains stable across renders, preventing unnecessary re-renders of memoized child components that receive it as a prop.

---

**Q18. What is Context API?**
**A:** Context lets you pass data through the component tree without manually passing props at every level. It consists of `createContext`, `Provider`, and `useContext`.

---

**Q19. What is `useReducer`?**
**A:** `useReducer` is an alternative to `useState` for complex state logic. It takes a reducer function and initial state, and returns the current state and a `dispatch` function.

---

**Q20. What is an error boundary?**
**A:** An error boundary is a class component that catches JavaScript errors in its child tree, logs them, and displays a fallback UI instead of crashing the whole app.

---

**Q21. What is `React.lazy`?**
**A:** `React.lazy` lets you render a dynamic import as a component, enabling code splitting. It must be wrapped in `<Suspense>` with a fallback UI while loading.

---

**Q22. What is prop drilling vs. Context?**
**A:** Prop drilling passes data through intermediate components via props. Context provides data to deeply nested components directly without intermediate components knowing about it.

---

**Q23. What is a custom hook?**
**A:** A custom hook is a JavaScript function whose name starts with `use` and can call other hooks. It extracts and reuses stateful logic across components.

---

**Q24. What is `createPortal`?**
**A:** `createPortal` renders children into a different DOM node outside the parent component's DOM hierarchy, useful for modals, tooltips, and notifications.

---

**Q25. What is `forwardRef`?**
**A:** `forwardRef` lets a parent pass a ref through to a child component, enabling the parent to directly access a child's DOM element or imperative methods.

---

**Q26. What is `useContext`?**
**A:** `useContext` subscribes to a React Context and returns the current context value, re-rendering when the context value changes.

---

**Q27. What is `React.Fragment`?**
**A:** A Fragment lets you group multiple elements without adding an extra DOM node, written as `<>...</>` or `<React.Fragment>...</React.Fragment>`.

---

**Q28. What is `children` prop?**
**A:** `children` is a special prop that contains the content passed between a component's opening and closing tags (`<Card>content</Card>`).

---

**Q29. What is `defaultProps`?**
**A:** `defaultProps` sets default values for props when they are not provided (function components can also use default parameter values).

---

**Q30. What is `PropTypes`?**
**A:** `PropTypes` is a runtime type-checking utility for props. TypeScript is the modern static alternative.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does React reconciliation work?**
**A:** React creates a new virtual DOM tree on state change, diffs it against the previous tree using a heuristic O(n) algorithm, and applies a minimal set of mutations to the real DOM. Keys help identify moved/inserted/deleted elements.

---

**Q32. What is automatic batching in React 18?**
**A:** React 18 automatically batches state updates across all contexts (event handlers, `setTimeout`, promises, native event handlers), reducing re-renders compared to React 17 where only React event handlers were batched.

---

**Q33. What is concurrent rendering?**
**A:** Concurrent rendering (React 18) allows React to prepare multiple versions of the UI at the same time, interrupting and resuming work. Features like `useTransition`, `useDeferredValue`, and `<Suspense>` rely on it.

---

**Q34. What is `useTransition`?**
**A:** `useTransition` marks a state update as non-urgent, allowing the UI to remain responsive while the transition is in progress (e.g., filtering a large list without blocking typing).

---

**Q35. What is `useDeferredValue`?**
**A:** `useDeferredValue` defers re-rendering a part of the UI until after more urgent updates, useful for debouncing search input results.

---

**Q36. What is the difference between `useState` and `useReducer`?**
**A:** `useState` is for simple, independent state. `useReducer` is for complex state with multiple sub-values or complex transitions, and makes state updates more explicit and testable.

---

**Q37. What is lifting state up?**
**A:** Lifting state up means moving shared state to the closest common ancestor of components that need it, and passing it down via props with callbacks for updates.

---

**Q38. What is composition vs. inheritance in React?**
**A:** React favors composition (passing `children`, wrapping components) over inheritance. Components are combined rather than extended, making code more flexible and easier to reason about.

---

**Q39. What are refs used for?**
**A:** Refs provide direct access to DOM elements or mutable values without triggering re-renders. Use cases: focusing inputs, integrating with DOM libraries, storing previous values.

---

**Q40. How do you optimize a list of 10,000 rows?**
**A:** Use windowing/virtualization (e.g., `react-window` or `react-virtualized`) so only visible rows are rendered. Combine with `React.memo` and stable keys.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A child component re-renders every time the parent re-renders, even when props haven't changed. How do you fix it?**
**A:**
1. Wrap the child in `React.memo` so it skips re-render when props are shallowly equal.
2. Ensure the parent isn't passing new object/function identities on every render — wrap them in `useMemo`/`useCallback`.
3. If passing an object as a prop, memoize it with `useMemo` or split into primitive props.
4. Profile with React DevTools Profiler to confirm the fix.

---

**Q42. A form with 20 inputs is slow — every keystroke re-renders the whole form. What do you do?**
**A:**
1. Split the form into smaller field components, each with its own local state (`useState`), lifting only the final values on submit.
2. Or use a form library (React Hook Form, Formik) that minimizes re-renders via uncontrolled inputs and refs.
3. Avoid putting the entire form value in a single `useState` object updated on every keystroke.

---

**Q43. A `useEffect` runs too often and causes an infinite loop. What's wrong?**
**A:**
1. The effect likely updates a state variable that's also in its dependency array, causing another render and another effect run.
2. Check if a dependency is a new object/array/function identity on every render (e.g., an inline object). Memoize it with `useMemo`/`useCallback` or move it outside the component.
3. Use functional updates (`setCount(c => c + 1)`) so you don't need the value in deps.
4. Review the ESLint react-hooks warnings for missing or unnecessary deps.

---

**Q44. Data fetched in `useEffect` arrives after the component unmounts, causing a state update warning. How do you fix it?**
**A:**
1. Track cancellation with a flag:
   ```javascript
   useEffect(() => {
     let cancelled = false;
     async function load() { const d = await fetchData(); if (!cancelled) setData(d); }
     load();
     return () => { cancelled = true; };
   }, [id]);
   ```
2. Or use `AbortController` with fetch and abort on cleanup.
3. Or use a data-fetching library (React Query/SWR) that handles this automatically.

---

**Q45. You need to share authentication state across many components. How do you structure it?**
**A:**
1. Create an `AuthContext` with `createContext` and an `AuthProvider` component that holds the user/token state and login/logout functions.
2. Wrap the app (or relevant subtree) in `AuthProvider`.
3. Consume with `useAuth()` (a custom hook wrapping `useContext(AuthContext)`).
4. Memoize the context value to avoid unnecessary re-renders of all consumers when unrelated provider state changes.
5. Persist tokens in `HttpOnly` cookies or `localStorage` (with XSS awareness) and restore on app init.

---

## 23. Glossary

| Term | Meaning |
|------|---------|
| **React** | JavaScript library for building user interfaces |
| **JSX** | JavaScript XML — HTML-like syntax in JavaScript |
| **Component** | Reusable UI piece, a function returning JSX |
| **Props** | Read-only inputs passed to components |
| **State** | Mutable data that triggers re-renders |
| **useState** | Hook for local component state |
| **useEffect** | Hook for side effects |
| **Virtual DOM** | In-memory representation of the real DOM |
| **Reconciliation** | Diffing virtual DOM and applying minimal DOM changes |
| **Key** | Stable identity for list items |
| **Controlled component** | Form input whose value is controlled by React state |
| **Custom hook** | Function starting with `use` that calls other hooks |
| **Context** | Mechanism to pass data without prop drilling |
| **Error boundary** | Component catching errors in its child tree |
| **Portal** | Rendering children into a different DOM node |
| **Ref** | Direct access to DOM element or mutable value |
| **Code splitting** | Loading code on demand (React.lazy) |
| **Suspense** | Component displaying a fallback while children load |
| **Error boundary** | Component catching errors in its child tree |

---

## 24. Further Reading

- *Learning React* — Alex Banks & Eve Porcello
- *The Road to React* — Robin Wieruch
- [React Documentation (react.dev)](https://react.dev/)
- [React Hooks Reference](https://react.dev/reference/react)
- [Thinking in React (react.dev)](https://react.dev/learn/thinking-in-react)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [TanStack Query](https://tanstack.com/query/latest)
- [React Router](https://reactrouter.com/)

---

### ✅ Summary

> **React** builds UIs as a function of state using declarative, component-based code. Key concepts: components and props (read-only inputs), `useState` for local state, `useEffect` for side effects, hooks for reusable logic, and Context for deep data flow. Follow the Rules of Hooks, lift state up when shared, use keys for lists, prefer controlled forms, optimize with `React.memo`/`useMemo`/`useCallback` only when profiling shows a need, and use error boundaries for graceful failure handling. Test with React Testing Library, and use data-fetching libraries for server state.

*End of document.*
