---
title: Concurrency & Async Programming
topic: concurrency-async
role: backend
license_note: Original engineering handbook material.
---

# Concurrency & Async Programming — A Complete Guide

> **Author's note:** This document is a self-contained reference on concurrency and asynchronous programming for backend engineers. It covers concurrency vs. parallelism, threads vs. processes, event loops, async/await, locks and synchronization, race conditions, deadlocks, thread pools, actor model, backpressure, message passing, testing concurrent code, and language-specific models (Python, Node.js, Go). It assumes familiarity with backend programming but goes deep enough to be useful for writing correct, high-performance concurrent services. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Concurrency](#1-introduction-to-concurrency)
2. [Concurrency vs. Parallelism](#2-concurrency-vs-parallelism)
3. [Threads and Processes](#3-threads-and-processes)
4. [The Event Loop](#4-the-event-loop)
5. [Async/Await](#5-async-await)
6. [Shared State and Race Conditions](#6-shared-state-and-race-conditions)
7. [Locks and Synchronization](#7-locks-and-synchronization)
8. [Deadlocks and Livelocks](#8-deadlocks-and-livelocks)
9. [Thread Pools and Worker Models](#9-thread-pools-and-worker-models)
10. [Backpressure](#10-backpressure)
11. [Message Passing and the Actor Model](#11-message-passing-and-the-actor-model)
12. [Async in Python](#12-async-in-python)
13. [Async in Node.js](#13-async-in-nodejs)
14. [Concurrency in Go](#14-concurrency-in-go)
15. [Distributed Concurrency](#15-distributed-concurrency)
16. [Testing Concurrent Code](#16-testing-concurrent-code)
17. [Performance and Scaling](#17-performance-and-scaling)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to Concurrency

**Concurrency** is the composition of independently executing processes that make progress over overlapping time periods. It does not necessarily mean things run at the same instant — rather, multiple tasks are in progress simultaneously, and the system interleaves their work.

### Why concurrency matters in backends

Backend services handle many requests at once, call slow dependencies (databases, APIs, queues), and must remain responsive. Concurrency lets a single server handle thousands of connections without blocking on each one.

```
Sequential:   [Req A][DB][Resp A][Req B][DB][Resp B]  → slow, one at a time
Concurrent:   [Req A]__[DB]__[Resp A]
              [Req B]__[DB]__[Resp B]                → overlapped, faster throughput
```

### Concurrency is not a free lunch

Concurrency introduces complexity: race conditions, deadlocks, non-deterministic behavior, and harder debugging. Use it when waiting (I/O) dominates, not when CPU-bound work dominates (use parallelism there).

---

## 2. Concurrency vs. Parallelism

These terms are related but distinct.

| Aspect | Concurrency | Parallelism |
|--------|-------------|-------------|
| Definition | Dealing with many things at once (structure) | Doing many things at once (execution) |
| Core idea | Interleaving tasks | Simultaneous execution |
| Requirement | Can run on one core | Requires multiple cores |
| Analogy | One chef juggling multiple dishes | Two chefs cooking separate dishes |
| Backend use | Handling many connections | CPU-heavy tasks (compression, ML) |

```
Concurrency (one core):    A → B → A → C → B → D  (interleaved)
Parallelism (two cores):   A ─── C ─────── (core 1)
                            B ─── D ─────── (core 2)
```

> **Key insight:** Concurrency is about structure and responsiveness; parallelism is about throughput for CPU-bound work. A concurrent program may or may not be parallel.

---

## 3. Threads and Processes

### Process

A process is an instance of a program with its own memory space. Processes are isolated but expensive to create and communicate with (IPC needed).

### Thread

A thread is a unit of execution within a process. Threads share the process memory, making communication fast but sharing dangerous (race conditions).

| | Process | Thread |
|---|---------|--------|
| Memory | Separate | Shared within process |
| Creation cost | High | Low |
| Communication | IPC (sockets, pipes) | Direct (shared memory) |
| Isolation | Strong (crash isolation) | Weak (one thread can corrupt all) |
| GIL (Python) | Not affected | Affected (CPython) |

### Multithreading model

```
Process
├── Thread 1 ─────────────► handles request A
├── Thread 2 ─────────────► handles request B
├── Thread 3 ─────────────► handles request C
└── Shared heap            ◄── race conditions possible here
```

> **Rule:** Threads are great for I/O concurrency but dangerous with shared mutable state. Prefer message passing or immutable data where possible.

---

## 4. The Event Loop

The event loop is a single-threaded concurrency model: one thread processes an event queue, executing callbacks to completion. Non-blocking I/O lets the loop continue while waiting for the OS.

```
Event Loop:
┌─────────────┐      ┌─────────────┐
│   Queue     │───►  │  Execute    │
│ (callbacks) │      │  one task   │
└─────────────┘      └──────┬──────┘
                            │
                            ▼
                    ┌──────────────┐
                    │   Wait I/O   │◄─── non-blocking; loop continues
                    │ (DB, net)    │
                    └──────────────┘
```

### Characteristics

- One call stack: no true parallelism for CPU work.
- Blocking the loop (long computation) freezes all requests.
- Excellent for I/O-heavy servers (thousands of idle connections cheaply).
- Used by Node.js, Python asyncio, browser JS.

### Event loop example (Node.js conceptually)

```javascript
// Non-blocking: loop continues while reading file
fs.readFile('large.json', (err, data) => {
  console.log('done');  // callback runs later in the loop
});
console.log('this prints first');

// Blocking (BAD): loop stops until this finishes
const result = heavyComputation();  // no other request runs meanwhile
```

---

## 5. Async/Await

**Async/await** is syntactic sugar over promises/futures that lets asynchronous code read like synchronous code without blocking the thread/event loop.

### Example (JavaScript)

```javascript
// Sequential-looking, but non-blocking
async function getOrderWithUser(orderId) {
  const order = await db.getOrder(orderId);   // yields to event loop
  const user = await db.getUser(order.userId); // yields again
  return { order, user };
}

// Runs concurrently: both start at once, then await
async function getDashboard() {
  const [orders, users] = await Promise.all([
    db.getOrders(),
    db.getUsers()
  ]);
  return { orders, users };
}
```

### Example (Python)

```python
async def get_order_with_user(order_id):
    order = await db.get_order(order_id)   # yields to event loop
    user = await db.get_user(order.user_id)
    return {"order": order, "user": user}

async def get_dashboard():
    orders, users = await asyncio.gather(
        db.get_orders(),
        db.get_users()
    )
    return {"orders": orders, "users": users}
```

### Rules of async/await

- An `async` function returns a promise/future; `await` suspends only that function, not the whole thread (in single-threaded loops) or yields the thread (in thread pools).
- Don't mix sync blocking calls inside async functions (blocks the loop).
- `Promise.all` / `asyncio.gather` run tasks concurrently; `await` in a loop runs sequentially.
- Error handling: use `try/catch` (JS) or `try/except` (Python) around awaits.

---

## 6. Shared State and Race Conditions

A **race condition** occurs when the outcome depends on the timing of uncontrollable events (thread scheduling, message arrival).

### Classic example: lost update

```
Thread A: read balance = 100
Thread B: read balance = 100
Thread A: write balance = 150
Thread B: write balance = 120   ← A's update lost
```

### Data race definition

A data race occurs when:
1. Two threads access the same memory location,
2. At least one is a write,
3. No synchronization (lock, atomic) orders them.

### Consequences

- Corrupted data, lost updates, inconsistent reads.
- Non-deterministic bugs that appear only in production under load.
- Security issues (time-of-check to time-of-use, TOCTOU).

### Prevention

- Avoid shared mutable state (use message passing, immutable data).
- Protect shared state with locks, atomics, or compare-and-swap.
- Keep critical sections small.
- Use databases with transactions for cross-request consistency.

---

## 7. Locks and Synchronization

### Mutex (mutual exclusion)

A mutex allows only one thread to hold a lock at a time, protecting a critical section.

```
Thread A: lock(mutex) → critical section → unlock(mutex)
Thread B: lock(mutex) → waits until A unlocks → critical section → unlock(mutex)
```

### Lock types

| Type | Behavior | Use |
|------|----------|-----|
| **Mutex** | Exclusive access | Protect shared data |
| **Read-write lock** | Multiple readers or one writer | Read-heavy data |
| **Semaphore** | Up to N concurrent | Limit concurrency (connection pool) |
| **Atomic** | Lock-free primitive | Counters, flags |
| **Monitor** | Object with built-in lock | Java `synchronized` |

### Example (Go)

```go
var mu sync.Mutex
var balance int

func deposit(amount int) {
    mu.Lock()
    defer mu.Unlock()
    balance += amount
}
```

### Example (Java)

```java
synchronized (this) {
    balance += amount;
}
```

### Lock best practices

- Always acquire locks in a consistent global order to avoid deadlocks.
- Hold locks for the shortest time possible.
- Don't call external services (HTTP, DB) while holding a local lock.
- Prefer higher-level abstractions (atomic types, concurrent collections) over raw locks.

---

## 8. Deadlocks and Livelocks

### Deadlock

Two or more threads wait forever for each other to release locks.

```
Thread A: holds lock 1, wants lock 2
Thread B: holds lock 2, wants lock 1
→ Neither proceeds
```

### Deadlock prevention

- Consistent lock ordering (always lock A before B).
- Lock timeouts (try-lock with timeout).
- Avoid nested locks.
- Use deadlock detection (some databases/OSes).

### Livelock

Threads keep changing state in response to each other without making progress (like two people stepping aside repeatedly in a hallway).

### Example prevention (lock ordering)

```go
// Always lock accounts in order of ID
func transfer(from, to *Account, amount int) {
    first, second = from, to
    if from.ID > to.ID { first, second = to, from }
    mu(first).Lock(); defer mu(first).Unlock()
    mu(second).Lock(); defer mu(second).Unlock()
    // perform transfer
}
```

---

## 9. Thread Pools and Worker Models

### Thread pool

A fixed set of worker threads that pull tasks from a queue. Reuses threads (no creation/destruction overhead) and bounds concurrency.

```
Task Queue: [T1][T2][T3][T4][T5]
Workers:    [W1][W2][W3]  → each pulls next task
```

### Sizing thread pools

| Workload | Guidance |
|----------|----------|
| I/O-bound | More threads than cores (waiting on DB/network) |
| CPU-bound | About number of cores (more = context switch overhead) |
| Mixed | Profile and tune |

### Common thread pool problems

- **Too small:** requests queue up, latency rises.
- **Too large:** context switching, memory, DB connection exhaustion.
- **Unbounded queue:** OOM under load.
- **Blocking a pool thread:** reduces effective pool size.

> **Rule:** Size pools to your bottleneck (CPU, memory, DB connections). Monitor queue depth and reject with 503/backpressure when full.

---

## 10. Backpressure

**Backpressure** is the mechanism by which a downstream component signals upstream to slow down when it cannot keep up, preventing unbounded queueing and memory exhaustion.

### Without backpressure

```
Producer (fast) ───► [unbounded queue] ───► Consumer (slow)
                    │ queue grows forever → OOM
```

### With backpressure

```
Producer ◄── backpressure ── Consumer
  slows down or rejects when consumer is overloaded
```

### Backpressure strategies

| Strategy | Behavior |
|----------|----------|
| **Blocking** | Producer blocks until consumer has capacity |
| **Drop** | Drop new requests (return 503/429) |
| **Drop oldest** | Remove oldest queued item, add newest |
| **Throttle** | Rate-limit the producer |

### Example: bounded channel (Go)

```go
ch := make(chan Job, 100)  // bounded channel

func producer() {
    for _, job := range jobs {
        select {
        case ch <- job:   // blocks if full → backpressure
        case <-ctx.Done():
            return
        }
    }
}
```

---

## 11. Message Passing and the Actor Model

Instead of sharing memory, actors communicate by sending messages. Each actor has private state and processes one message at a time (no locks needed).

```
Actor A ──message──► Mailbox B ──► Actor B processes one at a time
```

### Actor model principles

- Encapsulated state (no shared memory).
- Asynchronous message passing.
- One message processed at a time per actor (no race conditions on state).
- Location transparency (actors can be local or remote).

### Languages/frameworks

- **Erlang/Elixir:** BEAM VM, actors are processes.
- **Akka (Java/Scala):** actor system on the JVM.
- **Go:** channels and goroutines (CSP, similar spirit).
- **Python:** `multiprocessing`, `thespian`.

### When to use actors

- High concurrency with isolated state.
- Fault tolerance (supervision: restart failed actors).
- Distributed systems (actors across nodes).

> **Trade-off:** Message passing has serialization overhead and is harder to reason about for request-response flows than direct calls.

---

## 12. Async in Python

Python's `asyncio` is single-threaded event-loop concurrency.

### Example

```python
import asyncio
import aiohttp

async def fetch(session, url):
    async with session.get(url) as resp:
        return await resp.json()

async def main():
    async with aiohttp.ClientSession() as session:
        results = await asyncio.gather(
            fetch(session, 'https://api.example.com/a'),
            fetch(session, 'https://api.example.com/b'),
        )
        return results

asyncio.run(main())
```

### Python concurrency gotchas

- **GIL (Global Interpreter Lock):** CPython allows only one thread to execute Python bytecode at a time. Threads help for I/O; use `multiprocessing` for CPU-bound work.
- **Blocking calls in async:** `requests`, `time.sleep` block the loop. Use `aiohttp`, `asyncio.sleep`.
- **`asyncio.gather` vs sequential awaits:** `gather` runs concurrently; `await` in a `for` loop is sequential.

---

## 13. Async in Node.js

Node.js is single-threaded with an event loop and libuv for non-blocking I/O.

### Example

```javascript
const fs = require('fs').promises;

async function readMultiple(files) {
  const contents = await Promise.all(files.map(f => fs.readFile(f, 'utf8')));
  return contents;
}
```

### Node.js concurrency gotchas

- **Blocking the event loop:** `JSON.parse` on huge payloads, tight loops, sync `fs.readFileSync` freeze all requests.
- **Worker threads:** use `worker_threads` for CPU-bound work (image processing, crypto).
- **cluster module:** use multiple processes to use multiple cores.
- **Async local storage:** propagate request context (trace ID) across async calls.

---

## 14. Concurrency in Go

Go uses **goroutines** (lightweight threads) and **channels** (CSP model — Communicating Sequential Processes).

### Example

```go
package main

import (
    "fmt"
    "sync"
)

func worker(id int, jobs <-chan int, results chan<- int, wg *sync.WaitGroup) {
    defer wg.Done()
    for j := range jobs {
        results <- j * 2
    }
}

func main() {
    jobs := make(chan int, 5)
    results := make(chan int, 5)
    var wg sync.WaitGroup

    for w := 1; w <= 3; w++ {
        wg.Add(1)
        go worker(w, jobs, results, &wg)
    }

    for j := 1; j <= 5; j++ {
        jobs <- j
    }
    close(jobs)
    wg.Wait()
    close(results)
}
```

### Go concurrency strengths

- Goroutines are cheap (~2KB stack, grow/shrink).
- Channels enforce "do not communicate by sharing memory; share memory by communicating."
- `select` for multiplexing channels.
- `context` for cancellation and timeouts.

> **Go maxim:** "Do not communicate by sharing memory; instead, share memory by communicating."

---

## 15. Distributed Concurrency

Concurrency across machines introduces network partitions, partial failures, and clock skew.

### Challenges

| Challenge | Description |
|-----------|-------------|
| **Partial failure** | One service down while others up |
| **Clock skew** | Nodes' clocks differ; don't rely on wall-clock ordering |
| **Message loss/duplication** | Network loses or duplicates messages |
| **Split brain** | Two nodes think they're the leader |

### Patterns

- **Idempotent consumers:** handle duplicate messages safely.
- **Distributed locks:** Redis Redlock, database `SELECT ... FOR UPDATE`, ZooKeeper/etcd leases (use sparingly).
- **Sagas/orchestration:** coordinate distributed transactions with compensating actions.
- **Vector clocks / version vectors:** track causality across nodes.
- **Consensus algorithms:** Raft, Paxos (etcd, Consul, Kafka KRaft).

> **Rule:** Prefer asynchronous messaging and eventual consistency over distributed locking. Distributed locks are a bottleneck and single point of failure.

---

## 16. Testing Concurrent Code

Concurrency bugs are non-deterministic and hard to reproduce.

### Testing strategies

| Technique | Purpose |
|-----------|---------|
| **Stress test** | Run with high concurrency to surface races |
| **Race detector** | Go `-race`, ThreadSanitizer (C/C++), JS race tools |
| **Deterministic testing** | Control thread scheduling (fuzzing, chaos) |
| **Contract tests** | Verify invariants after concurrent operations |
| **Fault injection** | Inject delays, failures to expose races |

### Example: Go race detector

```bash
go test -race ./...
```

### Testing best practices

- Run tests repeatedly (`-count=100`) to catch flaky races.
- Avoid `sleep` for synchronization; use channels/wait groups.
- Test with many goroutines/threads, not just two.
- Inject random delays to vary scheduling.
- Verify invariants after concurrent writes (e.g., final balance == sum of deposits).

---

## 17. Performance and Scaling

### Concurrency performance model

```
Throughput = concurrency × (1 / response time)   (Little's Law)
```

Adding concurrency helps until you hit a bottleneck (CPU, memory, DB connections, network).

### Scaling approaches

| Approach | When |
|----------|------|
| **Vertical scaling** | Bigger machine (CPU, RAM) — simple, limited |
| **Horizontal scaling** | More instances behind load balancer — stateless services |
| **Sharding** | Partition data by key — databases, queues |
| **Read replicas** | Offload reads from primary — read-heavy workloads |
| **Async offloading** | Move slow work to background jobs — request latency |

### When concurrency hurts

- Lock contention (too many threads on one lock).
- Context switching (too many threads for cores).
- Connection pool exhaustion (DB cannot handle concurrent connections).
- Memory growth (each goroutine/thread has a stack).

> Monitor queue depth, latency percentiles, and error rates while increasing concurrency. Find the saturation point.

---

## 18. Practical Examples

### 18.1 Concurrent HTTP fetching (Python asyncio + aiohttp)

```python
import asyncio, aiohttp, time

async def fetch(session, url):
    async with session.get(url) as resp:
        return await resp.text()

async def main(urls):
    async with aiohttp.ClientSession() as session:
        results = await asyncio.gather(*[fetch(session, u) for u in urls])
        return results

if __name__ == '__main__':
    urls = [f'https://api.example.com/item/{i}' for i in range(20)]
    start = time.time()
    results = asyncio.run(main(urls))
    print(f'Fetched {len(results)} in {time.time()-start:.2f}s')
```

### 18.2 Rate-limited worker pool (Go)

```go
func worker(jobs <-chan int, results chan<- int, sem chan struct{}, wg *sync.WaitGroup) {
    defer wg.Done()
    for j := range jobs {
        sem <- struct{}{}          // acquire slot
        results <- j * 2
        <-sem                      // release slot
    }
}

func main() {
    jobs := make(chan int, 20)
    results := make(chan int, 20)
    sem := make(chan struct{}, 5)  // max 5 concurrent
    var wg sync.WaitGroup

    for i := 0; i < 5; i++ {
        wg.Add(1)
        go worker(jobs, results, sem, &wg)
    }
    for j := 1; j <= 20; j++ { jobs <- j }
    close(jobs)
    wg.Wait()
    close(results)
}
```

### 18.3 Node.js worker thread for CPU work

```javascript
const { Worker, isMainThread, parentPort } = require('worker_threads');

if (isMainThread) {
  const worker = new Worker(__filename);
  worker.on('message', (result) => console.log('Result:', result));
  worker.postMessage({ data: largePayload });
} else {
  parentPort.on('message', ({ data }) => {
    const result = heavyComputation(data);  // doesn't block event loop
    parentPort.postMessage(result);
  });
}
```

### 18.4 Race condition demo and fix (Python)

```python
# Vulnerable: lost update
balance = 0
def unsafe_deposit(amount):
    global balance
    tmp = balance
    tmp += amount
    balance = tmp

# Fixed with threading.Lock
import threading
lock = threading.Lock()
def safe_deposit(amount):
    global balance
    with lock:
        tmp = balance
        tmp += amount
        balance = tmp
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is concurrency?**
**A:** Concurrency is the ability of a program to manage multiple tasks that make progress over overlapping time periods, by interleaving their execution.

---

**Q2. What is the difference between concurrency and parallelism?**
**A:** Concurrency is about structure (dealing with many things at once); parallelism is about simultaneous execution (doing many things at once, requiring multiple cores).

---

**Q3. What is an event loop?**
**A:** An event loop is a single-threaded execution model that processes callbacks from a queue, using non-blocking I/O so the thread isn't idle while waiting.

---

**Q4. What is async/await?**
**A:** Async/await is syntax that lets asynchronous code look sequential while remaining non-blocking: `await` suspends the current function without blocking the whole thread/event loop.

---

**Q5. What is a race condition?**
**A:** A race condition occurs when the program's outcome depends on the relative timing of events (e.g., two threads updating the same variable), causing non-deterministic bugs.

---

**Q6. What is a mutex?**
**A:** A mutex (mutual exclusion) is a lock that allows only one thread to enter a critical section at a time, protecting shared data.

---

**Q7. What is a deadlock?**
**A:** A deadlock is when two or more threads wait forever for each other to release locks, so none can proceed.

---

**Q8. What is a thread pool?**
**A:** A thread pool is a fixed set of reusable worker threads that pull tasks from a queue, bounding concurrency and avoiding per-task thread creation overhead.

---

**Q9. What is backpressure?**
**A:** Backpressure is when a downstream component signals upstream to slow down because it cannot keep up, preventing unbounded queues and memory exhaustion.

---

**Q10. What is the actor model?**
**A:** The actor model is a concurrency model where isolated actors communicate via asynchronous messages, each processing one message at a time, avoiding shared-state races.

---

**Q11. What is a goroutine?**
**A:** A goroutine is a lightweight thread managed by the Go runtime, cheap to create and scheduled across OS threads.

---

**Q12. What is the GIL?**
**A:** The GIL (Global Interpreter Lock) in CPython allows only one thread to execute Python bytecode at a time, limiting CPU parallelism in threads (use multiprocessing for CPU work).

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between a process and a thread?**
**A:** A process has its own memory space (isolated, expensive to create). Threads share memory within a process (fast communication, but shared-state races).

---

**Q14. What is a data race?**
**A:** A data race occurs when two threads access the same memory, at least one writes, and there is no synchronization ordering the accesses.

---

**Q15. What is a read-write lock?**
**A:** A read-write lock allows multiple concurrent readers or one exclusive writer, improving concurrency for read-heavy data.

---

**Q16. What is a semaphore?**
**A:** A semaphore allows up to N concurrent accesses to a resource, useful for limiting concurrency (e.g., connection pool size).

---

**Q17. What is a livelock?**
**A:** A livelock is when threads keep reacting to each other without making progress (like two people repeatedly stepping aside for each other).

---

**Q18. What is lock ordering?**
**A:** Lock ordering is acquiring locks in a consistent global order to prevent deadlocks.

---

**Q19. What is CSP?**
**A:** CSP (Communicating Sequential Processes) is a concurrency model where processes communicate via channels rather than shared memory (used by Go).

---

**Q20. What is a channel in Go?**
**A:** A channel is a typed conduit for sending values between goroutines, used for synchronization and communication without explicit locks.

---

**Q21. What is context in Go?**
**A:** Go's `context` carries deadlines, cancellation signals, and request-scoped values across API boundaries and goroutines.

---

**Q22. What is asyncio.gather vs sequential awaits?**
**A:** `asyncio.gather` runs awaitables concurrently; `await`ing inside a loop runs them one at a time.

---

**Q23. What is worker thread in Node.js?**
**A:** `worker_threads` lets Node.js run JavaScript in separate OS threads, useful for CPU-bound work without blocking the event loop.

---

**Q24. What is context switching?**
**A:** Context switching is the OS saving one thread's state and restoring another's; excessive switching (too many threads) hurts performance.

---

**Q25. What is a bounded channel?**
**A:** A bounded channel has fixed capacity; sending blocks when full, providing natural backpressure.

---

**Q26. What is an atomic operation?**
**A:** An atomic operation completes indivisibly (e.g., atomic increment) without needing locks, safe for simple counters.

---

**Q27. What is a monitor?**
**A:** A monitor is an object that encapsulates shared state and a lock, ensuring only one thread executes its methods at a time (Java `synchronized`).

---

**Q28. What is a critical section?**
**A:** A critical section is code that accesses shared resources and must be executed by only one thread at a time.

---

**Q29. What is thread starvation?**
**A:** Thread starvation occurs when a thread is perpetually denied access to resources (e.g., never acquires a lock because others always grab it first).

---

**Q30. What is a future/promise?**
**A:** A future/promise represents a value that will be available eventually; `await` waits for it without blocking.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you detect data races?**
**A:** Use dynamic race detectors (Go `-race`, ThreadSanitizer for C/C++), stress-test with repeated runs, and code-review shared-memory access for missing synchronization.

---

**Q32. What is the happens-before relationship?**
**A:** Happens-before defines visibility: if action A happens-before B, then A's effects are visible to B. Established by program order, locks, volatiles, channel sends/receives.

---

**Q33. What is linearizability?**
**A:** Linearizability is a strong consistency guarantee: each operation appears to take effect instantaneously at some point between its invocation and response.

---

**Q34. What is a compare-and-swap (CAS) operation?**
**A:** CAS atomically updates a memory location only if it matches an expected value, used for lock-free algorithms and optimistic concurrency.

---

**Q35. What is the ABA problem?**
**A:** The ABA problem occurs in lock-free algorithms when a value changes from A to B and back to A, making a CAS appear to succeed when the state actually changed twice.

---

**Q36. What is work stealing?**
**A:** Work stealing is a scheduler where idle threads take tasks from busy threads' queues, balancing load automatically (Go scheduler, ForkJoinPool).

---

**Q37. What is green thread vs. OS thread?**
**A:** Green threads are scheduled by a runtime/library (goroutines, Erlang processes) and are cheaper; OS threads are scheduled by the kernel and more expensive.

---

**Q38. How does Go's scheduler work?**
**A:** Go uses an M:N scheduler: M goroutines multiplexed onto N OS threads, with work stealing and preemption, handled by the runtime (G, M, P model).

---

**Q39. What is structured concurrency?**
**A:** Structured concurrency ties the lifetime of concurrent tasks to a scope (e.g., `asyncio.TaskGroup`, Go `errgroup`), ensuring all tasks complete or cancel together and errors propagate.

---

**Q40. What is virtual thread (Project Loom, Java)?**
**A:** Virtual threads are lightweight, JVM-managed threads that let you write blocking-style code with near-thread-per-request concurrency, improving throughput for I/O-heavy servers.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your Node.js API slows to a crawl under load, even though CPU is low. What's likely wrong and how do you fix it?**
**A:**
1. Check the event loop lag — likely a blocking call (sync `fs`, huge `JSON.parse`, tight loop) freezes the loop.
2. Profile with `--prof` or clinic.js to find the blocking code.
3. Replace sync I/O with async versions (`fs.promises`, streams).
4. Move CPU-heavy work to `worker_threads` or a separate service.
5. Add load shedding (reject at 503 when loop lag exceeds threshold).
6. Re-test under load; confirm event loop stays responsive.

---

**Q42. Two goroutines deadlock in Go, and the program panics with "fatal error: all goroutines are asleep - deadlock!". How do you debug?**
**A:**
1. Add `panic` stack traces; Go prints all goroutine stacks on deadlock.
2. Identify which channels each goroutine is waiting on.
3. Check for a channel send with no receiver, or a `close` on a channel still being read.
4. Ensure every `wg.Add(1)` has a matching `wg.Done()` and `wg.Wait()` is called after all workers started.
5. Use `select` with `default` or timeouts to avoid indefinite blocking.
6. Restructure so locks/channels are acquired in a consistent order.

---

**Q43. A Python async service processes a burst of 10,000 requests, but only 50 run at once. How do you bound concurrency?**
**A:**
1. Use an `asyncio.Semaphore(50)` to limit concurrent workers.
2. Acquire the semaphore before each request, release after.
3. Alternatively, use a bounded queue with a fixed pool of workers.
4. Tune 50 based on downstream (DB/API) capacity, not just local CPU.
5. Monitor queue wait time and reject with backpressure when saturated.

---

**Q44. A distributed system processes the same message twice due to retries, causing duplicate charges. How do you fix it?**
**A:**
1. Make the consumer idempotent: deduplicate by message ID in a database table.
2. Check `processed_messages` before processing; insert in the same transaction as the charge.
3. Only ACK/commit after the transaction commits.
4. Use the payment provider's idempotency key too.
5. Set a TTL on dedup records to bound table growth.

---

**Q45. Your thread pool is saturated and requests queue for minutes. How do you fix it without just adding threads?**
**A:**
1. Identify the bottleneck: DB connections, external API latency, or CPU.
2. Add timeouts so blocked threads return instead of queueing forever.
3. Implement backpressure: reject new requests with 503 when the queue is full.
4. Offload slow work to background jobs (message queue) instead of inline.
5. Profile to reduce per-request work (fewer DB queries, caching).
6. Add threads only after confirming CPU isn't the bottleneck.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **Concurrency** | Managing multiple tasks that progress over overlapping time. |
| **Parallelism** | Simultaneous execution of multiple tasks (requires multiple cores). |
| **Event loop** | Single-threaded model processing callbacks from a queue. |
| **Async/await** | Syntax for non-blocking asynchronous code. |
| **Race condition** | Outcome depends on timing of uncontrollable events. |
| **Mutex** | Lock allowing one thread in a critical section at a time. |
| **Deadlock** | Threads waiting forever for each other's locks. |
| **Thread pool** | Fixed workers pulling from a task queue. |
| **Backpressure** | Downstream signals upstream to slow down. |
| **Actor** | Isolated entity communicating via messages, one at a time. |
| **Goroutine** | Go's lightweight user-space thread. |
| **Channel** | Go's typed conduit for goroutine communication. |
| **GIL** | CPython's Global Interpreter Lock (one thread at a time). |
| **Future/Promise** | A value to be delivered eventually. |
| **Race detector** | Tool detecting data races at runtime. |
| **Work stealing** | Idle threads take tasks from busy queues. |
| **Structured concurrency** | Task lifetimes tied to a scope with error propagation. |

---

## 21. Further Reading

- *Concurrency in Go* — Katherine Cox-Buday
- *Java Concurrency in Practice* — Brian Goetz et al.
- *Designing Data-Intensive Applications* — Martin Kleppmann (chapters on batch vs. stream, distributed systems)
- *Programming Erlang* — Joe Armstrong (actor model)
- [Go Concurrency Blog](https://go.dev/blog/) (race detector, channels, context)
- [Node.js Guides — Event Loop](https://nodejs.org/en/docs/guides/event-loop-timers-and-nexttick/)
- [Python asyncio Documentation](https://docs.python.org/3/library/asyncio.html)
- [C10K Problem](https://www.kegel.com/c10k.html) (handling 10,000 concurrent connections)
- [Little's Law](https://en.wikipedia.org/wiki/Little%27s_law) (concurrency = arrival rate × response time)

---

### ✅ Summary

> **Concurrency & async programming** let backend services handle many requests without blocking on I/O. Concurrency (structure) differs from parallelism (simultaneous execution); choose the model (event loop, threads, goroutines, actors) to fit the workload. Shared mutable state is the enemy — use locks sparingly, prefer message passing and immutability, and prevent races, deadlocks, and livelocks with consistent ordering, timeouts, and bounded queues. Apply backpressure so overload degrades gracefully instead of OOMing. Test with race detectors and stress runs, size pools to your bottleneck, and monitor latency and queue depth under load. In distributed systems, favor idempotent message processing over distributed locks.

*End of document.*
