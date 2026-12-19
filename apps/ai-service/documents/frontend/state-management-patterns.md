---
title: State Management Patterns
topic: state-management
role: frontend
license_note: Original engineering handbook material.
---

# State Management Patterns — A Complete Guide

> **Author's note:** This document is a self-contained reference on frontend state management for frontend engineers. It covers state classification (UI vs server state), local state (useState, useReducer), Context API, external stores (Redux, Redux Toolkit, Zustand, Jotai, Recoil, MobX, Vuex/Pinia concepts), data fetching libraries (React Query, SWR), synchronization patterns, normalized caches, immutability, derived state, testing, debugging (Redux DevTools), migration strategies, and how to choose the right tool. It assumes familiarity with React fundamentals but goes deep enough to be useful for designing scalable state architecture in production applications. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to State Management](#1-introduction-to-state-management)
2. [Classifying State](#2-classifying-state)
3. [Local Component State](#3-local-component-state)
4. [Lifting State Up](#4-lifting-state-up)
5. [Context API for Global State](#5-context-api-for-global-state)
6. [useReducer and Reducer Patterns](#6-usereducer-and-reducer-patterns)
7. [External State Stores Overview](#7-external-state-stores-overview)
8. [Redux and Redux Toolkit](#8-redux-and-redux-toolkit)
9. [Zustand](#9-zustand)
10. [Jotai and Recoil (Atom-based)](#10-jotai-and-recoil-atom-based)
11. [MobX](#11-mobx)
12. [Vuex / Pinia Concepts](#12-vuex-pinia-concepts)
13. [Server State Management](#13-server-state-management)
14. [React Query / TanStack Query](#14-react-query-tanstack-query)
15. [SWR](#15-swr)
16. [Synchronization Patterns](#16-synchronization-patterns)
17. [Normalized Caches and Entity State](#17-normalized-caches-and-entity-state)
18. [Immutability and Immer](#18-immutability-and-immer)
19. [Derived State and Selectors](#19-derived-state-and-selectors)
20. [Testing State Logic](#20-testing-state-logic)
21. [Debugging and DevTools](#21-debugging-and-devtools)
22. [Choosing the Right Tool](#22-choosing-the-right-tool)
23. [Migration Strategies](#23-migration-strategies)
24. [Practical Examples](#24-practical-examples)
25. [Questions & Answers](#25-questions--answers)
26. [Glossary](#26-glossary)
27. [Further Reading](#27-further-reading)

---

## 1. Introduction to State Management

**State management** is the practice of storing, updating, and distributing data that drives the user interface. In frontend applications, state includes UI state (open modals, form values, theme), server state (cached API responses), session state (auth tokens), and shared state (shopping carts, multi-user cursors).

### Why state management matters

As applications grow, passing props through many layers (prop drilling) becomes fragile, and inconsistent state across components causes bugs. State management provides:
- A single source of truth for shared data.
- Predictable, traceable updates.
- Efficient re-rendering (components subscribe only to what they use).
- Persistence and rehydration (localStorage, server hydration).

### State lifecycle

```
Component event ───► Action/Setter ───► Store update ───► Re-render subscribers
```

### Golden rules

- **Minimize state:** Store only what changes and drives the UI. Derive the rest.
- **Colocate state:** Keep state as close to where it's used as possible. Only lift it when multiple components need it.
- **One source of truth:** Don't duplicate the same fact in multiple places.
- **Immutable updates:** Never mutate existing state; produce new copies.

---

## 2. Classifying State

Classifying state by scope and lifetime determines where and how to manage it.

| Category | Scope | Lifetime | Examples | Best tool |
|----------|-------|----------|----------|-----------|
| **Local/UI state** | Single component | Component mount | Input values, toggle open/closed, form drafts | `useState`, `useReducer` |
| **Shared UI state** | Multiple components (same subtree) | Session | Theme, auth user, language, cart | Context, Zustand, Redux |
| **Server state** | Global, asynchronous | Session/cache | API responses, user profiles, lists | React Query, SWR, RTK Query |
| **Session state** | Global | Session (until logout/close) | Auth tokens, permissions | Context + storage, auth libraries |
| **Persistent state** | Global | Long-term (localStorage/DB) | User preferences, drafts | localStorage + hydration |
| **Multi-user state** | Global | Real-time | Cursors, presence, collaborative edits | WebSockets, CRDTs, live-query frameworks |

### Server state vs client state

| Aspect | Client state | Server state |
|--------|--------------|--------------|
| Ownership | Client owns it | Server owns it |
| Update | Synchronous, immediate | Asynchronous, via API |
| Freshness | Always current | Can become stale |
| Persistence | Optional | Required (database) |
| Tools | `useState`, Redux, Zustand | React Query, SWR, RTK Query |

> **Common mistake:** Storing API responses in a global client-state store (Redux/Zustand) and manually managing freshness. Use a server-state library instead.

---

## 3. Local Component State

### useState

```javascript
import { useState } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  return (
    <button onClick={() => setCount(c => c + 1)}>
      Count: {count}
    </button>
  );
}
```

### useReducer

For complex state logic with multiple sub-values or transitions.

```javascript
const initialState = { count: 0, step: 1 };

function reducer(state, action) {
  switch (action.type) {
    case 'increment': return { ...state, count: state.count + state.step };
    case 'setStep': return { ...state, step: action.payload };
    default: return state;
  }
}

function Counter() {
  const [state, dispatch] = useReducer(reducer, initialState);
  return (
    <>
      <p>{state.count}</p>
      <button onClick={() => dispatch({ type: 'increment' })}>+</button>
      <button onClick={() => dispatch({ type: 'setStep', payload: 5 })}>Step 5</button>
    </>
  );
}
```

### When to use each

| Scenario | Hook |
|----------|------|
| Single primitive value | `useState` |
| Multiple related values | `useState` (multiple calls) or `useReducer` |
| Complex transitions | `useReducer` |
| State depends on previous | Functional updater in either |

> **Rule:** Start with `useState`. Move to `useReducer` when state logic becomes complex enough that a reducer is easier to test and reason about.

---

## 4. Lifting State Up

When multiple components need the same state, move it to their closest common ancestor and pass it down via props, with callbacks for updates.

```javascript
// TemperatureCalculator with lifted state
function TemperatureCalculator() {
  const [temperature, setTemperature] = useState('');

  return (
    <div>
      <TemperatureInput
        label="Celsius"
        scale="c"
        temperature={temperature}
        setTemperature={setTemperature}
      />
      <TemperatureInput
        label="Fahrenheit"
        scale="f"
        temperature={temperature}
        setTemperature={setTemperature}
      />
      <BoilingVerdict temperature={temperature} />
    </div>
  );
}
```

### Benefits
- Single source of truth.
- Easy to synchronize related inputs.

### Drawbacks
- Prop drilling when the ancestor is far from the leaves.
- Unnecessary re-renders of intermediate components.

> **Solution to prop drilling:** Context, composition (render props/children as render functions), or an external store.

---

## 5. Context API for Global State

**Context** lets you pass data through the component tree without manually passing props at every level.

### Basic setup

```javascript
// AuthContext.jsx
import { createContext, useContext, useState } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);

  const login = (userData) => setUser(userData);
  const logout = () => setUser(null);

  return (
    <AuthContext.Provider value={{ user, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
```

### Usage

```javascript
function Navbar() {
  const { user, logout } = useAuth();
  return (
    <nav>
      {user ? (
        <>
          <span>{user.email}</span>
          <button onClick={logout}>Logout</button>
        </>
      ) : (
        <button>Login</button>
      )}
    </nav>
  );
}
```

### Memoizing context value

To avoid all consumers re-rendering when the provider re-renders for unrelated reasons:

```javascript
const value = useMemo(() => ({ user, login, logout }), [user, login, logout]);
<AuthContext.Provider value={value}>
```

### When to use Context

- Low-frequency updates (theme, auth, locale).
- Truly global data (current user, settings).
- Not for high-frequency state (every keystroke, mouse position) — it causes all consumers to re-render.

> **Caveat:** Context is not a "state store" by itself — it's a dependency-injection mechanism. It doesn't provide immutability, derived state, or time-travel debugging. Combine with `useReducer` or an external store for complex logic.

---

## 6. useReducer and Reducer Patterns

### Reducer structure

```javascript
function cartReducer(state, action) {
  switch (action.type) {
    case 'ADD_ITEM':
      return {
        ...state,
        items: [...state.items, action.payload],
      };
    case 'REMOVE_ITEM':
      return {
        ...state,
        items: state.items.filter(i => i.id !== action.payload),
      };
    case 'SET_QUANTITY':
      return {
        ...state,
        items: state.items.map(i =>
          i.id === action.payload.id ? { ...i, quantity: action.payload.qty } : i
        ),
      };
    default:
      return state;
  }
}
```

### Testing reducers

Reducers are pure functions — easy to unit test:

```javascript
test('ADD_ITEM adds item to cart', () => {
  const state = { items: [] };
  const action = { type: 'ADD_ITEM', payload: { id: 1, name: 'Widget', qty: 1 } };
  const next = cartReducer(state, action);
  expect(next.items).toHaveLength(1);
  expect(next.items[0].name).toBe('Widget');
});
```

### Immer for simpler immutability

```javascript
import produce from 'immer';

function cartReducer(state, action) {
  return produce(state, draft => {
    switch (action.type) {
      case 'ADD_ITEM':
        draft.items.push(action.payload);
        break;
      case 'REMOVE_ITEM':
        draft.items = draft.items.filter(i => i.id !== action.payload);
        break;
    }
  });
}
```

> **Recommendation:** Use Immer when reducers have deeply nested state. It lets you write "mutating" code that produces immutable results.

---

## 7. External State Stores Overview

When Context + useReducer isn't enough (high-frequency updates, selective subscriptions, persistence, DevTools), use an external store.

| Store | Philosophy | Best for |
|-------|-----------|----------|
| **Redux Toolkit** | Explicit actions, reducers, single store, middleware | Large apps, complex logic, DevTools/time-travel |
| **Zustand** | Small, hook-based, mutable-ish store with selectors | Most apps, simplicity, minimal boilerplate |
| **Jotai** | Atoms (primitive state units), derived atoms | Fine-grained reactivity, React 18 concurrent features |
| **Recoil** | Atoms, selectors, synchronous/async | React-first, good TypeScript, Meta-backed |
| **MobX** | Observable state, automatic reactions | Complex reactive systems, less boilerplate |
| **Pinia/Vuex** | Vue ecosystem stores | Vue applications |

### Selection criteria

| Question | Answer points to |
|----------|-----------------|
| How many developers? | Small team → Zustand/Jotai; Large team → Redux Toolkit |
| How complex is state? | Simple → Context/useReducer; Complex → Redux/Zustand |
| Need time-travel debugging? | Redux |
| Need minimal bundle? | Zustand (~1KB), Jotai |
| Vue app? | Pinia |
| React Native? | Any, but Redux/Zustand most common |

---

## 8. Redux and Redux Toolkit

**Redux** is a predictable state container: a single immutable store, state changed only via dispatched actions and pure reducers.

### Core concepts

| Concept | Meaning |
|---------|---------|
| **Store** | Holds the entire application state tree |
| **Action** | Plain object `{ type, payload }` describing what happened |
| **Reducer** | Pure function `(state, action) => newState` |
| **Dispatch** | Sends an action to the store |
| **Selector** | Function extracting data from state |
| **Middleware** | Intercepts actions (thunk, logger, saga) |
| **Immutable** | State is never mutated; new state objects are created |

### Redux Toolkit (RTK) — the recommended way

RTK simplifies Redux with `configureStore`, `createSlice`, and built-in middleware.

```javascript
// features/counter/counterSlice.js
import { createSlice } from '@reduxjs/toolkit';

const counterSlice = createSlice({
  name: 'counter',
  initialState: { value: 0 },
  reducers: {
    increment: (state) => { state.value += 1; }, // Immer allows "mutation"
    decrement: (state) => { state.value -= 1; },
    incrementByAmount: (state, action) => { state.value += action.payload; },
  },
});

export const { increment, decrement, incrementByAmount } = counterSlice.actions;
export default counterSlice.reducer;
```

```javascript
// store.js
import { configureStore } from '@reduxjs/toolkit';
import counterReducer from './features/counter/counterSlice';

export const store = configureStore({
  reducer: {
    counter: counterReducer,
  },
});

// Typed hooks (TypeScript)
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
```

```javascript
// Component
import { useDispatch, useSelector } from 'react-redux';
import { increment, incrementByAmount } from './counterSlice';

function Counter() {
  const dispatch = useDispatch();
  const count = useSelector((state) => state.counter.value);

  return (
    <div>
      <p>Count: {count}</p>
      <button onClick={() => dispatch(increment())}>+</button>
      <button onClick={() => dispatch(incrementByAmount(5))}>+5</button>
    </div>
  );
}
```

### Async logic with RTK Query or createAsyncThunk

```javascript
// createAsyncThunk example
export const fetchUserById = createAsyncThunk(
  'users/fetchById',
  async (userId, thunkAPI) => {
    const response = await fetch(`/api/users/${userId}`);
    return response.json();
  }
);

// Extra reducers handle pending/fulfilled/rejected
const userSlice = createSlice({
  name: 'users',
  initialState: { entities: {}, loading: 'idle', error: null },
  reducers: {},
  extraReducers: (builder) => {
    builder
      .addCase(fetchUserById.pending, (state) => { state.loading = 'pending'; })
      .addCase(fetchUserById.fulfilled, (state, action) => {
        state.loading = 'idle';
        state.entities[action.payload.id] = action.payload;
      })
      .addCase(fetchUserById.rejected, (state, action) => {
        state.loading = 'idle';
        state.error = action.error.message;
      });
  },
});
```

### Redux DevTools

- Time-travel debugging (inspect every state transition).
- Action replay.
- State inspection.
- Available via `configureStore` (devtools enabled by default in development).

> **Rule:** Use Redux Toolkit, not raw Redux. Raw Redux requires excessive boilerplate (action types, action creators, switch statements).

---

## 9. Zustand

**Zustand** is a small, fast, hook-based state store. No providers, no wrappers, minimal boilerplate.

### Basic store

```javascript
// store/useStore.js
import { create } from 'zustand';

const useStore = create((set) => ({
  count: 0,
  increment: () => set((state) => ({ count: state.count + 1 })),
  decrement: () => set((state) => ({ count: state.count - 1 })),
  reset: () => set({ count: 0 }),
}));
```

### Component usage

```javascript
function Counter() {
  const count = useStore((state) => state.count); // selective subscription
  const increment = useStore((state) => state.increment);

  return <button onClick={increment}>{count}</button>;
}
```

### Selectors prevent re-renders

```javascript
// Only re-renders when `count` changes, not when other state changes
const count = useStore((state) => state.count);
```

### Middleware (persist, devtools)

```javascript
import { create } from 'zustand';
import { persist, devtools } from 'zustand/middleware';

const useStore = create(
  devtools(
    persist(
      (set) => ({ user: null, setUser: (u) => set({ user: u }) }),
      { name: 'auth-storage' }
    )
  )
);
```

### Comparison with Redux

| Aspect | Zustand | Redux Toolkit |
|--------|---------|---------------|
| Boilerplate | Minimal | Moderate |
| Providers | None | Required (`<Provider>`) |
| DevTools | Via middleware | Built-in |
| Time-travel | Limited | Excellent |
| Bundle size | ~1KB | Larger |

> **Recommendation:** Zustand for most applications; Redux Toolkit when you need advanced DevTools, time-travel, or have a large team that benefits from explicit structure.

---

## 10. Jotai and Recoil (Atom-based)

Atom-based libraries define primitive state units (atoms) and derive values from them. No providers needed.

### Jotai example

```javascript
// atoms.js
import { atom } from 'jotai';

export const countAtom = atom(0);
export const doubledAtom = atom((get) => get(countAtom) * 2); // derived atom

// Component
import { useAtom } from 'jotai';
import { countAtom, doubledAtom } from './atoms';

function Counter() {
  const [count, setCount] = useAtom(countAtom);
  const [doubled] = useAtom(doubledAtom);
  return <div>{count} → {doubled}</div>;
}
```

### Recoil concepts

Recoil adds selectors (derived state) and asynchronous selectors, plus atoms can be used outside React.

| Concept | Jotai | Recoil |
|---------|-------|--------|
| Primitive state | `atom(value)` | `atom({ key, default })` |
| Derived state | `atom((get) => ...)` | `selector({ get })` |
| Async support | Via atoms returning promises | Async selectors natively |
| Provider needed | No | `<RecoilRoot>` required |

> **Best for:** Fine-grained reactivity where components subscribe to individual atoms rather than a monolithic store. Works well with React 18 concurrent features.

---

## 11. MobX

**MobX** makes state observable and automatically derives reactions (UI updates) when observables change.

### Example

```javascript
import { makeObservable, observable, action } from 'mobx';
import { observer } from 'mobx-react-lite';

class TodoStore {
  todos = [];
  
  constructor() {
    makeObservable(this, {
      todos: observable,
      addTodo: action,
    });
  }
  
  addTodo = (title) => {
    this.todos.push({ title, done: false });
  };
}

const store = new TodoStore();

const TodoList = observer(({ store }) => (
  <ul>
    {store.todos.map(todo => <li key={todo.title}>{todo.title}</li>)}
  </ul>
));
```

| Aspect | MobX |
|--------|------|
| Paradigm | Transparently reactive (observables + reactions) |
| Boilerplate | Low |
| Learning curve | Low to medium |
| DevTools | MobX DevTools |
| Best for | Complex reactive systems where Redux is too rigid |

> **Rule:** With MobX, never mutate observables outside of `action`. Components wrapped in `observer` re-render automatically when observables they read change.

---

## 12. Vuex / Pinia Concepts

For context, Vue's ecosystem stores mirror the React patterns:

| Vuex (Vue 2/3) | Pinia (Vue 3 recommended) |
|----------------|--------------------------|
| Central store with mutations | Stores with actions |
| Mutations (synchronous) only | Actions can be async |
| Strict mode option | No strict mode needed |
| Namespaced modules | Separate store files |

Pinia is the official recommendation for Vue 3 — simpler than Vuex, with TypeScript support and DevTools.

> **Note:** This document focuses on React, but the patterns (store, actions, derived state, selectors) transfer across frameworks.

---

## 13. Server State Management

**Server state** is data that lives on the server (API responses) and is cached on the client. It differs from client state because:
- It requires asynchronous fetching.
- It can become stale without the client knowing.
- It needs invalidation/refetching strategies.

### The problems with manual server state in Redux/Zustand

- Manual loading/error/idle tracking.
- Manual cache invalidation after mutations.
- No deduplication of concurrent requests.
- No background refetching on focus/reconnect.

### Solution: dedicated server-state libraries

- **React Query / TanStack Query**
- **SWR**
- **RTK Query** (Redux Toolkit)

---

## 14. React Query / TanStack Query

React Query manages server state: caching, synchronization, background updates, retries, and pagination.

### Setup

```javascript
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 minutes
      retry: 2,
    },
  },
});

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Todos />
    </QueryClientProvider>
  );
}
```

### Usage

```javascript
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';

function Todos() {
  const queryClient = useQueryClient();

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['todos'],
    queryFn: fetchTodos,
  });

  const addTodo = useMutation({
    mutationFn: createTodo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] }); // refetch todos
    },
  });

  return (
    <div>
      {isLoading ? <div>Loading...</div> : (
        <ul>
          {data.map(todo => (
            <li key={todo.id}>{todo.title}</li>
          ))}
        </ul>
      )}
      <button onClick={() => addTodo.mutate({ title: 'New task' })}>Add</button>
    </div>
  );
}
```

### Key features

| Feature | Benefit |
|---------|---------|
| Automatic caching | No duplicate requests for same data |
| `staleTime` | Controls how long data is considered fresh |
| Background refetch | On window focus, reconnect, interval |
| Optimistic updates | Update UI before server confirms |
| Deduplication | Concurrent identical requests → one network call |
| Pagination/infinite queries | Built-in support |

> **Recommendation:** Use React Query for all server state. Keep only UI/session state in Redux/Zustand/Context.

---

## 15. SWR

**SWR** (Stale-While-Revalidate) is a lightweight React Hooks library for data fetching by Vercel.

### Basic usage

```javascript
import useSWR from 'swr';

function Profile() {
  const { data, error, isLoading } = useSWR('/api/user', fetcher);

  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Failed to load</div>;
  return <div>Hello, {data.name}</div>;
}
```

### How SWR works

1. Return cached data immediately (stale).
2. Send fetch request (revalidate).
3. Update with fresh data.

### Features

- Automatic revalidation on focus/reconnect.
- Request deduplication.
- Local mutation with optimistic UI.
- Pagination and infinite loading helpers.
- Very small bundle (~6KB).

| React Query | SWR |
|-------------|-----|
| Feature-rich (pagination, infinite queries, devtools) | Lightweight, simpler |
| More configuration | Zero-config defaults |
| Larger bundle | Smaller bundle |

> **Recommendation:** SWR for simple data-fetching needs; React Query when you need advanced cache control, mutations, and devtools.

---

## 15. Synchronization Patterns

### Keeping UI and server state in sync

| Pattern | Description |
|---------|-------------|
| **Optimistic updates** | Update UI immediately, rollback on error |
| **Pessimistic updates** | Show loading until server confirms |
| **Invalidation** | Mark queries stale after mutation, refetch |
| **Polling** | Refetch at intervals (rarely needed with SWR/React Query) |

### Optimistic update example (React Query)

```javascript
const updateTodo = useMutation({
  mutationFn: updateTodoApi,
  onMutate: async (newTodo) => {
    await queryClient.cancelQueries({ queryKey: ['todos'] });
    const previous = queryClient.getQueryData(['todos']);
    queryClient.setQueryData(['todos'], old =>
      old.map(t => t.id === newTodo.id ? newTodo : t)
    );
    return { previous };
  },
  onError: (err, newTodo, context) => {
    queryClient.setQueryData(['todos'], context.previous);
  },
  onSettled: () => {
    queryClient.invalidateQueries({ queryKey: ['todos'] });
  },
});
```

### Syncing localStorage

```javascript
useEffect(() => {
  localStorage.setItem('theme', theme);
}, [theme]);

// Hydrate on init
const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'light');
```

---

## 17. Normalized Caches and Entity State

When storing lists of entities (users, posts, products), normalize: store entities in a lookup map and keep ID arrays for ordering.

### Unnormalized (problematic)

```javascript
state = {
  posts: [
    { id: 1, author: { id: 10, name: 'Alice' } },
    { id: 2, author: { id: 10, name: 'Alice' } },
  ],
};
// Updating Alice's name requires updating every post
```

### Normalized

```javascript
state = {
  posts: { byId: { 1: {...}, 2: {...} }, ids: [1, 2] },
  users: { byId: { 10: { name: 'Alice' } }, ids: [10] },
};
// Updating Alice happens once
```

### RTK Query / Redux entity

```javascript
const usersAdapter = createEntityAdapter();
const initialState = usersAdapter.getInitialState();

usersAdapter.addOne(state, action.payload);
```

> **Rule:** Normalize when the same entity appears in multiple lists or needs frequent updates. Use `createEntityAdapter` (RTK) or similar helpers.

---

## 18. Immutability and Immer

### Why immutability

- Change detection via reference comparison (`===`).
- Enables time-travel debugging.
- Prevents accidental bugs from shared references.

### Mutating state (wrong)

```javascript
state.items.push(item); // mutates existing array
state.user.name = 'Bob'; // mutates existing object
```

### Immutable updates (correct)

```javascript
setItems([...items, item]);
setUser({ ...user, name: 'Bob' });
```

### Immer

Immer lets you write mutating code inside a `produce` callback that yields immutable output.

```javascript
import { produce } from 'immer';

const nextState = produce(state, draft => {
  draft.items.push(item);
  draft.user.name = 'Bob';
});
```

> **Recommendation:** Use Immer in Redux reducers and any reducer with nested state. It reduces boilerplate and accidental mutations.

---

## 19. Derived State and Selectors

**Derived state** is computed from existing state rather than stored separately.

### Memoized selector

```javascript
// Don't do this (stores derived state, can get out of sync):
const [filteredItems, setFilteredItems] = useState([]);

// Do this (compute during render):
const filteredItems = useMemo(() => {
  return items.filter(i => i.category === selectedCategory);
}, [items, selectedCategory]);
```

### Reselect (Redux selectors)

```javascript
import { createSelector } from 'reselect';

const selectItems = (state) => state.items;
const selectCategory = (state) => state.filter.category;

const selectFilteredItems = createSelector(
  [selectItems, selectCategory],
  (items, category) => items.filter(i => i.category === category)
);
```

### Benefits

- Single source of truth (no duplication).
- Automatic recomputation when inputs change.
- Memoization avoids recomputation when inputs are unchanged.

---

## 20. Testing State Logic

### Testing reducers

Pure functions — test with various actions:

```javascript
test('increment adds one', () => {
  const result = counterReducer({ count: 0 }, { type: 'increment' });
  expect(result.count).toBe(1);
});
```

### Testing Zustand stores

```javascript
import { renderHook } from '@testing-library/react';
import { useStore } from './store';

test('increment increases count', () => {
  const { result } = renderHook(() => useStore((s) => s.count));
  expect(result.current).toBe(0);
  act(() => {
    result.current.increment();
  });
  expect(result.current).toBe(1);
});
```

### Testing Context providers

Wrap component in provider within test:

```javascript
test('shows user email', () => {
  render(
    <AuthProvider initialUser={{ email: 'a@b.com' }}>
      <Navbar />
    </AuthProvider>
  );
  expect(screen.getByText('a@b.com')).toBeInTheDocument();
});
```

### Testing server state (React Query)

Use a test wrapper with QueryClient:

```javascript
const wrapper = ({ children }) => (
  <QueryClientProvider client={new QueryClient()}>
    {children}
  </QueryClientProvider>
);

render(<MyComponent />, { wrapper });
```

Mock API calls with MSW.

---

## 21. Debugging and DevTools

| Tool | Store | Purpose |
|------|-------|---------|
| Redux DevTools | Redux | Time-travel, action inspection, state inspection |
| Zustand DevTools | Zustand | State inspection, time-travel (limited) |
| MobX DevTools | MobX | Observable tree, actions, reactions |
| React Query DevTools | React Query | Query cache, status, refetch |
| React DevTools (Profiler) | All | Component re-render profiling |

### Debugging state issues

- **Stale state:** Check dependency arrays, closures, and whether state is lifted correctly.
- **Too many re-renders:** Use React DevTools Profiler; check if context values or props are new identities every render (missing `useMemo`).
- **State not persisting:** Check localStorage keys, hydration, and provider placement.
- **Server state stale:** Check `staleTime`, invalidation after mutations, and refetch triggers.

---

## 22. Choosing the Right Tool

| Scenario | Recommendation |
|----------|----------------|
| Simple UI state (modals, forms) | `useState`/`useReducer` |
| Shared UI state (theme, auth) | Context + `useReducer` or Zustand |
| Complex app, large team | Redux Toolkit |
| Minimal boilerplate, hook-based | Zustand |
| Fine-grained atoms, concurrent features | Jotai |
| Complex reactive system | MobX |
| Vue app | Pinia |
| Server/API state | React Query or SWR |
| Async server mutations | RTK Query or React Query mutations |
| Time-travel debugging needed | Redux Toolkit |

### Decision flow

```
Is it server state? ──yes──► React Query / SWR
       │
       no
       ▼
Is it complex / large team? ──yes──► Redux Toolkit
       │
       no
       ▼
Need minimal boilerplate? ──yes──► Zustand
       │
       no
       ▼
Start with Context + useReducer
```

---

## 23. Migration Strategies

### Migrating from Redux to Zustand

1. Identify slices of state to extract.
2. Create Zustand stores for each domain.
3. Replace `useSelector`/`useDispatch` with `useStore` selectors.
4. Remove `<Provider>` and Redux middleware.
5. Migrate one feature at a time; keep Redux for untouched features during transition.

### Migrating from Context to external store

1. Identify context values causing re-render issues.
2. Create a store (Zustand/Redux) for that data.
3. Replace `useContext` with store hook.
4. Remove context provider and related `useMemo` wrapping.

### General rules

- Co-locate migration with feature work (don't do a big-bang rewrite).
- Keep tests passing at each step.
- Use TypeScript to catch interface changes early.

---

## 24. Practical Examples

### 24.1 Zustand store with persistence

```javascript
// store/authStore.js
import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const useAuthStore = create(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      login: (user, token) => set({ user, token, isAuthenticated: true }),
      logout: () => set({ user: null, token: null, isAuthenticated: false }),
      updateProfile: (updates) =>
        set({ user: { ...get().user, ...updates } }),
    }),
    {
      name: 'auth-storage',
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ user: state.user, token: state.token }),
    }
  )
);
```

### 24.2 Redux Toolkit slice with async thunk

```javascript
// features/todos/todosSlice.js
import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

export const fetchTodos = createAsyncThunk('todos/fetch', async () => {
  const res = await fetch('/api/todos');
  return res.json();
});

const todosSlice = createSlice({
  name: 'todos',
  initialState: { items: [], status: 'idle', error: null },
  reducers: {
    addTodo: (state, action) => { state.items.push(action.payload); },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTodos.pending, (state) => { state.status = 'loading'; })
      .addCase(fetchTodos.fulfilled, (state, action) => {
        state.status = 'succeeded';
        state.items = action.payload;
      })
      .addCase(fetchTodos.rejected, (state, action) => {
        state.status = 'failed';
        state.error = action.error.message;
      });
  },
});

export const { addTodo } = todosSlice.actions;
export default todosSlice.reducer;
```

### 24.3 React Query with optimistic update

```javascript
function TodoItem({ todo }) {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(todo.title);

  const updateTodo = useMutation({
    mutationFn: (updated) => fetch(`/api/todos/${todo.id}`, {
      method: 'PATCH',
      body: JSON.stringify(updated),
    }),
    onMutate: async (updated) => {
      await queryClient.cancelQueries({ queryKey: ['todos'] });
      const previous = queryClient.getQueryData(['todos']);
      queryClient.setQueryData(['todos'], (old) =>
        old.map((t) => (t.id === todo.id ? { ...t, ...updated } : t))
      );
      return { previous };
    },
    onError: (err, newTodo, context) => {
      queryClient.setQueryData(['todos'], context.previous);
    },
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ['todos'] });
    },
  });

  return (
    <li>
      {editing ? (
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => {
            updateTodo.mutate({ title });
            setEditing(false);
          }}
        />
      ) : (
        <>
          {todo.title}
          <button onClick={() => setEditing(true)}>Edit</button>
        </>
      )}
    </li>
  );
}
```

### 24.4 Normalized entity with RTK createEntityAdapter

```javascript
import { createEntityAdapter, createSlice } from '@reduxjs/toolkit';

const usersAdapter = createEntityAdapter();

const usersSlice = createSlice({
  name: 'users',
  initialState: usersAdapter.getInitialState({ status: 'idle' }),
  reducers: {
    userAdded: usersAdapter.addOne,
    usersReceived: usersAdapter.setAll,
  },
});

export const { selectAll: selectAllUsers, selectById: selectUserById } =
  usersAdapter.getSelectors((state) => state.users);
```

---

## 25. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is state in a frontend application?**
**A:** State is any data that can change over time and affects what the user sees — form inputs, toggles, API responses, user sessions, theme preferences, etc.

---

**Q2. What is local state vs. global state?**
**A:** Local state lives inside one component (`useState`). Global state is shared across many components, often via Context, an external store, or a data-fetching library.

---

**Q3. What is prop drilling?**
**A:** Prop drilling is passing data through many intermediate components via props, even when those components don't use it. Context or external stores avoid it.

---

**Q4. When should you lift state up?**
**A:** When two or more components need to read or modify the same data, move the state to their closest common ancestor and pass it down via props with update callbacks.

---

**Q5. What is `useReducer` used for?**
**A:** `useReducer` manages complex state logic with a reducer function `(state, action) => newState`, useful when state has multiple sub-values or complex transitions.

---

**Q6. What is Context API?**
**A:** Context lets you pass data through the component tree without manually passing props at every level, using `createContext`, `Provider`, and `useContext`.

---

**Q7. What is an action in Redux?**
**A:** An action is a plain object `{ type, payload? }` that describes what happened. Reducers handle actions to produce new state.

---

**Q8. What is a reducer?**
**A:** A reducer is a pure function that takes the current state and an action, and returns the next state. It must not mutate the existing state.

---

**Q9. What is a selector?**
**A:** A selector is a function that extracts derived data from the store state, often memoized to avoid recomputation.

---

**Q10. What is server state?**
**A:** Server state is data owned by the server (API responses), cached on the client, and subject to staleness — managed with libraries like React Query or SWR.

---

**Q11. What is client state?**
**A:** Client state is data owned and managed entirely by the frontend (UI toggles, form values, theme), managed with `useState`, Context, Redux, Zustand, etc.

---

**Q12. What is Immer?**
**A:** Immer is a library that lets you write immutable updates using mutable-style code inside a `produce` callback, reducing boilerplate and accidental mutations.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `useState` and `useReducer`?**
**A:** `useState` is for simple, independent state. `useReducer` is for complex state with related sub-values or intricate transitions, and makes updates more explicit and testable.

---

**Q14. What is prop drilling, and how does Context solve it?**
**A:** Prop drilling passes data through many layers via props. Context provides data directly to deeply nested components without intermediate components knowing about it.

---

**Q15. What is a custom hook for state?**
**A:** A custom hook (name starts with `use`) that uses `useState`/`useReducer` internally and returns state and updaters, extracting reusable stateful logic.

---

**Q16. What is an atom in Jotai/Recoil?**
**A:** An atom is a primitive unit of state. Components subscribe to atoms, and derived atoms compute values from other atoms.

---

**Q17. What is a store in Zustand?**
**A:** A Zustand store is a hook created with `create()` that holds state and updater functions. Components subscribe via selectors.

---

**Q18. What is `createSlice` in Redux Toolkit?**
**A:** `createSlice` auto-generates action types, action creators, and reducers from an initial state and a map of reducers, reducing Redux boilerplate.

---

**Q19. What is `createAsyncThunk`?**
**A:** `createAsyncThunk` creates a Redux thunk action for async logic (fetching data), with automatic `pending`/`fulfilled`/`rejected` action dispatching.

---

**Q20. What is `staleTime` in React Query?**
**A:** `staleTime` is how long cached data is considered fresh. Within this time, no background refetch occurs; after it, data is "stale" and refetches on use.

---

**Q21. What is `invalidateQueries`?**
**A:** It marks React Query queries as stale so they refetch on next use, typically called after a mutation to keep server state consistent.

---

**Q22. What is an optimistic update?**
**A:** An optimistic update changes the UI immediately before the server responds, then rolls back if the request fails. It makes the UI feel faster.

---

**Q23. What is a normalized cache?**
**A:** A normalized cache stores entities in a lookup map (by ID) and keeps ID arrays for ordering, so each entity is stored once and updates propagate everywhere.

---

**Q24. What is `createEntityAdapter`?**
**A:** RTK's `createEntityAdapter` generates reducers and selectors for normalized entity state (addOne, removeOne, updateOne, getSelectors).

---

**Q25. What is `useStore` selector in Zustand?**
**A:** `useStore((state) => state.someField)` subscribes the component only to that field, so the component re-renders only when it changes.

---

**Q26. What is time-travel debugging?**
**A:** The ability to step backward and forward through recorded state transitions (Redux DevTools), useful for reproducing bugs.

---

**Q27. What is `persist` middleware in Zustand?**
**A:** It automatically saves store state to storage (localStorage/sessionStorage) and rehydrates it on app load.

---

**Q28. What is derived state?**
**A:** Derived state is computed from existing state rather than stored separately (e.g., `total = items.reduce(...)`), keeping a single source of truth.

---

**Q29. What is `reselect`?**
**A:** `reselect` is a library for creating memoized Redux selectors that recompute only when their inputs change.

---

**Q30. What is immutability and why does it matter?**
**A:** Immutability means never changing existing objects/arrays; instead, create new copies. It enables change detection via reference equality, time-travel debugging, and predictable updates.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you prevent unnecessary re-renders when using Context?**
**A:** Split context into multiple contexts by concern, memoize the context `value` with `useMemo`, and consider moving high-frequency state to an external store (Zustand/Redux) with selective subscriptions.

---

**Q32. What is the difference between `staleTime` and `cacheTime` in React Query?**
**A:** `staleTime` is how long data is considered fresh (no refetch). `cacheTime` (now `gcTime`) is how long unused data stays in memory before garbage collection.

---

**Q33. What is the difference between `useQuery` and `useMutation`?**
**A:** `useQuery` fetches and caches read data. `useMutation` executes write operations (create/update/delete) and handles side effects like invalidation.

---

**Q34. How do you handle race conditions in asynchronous state updates?**
**A:** Cancel previous requests (AbortController or library mechanisms), track request IDs, or ignore responses from outdated requests with a `cancelled` flag.

---

**Q35. What is the difference between client-side and server-side pagination in state?**
**A:** Client-side pagination loads all data once and slices it locally. Server-side pagination requests a page at a time from the API, keeping client state small.

---

**Q36. How do you test a Redux reducer with async thunks?**
**A:** Test the reducer's `extraReducers` cases for `pending`/`fulfilled`/`rejected` with plain action objects; test the thunk separately with mocked APIs.

---

**Q37. What is the difference between Zustand and Redux DevTools?**
**A:** Redux DevTools offers full time-travel debugging. Zustand DevTools offer state inspection and limited time-travel via middleware, but Redux is more mature here.

---

**Q38. What is a "store outside React" pattern?**
**A:** Creating a Zustand or vanilla JS store instance outside the component tree, then importing and using it in components. This enables non-React code (e.g., WebSocket handlers) to update state.

---

**Q39. What is `select` in React Query?**
**A:** The `select` option transforms fetched data before it's stored in the cache and returned to the component, useful for extracting only needed fields.

---

**Q40. How do you migrate from Redux to React Query for server state?**
**A:** Identify Redux slices that hold API response data. Replace them with `useQuery`/`useMutation` calls. Remove the async thunks and related reducer cases. Keep Redux for true client state (UI, auth session).

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your app has a global `UserContext` that causes every component to re-render when the user's last-login timestamp changes. How do you fix it?**
**A:**
1. Split the context: separate `UserContext` (user identity, infrequent) from `SessionContext` (lastLogin, tokens).
2. Memoize the context value with `useMemo` so unrelated provider re-renders don't create new identities.
3. Or move frequently changing session data to Zustand with selective subscription (`useStore((s) => s.token)`).
4. Profile with React DevTools to confirm reduced re-renders.

---

**Q42. A Redux store holds API response data, and after a mutation the UI shows stale data until manual refresh. How do you fix it?**
**A:**
1. Move server state out of Redux into React Query/SWR.
2. Use `onSuccess` in mutations to `invalidateQueries` for the affected query keys.
3. If keeping Redux, dispatch an action to update the store optimistically on mutation success, or refetch the data in the thunk's `fulfilled` handler.

---

**Q43. You have a deeply nested form with 30 fields. Local state in the top component re-renders everything on every keystroke. What do you do?**
**A:**
1. Use a form library (React Hook Form) with uncontrolled inputs and refs — minimal re-renders.
2. Or split the form into field components with local `useState`, lifting only final values on submit.
3. Avoid a single `useState` object updated on every keystroke at the top level.

---

**Q44. Multiple components show a user's name, but after an update, some show the old name. How do you fix it?**
**A:**
1. Ensure there's a single source of truth for the user object (one store/context, not duplicated local state).
2. Update all references through the shared store, not via separate component state.
3. If using Context, verify the value is updated and consumers subscribe correctly.
4. If using localStorage, rehydrate consistently across tabs using the `storage` event.

---

**Q45. Your Zustand store grows large and components re-render unnecessarily. How do you optimize?**
**A:**
1. Use selectors: `useStore((s) => s.specificField)` so components only re-render for their field.
2. Split the store into domain-specific stores (auth, cart, ui) instead of one mega-store.
3. Memoize derived values inside the store or use selector memoization.
4. Profile with React DevTools to confirm which stores cause re-renders.

---

## 26. Glossary

| Term | Meaning |
|------|---------|
| **State** | Data that changes over time and drives the UI |
| **Local state** | Component-level state (`useState`, `useReducer`) |
| **Global state** | State shared across components (Context, external stores) |
| **Server state** | API-owned data cached on the client |
| **Client state** | Frontend-owned data |
| **Prop drilling** | Passing props through many intermediate components |
| **Lifting state up** | Moving shared state to a common ancestor |
| **Context** | Dependency injection for deep component trees |
| **Reducer** | Pure function `(state, action) => newState` |
| **Action** | Object describing a state change |
| **Store** | Centralized state container |
| **Selector** | Function extracting data from state |
| **Derived state** | Computed from existing state, not stored separately |
| **Immutability** | Never mutating existing state; creating new copies |
| **Immer** | Library for immutable updates via mutable-style code |
| **Normalized cache** | Entities stored by ID with ID arrays for ordering |
| **Optimistic update** | UI updates before server confirms |
| **Hydration** | Restoring state from storage on app load |

---

## 27. Further Reading

- *Redux Documentation* (redux.js.org)
- [Zustand Documentation](https://zustand-demo.pmnd.rs/)
- [Jotai Documentation](https://jotai.org/)
- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [SWR Documentation](https://swr.vercel.sh/)
- [MobX Documentation](https://mobx.js.org/)
- [Pinia Documentation (Vue)](https://pinia.vuejs.org/)
- [Kent C. Dodds — Component state management blog posts](https://kentcdodds.com/blog/)
- [Dan Abramov — "You Might Not Need Redux"](https://medium.com/@dan_abramov/you-might-not-need-redux-be4ede36444e)

---

### ✅ Summary

> **State management** starts simple: colocate state with `useState`, lift it when shared, and use Context for low-frequency global data. As complexity grows, adopt external stores (Zustand for simplicity, Redux Toolkit for structure/DevTools, Jotai for atoms). Keep server state in dedicated libraries (React Query/SWR) rather than client stores — they handle caching, invalidation, and background refetching. Normalize entity state, derive rather than duplicate, keep state immutable, and choose tools by team size and state complexity. Test reducers as pure functions, debug with DevTools, and migrate incrementally.

*End of document.*
