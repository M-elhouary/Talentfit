---
title: Backend Testing
topic: backend-testing
role: backend
license_note: Original engineering handbook material.
---

# Backend Testing — A Complete Guide

> **Author's note:** This document is a self-contained reference on testing backend systems for backend engineers and QA engineers. It covers the test pyramid, unit testing, integration testing, contract testing, end-to-end testing, test doubles, database testing, API testing, performance/load testing, chaos engineering, test data management, CI integration, flaky tests, and test strategy. It assumes familiarity with backend development (HTTP, databases, APIs) but goes deep enough to be useful for designing and operating a reliable test suite. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Backend Testing](#1-introduction-to-backend-testing)
2. [The Test Pyramid](#2-the-test-pyramid)
3. [Unit Testing](#3-unit-testing)
4. [Test Doubles: Mocks, Stubs, Fakes, Spies](#4-test-doubles-mocks-stubs-fakes-spies)
5. [Integration Testing](#5-integration-testing)
6. [Contract Testing](#6-contract-testing)
7. [End-to-End Testing](#7-end-to-end-testing)
8. [API Testing](#8-api-testing)
9. [Database Testing](#9-database-testing)
10. [Test Data Management](#10-test-data-management)
11. [Performance and Load Testing](#11-performance-and-load-testing)
12. [Chaos Engineering and Resilience Testing](#12-chaos-engineering-and-resilience-testing)
13. [Test Organization and Naming](#13-test-organization-and-naming)
14. [CI/CD Integration](#14-ci-cd-integration)
15. [Flaky Tests](#15-flaky-tests)
16. [Coverage and Metrics](#16-coverage-and-metrics)
17. [Test Strategy and Planning](#17-test-strategy-and-planning)
18. [Practical Examples](#18-practical-examples)
19. [Questions & Answers](#19-questions--answers)
20. [Glossary](#20-glossary)
21. [Further Reading](#21-further-reading)

---

## 1. Introduction to Backend Testing

**Backend testing** verifies that server-side logic, APIs, databases, message queues, and background jobs work correctly, reliably, and securely. Unlike frontend testing, backend testing has no UI — it focuses on HTTP contracts, data integrity, concurrency, and failure handling.

### Goals

| Goal | Description |
|------|-------------|
| **Correctness** | Business logic produces correct outputs for given inputs |
| **Reliability** | Services behave predictably under load and failure |
| **Regression protection** | Changes don't break existing behavior |
| **Confidence to deploy** | Teams can ship frequently without fear |
| **Documentation** | Tests serve as executable specification |

### Why backend testing differs

- No DOM or browser; tests drive HTTP, DB, message queues directly.
- State persists across tests (databases, queues) — test isolation is harder.
- Concurrency and distributed failures are real concerns.
- Tests often need external services (DB, Redis, Kafka) — use Testcontainers or embedded versions.

> **Principle:** Tests should be fast, deterministic, isolated, and maintainable. A slow or flaky test suite becomes ignored and useless.

---

## 2. The Test Pyramid

The test pyramid guides how to distribute testing effort across levels.

```
        /\
       /  \      E2E (few, slow, brittle)
      /    \
     /      \   Integration (moderate)
    /________\
   Unit       (many, fast, reliable)
```

| Level | Scope | Speed | Cost | Quantity |
|-------|-------|-------|------|----------|
| **Unit** | Single function/class | Fast (<100ms) | Low | Many |
| **Integration** | Components + DB/external | Moderate | Medium | Some |
| **Contract** | API request/response match spec | Moderate | Medium | Some |
| **E2E** | Full user flow across services | Slow | High | Few |

### Guideline ratios (approximate)

- **70% unit tests**
- **20% integration tests**
- **10% E2E/contract tests**

> The pyramid isn't a law. Shift based on your system: a heavily API-driven backend may have more integration/contract tests; a logic-heavy backend more unit tests.

---

## 3. Unit Testing

Unit tests verify a single unit of work (function, method, class) in isolation, with dependencies replaced by test doubles.

### Characteristics

- Fast (run in milliseconds).
- No database, network, or filesystem (use mocks/fakes).
- One assertion per test ideally.
- Deterministic (same result every time).

### Example (Node.js/Jest)

```javascript
// service.js
class DiscountService {
  constructor(repository) {
    this.repository = repository;
  }

  async getDiscount(userId) {
    const user = await this.repository.findById(userId);
    if (user.isVip) return 0.2;
    if (user.orderCount > 10) return 0.1;
    return 0;
  }
}

module.exports = DiscountService;
```

```javascript
// service.test.js
const DiscountService = require('./service');

test('returns 20% discount for VIP users', async () => {
  const repository = {
    findById: jest.fn().mockResolvedValue({ isVip: true, orderCount: 0 })
  };
  const service = new DiscountService(repository);

  const result = await service.getDiscount('user-1');

  expect(result).toBe(0.2);
  expect(repository.findById).toHaveBeenCalledWith('user-1');
});

test('returns 0% for regular users with few orders', async () => {
  const repository = {
    findById: jest.fn().mockResolvedValue({ isVip: false, orderCount: 2 })
  };
  const service = new DiscountService(repository);

  expect(await service.getDiscount('user-2')).toBe(0);
});
```

### Example (Python/pytest)

```python
# service.py
class DiscountService:
    def __init__(self, repository):
        self.repository = repository

    def get_discount(self, user_id):
        user = self.repository.find_by_id(user_id)
        if user.is_vip:
            return 0.2
        if user.order_count > 10:
            return 0.1
        return 0

# test_service.py
from unittest.mock import Mock
from service import DiscountService

def test_vip_discount():
    repo = Mock()
    repo.find_by_id.return_value = Mock(is_vip=True, order_count=0)
    service = DiscountService(repo)
    assert service.get_discount("user-1") == 0.2
    repo.find_by_id.assert_called_once_with("user-1")
```

### Unit testing best practices

- Arrange-Act-Assert (AAA) structure.
- Test behavior, not implementation (don't assert on private methods).
- Keep tests independent (no shared state).
- Name tests descriptively (`should_return_20_percent_for_vip_users`).

---

## 4. Test Doubles: Mocks, Stubs, Fakes, Spies

Test doubles replace real dependencies in tests.

| Double | Description | Example |
|--------|-------------|---------|
| **Dummy** | Passed but never used | Null logger parameter |
| **Stub** | Returns canned answers | `mockResolvedValue({...})` |
| **Spy** | Records how it was called | `toHaveBeenCalledWith()` |
| **Mock** | Stub + expectations (fails if not called as expected) | `mock.calls` assertions |
| **Fake** | Working but simplified implementation | In-memory database instead of PostgreSQL |

### When to use each

- **Stub:** Dependency returns data the unit under test needs.
- **Spy:** Verify the unit called a dependency correctly (e.g., email sent).
- **Fake:** Integration-like speed with test control (in-memory DB).
- **Mock:** Strict interaction testing (use sparingly — couples tests to implementation).

> **Caveat:** Over-mocking makes tests brittle (they break when internals change). Prefer fakes for slow dependencies (databases) and stubs for simple ones.

---

## 5. Integration Testing

Integration tests verify that multiple components work together — e.g., an HTTP handler with a real database, or a service with a message queue.

### What integration tests cover

- HTTP endpoint → service → database round trip.
- Database migrations and schema.
- Message production and consumption.
- Cache invalidation behavior.
- Third-party client integration (with sandbox or stub server).

### Example (Node.js/Supertest + real DB via Testcontainers)

```javascript
const request = require('supertest');
const { app } = require('./app');
const { Pool } = require('pg');

let pool;

beforeAll(async () => {
  pool = new Pool({ connectionString: process.env.TEST_DATABASE_URL });
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email VARCHAR(255) UNIQUE NOT NULL
    )
  `);
});

afterAll(async () => {
  await pool.query('DROP TABLE users');
  await pool.end();
});

beforeEach(async () => {
  await pool.query('TRUNCATE users RESTART IDENTITY');
});

test('POST /users creates a user and returns 201', async () => {
  const res = await request(app)
    .post('/users')
    .send({ email: 'alice@example.com' })
    .expect(201);

  expect(res.body.id).toBeDefined();
  expect(res.body.email).toBe('alice@example.com');

  // Verify in DB
  const { rows } = await pool.query('SELECT * FROM users WHERE id=$1', [res.body.id]);
  expect(rows[0].email).toBe('alice@example.com');
});
```

### Testcontainers example (spinning real PostgreSQL)

```javascript
const { GenericContainer } = require('testcontainers');

let container;
beforeAll(async () => {
  container = await new GenericContainer('postgres:15')
    .withEnvironment({ POSTGRES_PASSWORD: 'postgres', POSTGRES_DB: 'testdb' })
    .withExposedPorts(5432)
    .start();
  process.env.TEST_DATABASE_URL = `postgres://postgres:postgres@localhost:${container.getMappedPort(5432)}/testdb`;
});

afterAll(async () => {
  await container.stop();
});
```

### Integration testing best practices

- Use real databases (Testcontainers) or embedded databases, not mocks — catch schema and SQL issues.
- Reset state between tests (transactions rolled back, or TRUNCATE).
- Don't call other services' real endpoints (use stub servers or test doubles).
- Test failure paths (DB down, constraint violation, duplicate key).

---

## 6. Contract Testing

**Contract testing** verifies that two services (consumer and provider) agree on the API contract, without deploying both.

### Why contract testing

Integration tests require both services running. Contract tests let each side verify independently:
- Consumer: "I send this request and expect this response."
- Provider: "I accept this request and return this response."

### Pact (consumer-driven contracts)

```
Consumer test (Pact):
  Given state "user 123 exists"
  Upon receiving GET /users/123
  With headers { Accept: "application/json" }
  Will respond with 200 and body { id: 123, name: "Alice" }
  → Generates a pact file

Provider verification:
  Replays pact file against real provider
  → Confirms provider honors the contract
```

### Benefits

- Catch breaking changes before deployment.
- Decoupled: consumer and provider teams test independently.
- Faster than full integration environments.

> **Tools:** Pact (multiple languages), Spring Cloud Contract, Schemathesis (OpenAPI-based).

---

## 7. End-to-End Testing

E2E tests verify a complete flow across multiple services, mimicking real user behavior.

```
Client ──register──► API ──create user──► DB
                        │
                        └──publish──► Broker ──► Email service ──► Email sent
```

### Characteristics

- Slow (seconds to minutes).
- Brittle (many moving parts).
- High confidence (tests real production-like flows).

### Example (pseudo-code)

```javascript
test('user can register and receive welcome email', async () => {
  // 1. Call API
  const res = await request(api).post('/auth/register').send(userData);
  expect(res.status).toBe(201);

  // 2. Verify user in DB
  const user = await db.users.findByEmail(userData.email);
  expect(user).toBeDefined();

  // 3. Verify email was sent (check email service stub)
  const emails = await emailStub.getEmails();
  expect(emails[0].to).toBe(userData.email);
  expect(emails[0].subject).toContain('Welcome');
});
```

### E2E best practices

- Keep E2E tests few (critical happy paths only).
- Use stable selectors (data-testid), not UI classes.
- Don't test every edge case at E2E level (that's what unit/integration are for).
- Run in CI before deploy to production-like environments.

---

## 8. API Testing

API testing verifies HTTP contracts: status codes, headers, request validation, response shapes, authentication, and error handling.

### What to test per endpoint

| Scenario | Example |
|----------|---------|
| Happy path | `POST /orders` with valid body → 201 + order |
| Missing required field | `POST /orders` without `items` → 422 |
| Invalid type | `POST /orders` with `total: "abc"` → 400 |
| Unauthorized | No token → 401 |
| Forbidden | User without role → 403 |
| Not found | `GET /orders/99999` → 404 |
| Conflict | Duplicate unique field → 409 |
| Rate limited | Too many requests → 429 |
| Idempotency | Same idempotency key twice → same result |

### Example (Python/requests)

```python
import requests

BASE = "http://localhost:8080"

def test_create_order():
    res = requests.post(f"{BASE}/v1/orders", json={"customer_id": 1, "items": ["sku-1"]})
    assert res.status_code == 201
    assert "id" in res.json()
    assert res.headers["location"].startswith("/v1/orders/")

def test_create_order_missing_items():
    res = requests.post(f"{BASE}/v1/orders", json={"customer_id": 1})
    assert res.status_code == 422
    assert res.json()["error"]["code"] == "validation_failed"
```

### API testing tools

- **REST:** Postman, Insomnia, curl, HTTPie, Supertest, requests.
- **Schema validation:** Schemathesis (generates tests from OpenAPI), Dredge.
- **Load:** k6, Locust, JMeter (covered in Section 11).

---

## 9. Database Testing

Database tests verify schema, migrations, queries, constraints, and transactions.

### Types of database tests

| Type | Purpose |
|------|---------|
| **Schema test** | Tables, columns, indexes, constraints exist |
| **Migration test** | Migrations apply and roll back cleanly |
| **Query test** | SQL returns expected results, uses indexes (EXPLAIN) |
| **Constraint test** | Unique, check, foreign key violations rejected |
| **Transaction test** | Rollback on failure, atomicity |
| **Performance test** | Slow queries identified (EXPLAIN ANALYZE) |

### Example: testing a migration rollback

```javascript
test('migration adds email index and can roll back', async () => {
  await pool.query('CREATE INDEX idx_users_email ON users(email)');
  const { rows } = await pool.query("SELECT indexname FROM pg_indexes WHERE tablename='users'");
  expect(rows.map(r => r.indexname)).toContain('idx_users_email');

  await pool.query('DROP INDEX idx_users_email');
  const { rows: after } = await pool.query("SELECT indexname FROM pg_indexes WHERE tablename='users'");
  expect(after.map(r => r.indexname)).not.toContain('idx_users_email');
});
```

### Database testing best practices

- Test against the same database engine as production (PostgreSQL vs SQLite differ).
- Use transactions to roll back changes after each test (fast isolation).
- Test constraints directly (try inserting a duplicate unique value → expect error).
- Verify indexes are actually used (EXPLAIN ANALYZE in CI for critical queries).
- Seed deterministic data; avoid random data that causes flaky tests.

---

## 10. Test Data Management

Tests need data, but data must be isolated and reproducible.

### Strategies

| Strategy | Description | Trade-off |
|----------|-------------|-----------|
| **Fixtures** | Static data files loaded before tests | Deterministic, but brittle as schema changes |
| **Factories** | Programmatically generate data (e.g., FactoryBot, Factory Boy) | Flexible, realistic |
| **Seeded DB** | Pre-load a known database snapshot | Realistic, but heavy and slow to reset |
| **API-created data** | Create data via API in test setup | Tests full path, but slow |
| **Ephemeral DB** | Spin up a fresh DB per test run (Testcontainers) | Best isolation, slower startup |

### Best practices

- **One logical dataset per test:** create only what the test needs.
- **Avoid shared mutable state:** parallel tests must not touch the same rows.
- **Clean up:** truncate tables or roll back transactions after each test.
- **Don't use production data** in tests (PII, secrets) — generate synthetic data.
- **Deterministic data:** fixed timestamps, IDs, values; avoid `Date.now()` or random numbers in assertions.

### Example: factory (JavaScript)

```javascript
function makeUser(overrides = {}) {
  return {
    id: 'user-' + Math.random().toString(36).slice(2),
    email: `user-${Date.now()}@example.com`,
    name: 'Test User',
    isVip: false,
    orderCount: 0,
    ...overrides
  };
}
```

> **Caveat:** Using `Date.now()` or random IDs in test data can cause collisions in parallel runs. Prefer UUIDs or sequence-based IDs.

---

## 11. Performance and Load Testing

Performance testing verifies the system meets latency and throughput requirements under load.

### Types

| Type | Goal |
|------|------|
| **Load test** | Expected traffic levels |
| **Stress test** | Beyond capacity — find breaking point |
| **Spike test** | Sudden traffic increase |
| **Soak test** | Sustained load over time (memory leaks) |
| **Latency test** | Response time percentiles |

### Key metrics

| Metric | Definition | Target example |
|--------|------------|----------------|
| **p50 latency** | Median response time | < 100 ms |
| **p95 latency** | 95th percentile | < 300 ms |
| **p99 latency** | 99th percentile | < 1000 ms |
| **Throughput** | Requests per second | > 1000 req/s |
| **Error rate** | % of 5xx/failed requests | < 0.1% |
| **Saturation** | CPU, memory, DB connections | < 70% under load |

### Example: k6 load test

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '2m', target: 100 },   // ramp up
    { duration: '5m', target: 100 },   // sustain
    { duration: '2m', target: 0 },     // ramp down
  ],
  thresholds: {
    http_req_duration: ['p(95)<300'],  // 95% under 300ms
    http_req_failed: ['rate<0.01'],    // errors < 1%
  },
};

export default function () {
  const res = http.post('http://localhost:8080/v1/orders', JSON.stringify({
    customer_id: 1,
    items: ['sku-1']
  }), { headers: { 'Content-Type': 'application/json' } });

  check(res, {
    'status is 201': (r) => r.status === 201,
  });
  sleep(1);
}
```

### Performance testing best practices

- Test in a production-like environment (same DB size, instance types).
- Run tests in CI for critical endpoints (regression on latency).
- Don't optimize prematurely — measure first.
- Include database warm-up (caches cold vs. warm).
- Monitor server-side metrics during the test (CPU, DB connections, queue depth).

---

## 12. Chaos Engineering and Resilience Testing

**Chaos engineering** injects failures deliberately to verify the system withstands them.

### Failure injection ideas

| Failure | How to inject | What to verify |
|---------|---------------|----------------|
| DB down | Block port / stop container | App returns 503 gracefully, no crash |
| Slow dependency | Add latency proxy | Timeouts trigger, circuit breaker opens |
| Cache miss | Flush Redis | DB load increases but stays stable |
| Message loss | Stop consumer | Messages queue, then process on recovery |
| Network partition | Block traffic between services | Fallback behavior, retries don't cascade |

### Tools

- **Chaos Mesh**, **Litmus** (Kubernetes).
- **Toxiproxy** (network chaos between services).
- **aws fault injection simulator**, **GCP chaos**.

### Game days

Run scheduled failure drills with engineers present. Document findings and fix resilience gaps.

> **Start small:** inject one failure in staging, observe, then expand to production-like environments.

---

## 13. Test Organization and Naming

### Naming conventions

```
should_return_201_when_creating_valid_order
should_return_422_when_items_missing
should_reject_unauthenticated_requests
```

Structure: `should <expected outcome> when <condition>`.

### File organization

```
tests/
  unit/
    services/
      discount.test.js
  integration/
    api/
      users.test.js
    database/
      migrations.test.js
  contract/
    orders.pact.js
  e2e/
    registration.test.js
  fixtures/
    users.js
  helpers/
    db.js
```

### Best practices

- Group tests by feature, not by type (colocate related unit/integration tests).
- Use `describe` blocks to nest related tests.
- Keep setup/teardown minimal and visible.
- Avoid test ordering dependencies (tests must pass in any order).
- Tag tests for selective runs (`@unit`, `@integration`, `@slow`).

---

## 14. CI/CD Integration

### Pipeline stages

```yaml
# Example GitHub Actions
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
      - run: npm ci
      - run: npm run test:unit          # fast, no DB
      - run: npm run test:integration   # needs Postgres service
      - run: npm run test:contract      # Pact/OpenAPI
      - run: npm run test:e2e           # only on main or before deploy
```

### Best practices

- Run unit tests on every push (fast feedback).
- Run integration tests on PRs.
- Run E2E and load tests on main branch or nightly (slow).
- Fail the build on test failure (no merging broken code).
- Publish test reports and coverage to CI.
- Keep CI pipeline under 10–15 minutes if possible (parallelize).

---

## 15. Flaky Tests

**Flaky tests** pass sometimes and fail sometimes without code changes. They erode trust in the suite.

### Common causes

| Cause | Fix |
|-------|-----|
| Timing / race conditions | Avoid `sleep`; poll with timeout; use deterministic data |
| Shared state (DB rows, files) | Isolate data per test; unique IDs |
| External service flakiness | Stub external services in tests |
| Test order dependence | Run tests in random order to detect; isolate |
| Date/time sensitivity | Use fixed clocks / mock time |
| Unflushed async operations | Await all operations before asserting |

### Handling flaky tests

1. **Detect:** run tests repeatedly (`--repeat`, `jest --detectOpenHandles`).
2. **Quarantine:** move flaky tests to a separate suite that doesn't block merges.
3. **Fix:** address root cause (don't just retry blindly).
4. **Retry cautiously:** only retry known-flaky tests, with a cap and tracking.

> **Rule:** Never leave a flaky test in the main suite "because it usually passes." It trains the team to ignore failures.

---

## 16. Coverage and Metrics

### Coverage metrics

| Metric | Meaning |
|--------|---------|
| **Line coverage** | % of executable lines executed |
| **Branch coverage** | % of branches (if/else) taken |
| **Function coverage** | % of functions called |

### Targets

| Type | Suggested target |
|------|------------------|
| Unit tests | 80–90% line/branch |
| Overall suite | 70%+ (don't chase 100%) |

> **Caveat:** High coverage ≠ good tests. 100% coverage with no assertions is useless. Measure coverage to find gaps, not as a goal in itself.

### Other metrics

- Test suite duration (trend over time).
- Flaky test rate.
- Defect escape rate (bugs found in production vs. caught in tests).
- Test-to-code ratio (rough guide, not a target).

---

## 17. Test Strategy and Planning

### Risk-based testing

Prioritize testing effort by risk:

| Risk area | Testing emphasis |
|-----------|-----------------|
| Payments, financial transactions | Extensive unit + integration + E2E |
| Authentication/authorization | Security-focused tests, penetration testing |
| Core business logic | Heavy unit test coverage |
| Read-only reports | Fewer tests; monitor in production |
| Internal admin tools | Lighter testing |

### Test strategy document (one-pager)

- What to test at each level (pyramid split).
- Tools and languages.
- Test data approach.
- Environments (local, CI, staging, production).
- Flaky test policy.
- Coverage targets.
- Performance test schedule.

### Definition of done (testing)

- [ ] Unit tests for new logic.
- [ ] Integration tests for new endpoints.
- [ ] Contract tests updated if API changed.
- [ ] Migration tested up and down.
- [ ] All tests pass in CI.
- [ ] No new flaky tests.

---

## 18. Practical Examples

### 18.1 Unit test with Jest (service logic)

```javascript
// order.service.js
class OrderService {
  constructor(repository, emailClient) {
    this.repository = repository;
    this.emailClient = emailClient;
  }

  async placeOrder(order) {
    if (!order.customerId || !order.items?.length) {
      throw new Error('Invalid order');
    }
    const created = await this.repository.create(order);
    await this.emailClient.sendOrderConfirmation(created);
    return created;
  }
}

module.exports = OrderService;
```

```javascript
// order.service.test.js
const OrderService = require('./order.service');

test('placeOrder throws when items missing', async () => {
  const repo = { create: jest.fn() };
  const email = { sendOrderConfirmation: jest.fn() };
  const service = new OrderService(repo, email);

  await expect(service.placeOrder({ customerId: '1', items: [] }))
    .rejects.toThrow('Invalid order');

  expect(repo.create).not.toHaveBeenCalled();
  expect(email.sendOrderConfirmation).not.toHaveBeenCalled();
});
```

### 18.2 Integration test with Testcontainers + Supertest

```javascript
const { GenericContainer } = require('testcontainers');
const request = require('supertest');
const { app } = require('./app');
const { Pool } = require('pg');

let container, pool;

beforeAll(async () => {
  container = await new GenericContainer('postgres:15')
    .withEnvironment({ POSTGRES_PASSWORD: 'pw', POSTGRES_DB: 'test' })
    .withExposedPorts(5432)
    .start();
  const port = container.getMappedPort(5432);
  pool = new Pool({ host: 'localhost', port, user: 'postgres', password: 'pw', database: 'test' });
  await pool.query(`CREATE TABLE users (id SERIAL PRIMARY KEY, email TEXT UNIQUE)`);
});

afterAll(async () => { await pool.end(); await container.stop(); });

beforeEach(async () => { await pool.query('TRUNCATE users RESTART IDENTITY'); });

test('creates user via API and persists in DB', async () => {
  const res = await request(app).post('/users').send({ email: 'a@b.com' }).expect(201);
  const { rows } = await pool.query('SELECT email FROM users WHERE id=$1', [res.body.id]);
  expect(rows[0].email).toBe('a@b.com');
});
```

### 18.3 Contract test with Pact (consumer, pseudo-code)

```javascript
const { PactV3, Matchers } = require('@pact-foundation/pact-v3');
const { eachLike, term } = Matchers;

const provider = new PactV3({ consumer: 'web-app', provider: 'api' });

test('get user returns name', async () => {
  await provider
    .given('user 123 exists')
    .uponReceiving('a request for user 123')
    .withRequest({ method: 'GET', path: '/users/123' })
    .willRespondWith({
      status: 200,
      body: { id: 123, name: term({ generate: 'Alice', matcher: '^\\w+$' }) }
    });

  await provider.executeTest(async () => {
    const client = new ApiClient(provider.mockService.baseUrl);
    const user = await client.getUser(123);
    expect(user.name).toMatch(/^\w+$/);
  });
});
```

### 18.4 k6 load test (from Section 11, summarized)

```javascript
import http from 'k6/http';
import { check } from 'k6';

export const options = {
  stages: [{ duration: '1m', target: 50 }, { duration: '2m', target: 50 }],
  thresholds: { http_req_duration: ['p(95)<200'] },
};

export default function () {
  const res = http.get('http://localhost:8080/health');
  check(res, { 'ok': (r) => r.status === 200 });
}
```

### 18.5 Database constraint test

```javascript
test('rejects duplicate email', async () => {
  await pool.query("INSERT INTO users (email) VALUES ('dup@example.com')");
  await expect(
    pool.query("INSERT INTO users (email) VALUES ('dup@example.com')")
  ).rejects.toThrow(/duplicate key/);
});
```

---

## 19. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is backend testing?**
**A:** Backend testing verifies server-side logic, APIs, databases, queues, and background jobs by driving HTTP, database queries, and message exchanges directly — without a UI.

---

**Q2. What is the test pyramid?**
**A:** A model suggesting most tests should be fast unit tests at the base, fewer integration tests in the middle, and the fewest slow end-to-end tests at the top.

---

**Q3. What is a unit test?**
**A:** A test that verifies a single function or class in isolation, with dependencies replaced by test doubles (mocks, stubs, fakes).

---

**Q4. What is an integration test?**
**A:** A test that verifies multiple components work together, such as an HTTP handler with a real database or a service with a message queue.

---

**Q5. What is a test double?**
**A:** An object that replaces a real dependency in a test (dummy, stub, spy, mock, or fake).

---

**Q6. What is the difference between a mock and a stub?**
**A:** A stub returns canned data. A mock is a stub with expectations — the test fails if the mock isn't called as expected.

---

**Q7. What is contract testing?**
**A:** Testing that two services agree on an API contract (request/response) without deploying both, typically using consumer-driven contracts like Pact.

---

**Q8. What is an E2E test?**
**A:** An end-to-end test verifies a complete flow across multiple services, mimicking real user behavior from start to finish.

---

**Q9. What is a flaky test?**
**A:** A test that passes and fails intermittently without code changes, usually due to timing, shared state, or external dependencies.

---

**Q10. What is test isolation?**
**A:** The principle that each test runs independently and doesn't affect or depend on other tests (no shared mutable state).

---

**Q11. What is Arrange-Act-Assert (AAA)?**
**A:** A test structure: set up inputs (Arrange), execute the code under test (Act), then verify the outcome (Assert).

---

**Q12. What is code coverage?**
**A:** A metric measuring how much of the production code is executed by tests (line, branch, function coverage).

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is a fake vs. a mock?**
**A:** A fake is a working but simplified implementation (e.g., in-memory database). A mock is a strict double that verifies interactions occurred as expected.

---

**Q14. What is Testcontainers used for?**
**A:** Testcontainers spins up real dependencies (PostgreSQL, Redis, Kafka) in Docker containers for integration tests, then tears them down.

---

**Q15. What is consumer-driven contract testing?**
**A:** The consumer defines the contract it needs from a provider; the provider verifies it can fulfill that contract. Pact is a common tool.

---

**Q16. What is a poison pill in testing?**
**A:** In messaging, a message that always fails. In testing, verify consumers handle poison pills by moving them to a DLQ rather than stalling.

---

**Q17. What is a soak test?**
**A:** A performance test running sustained load over a long period to detect memory leaks, connection leaks, or gradual degradation.

---

**Q18. What is chaos engineering?**
**A:** Deliberately injecting failures (DB outage, latency, network partition) to verify the system remains resilient and recovers.

---

**Q19. What is idempotency in tests?**
**A:** Running the same test multiple times produces the same result. Important for tests that create data — they must not fail on rerun due to existing data.

---

**Q20. What is a test fixture?**
**A:** Fixed data or a known state used as input for tests (static JSON, seed SQL, factory-generated records).

---

**Q21. What is a smoke test?**
**A:** A minimal set of tests verifying the most critical functionality works after a deployment (e.g., health check, create one record).

---

**Q22. What is mutation testing?**
**A:** A technique that introduces small bugs (mutations) into code and checks whether tests catch them, measuring test effectiveness beyond coverage.

---

**Q23. What is property-based testing?**
**A:** Testing with many automatically generated inputs and asserting properties that should always hold (e.g., `sort(reverse(x)) == sort(x)`). Tools: fast-check, Hypothesis.

---

**Q24. What is a test oracle?**
**A:** A mechanism to determine whether a test passed — the expected result or rule that judges actual output.

---

**Q25. What is test parallelization and what is its risk?**
**A:** Running tests concurrently to reduce suite time. Risk: shared state (DB rows, ports, files) causes collisions and flaky tests.

---

**Q26. What is a contract test vs. an integration test?**
**A:** Integration tests run both services together (real or test doubles). Contract tests verify each side independently against an agreed contract (Pact files).

---

**Q27. What is a golden master / characterization test?**
**A:** A test capturing the current output of a legacy system (often undocumented behavior) so refactoring can detect unintended changes.

---

**Q28. What is test data seeding?**
**A:** Loading a known dataset into the database before tests run so tests execute against predictable data.

---

**Q29. What is a test harness?**
**A:** The collection of tools, setup, and utilities that execute tests and report results (test runner, assertions, mocks, coverage).

---

**Q30. What is shift-left testing?**
**A:** Moving testing earlier in the development lifecycle (writing tests during development, running in CI on PRs) to catch defects sooner.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you test a distributed transaction (saga)?**
**A:** Test each step independently, then test the orchestration: simulate step failures, verify compensating transactions run, and confirm the system reaches a consistent end state.

---

**Q32. How do you test idempotency of an API endpoint?**
**A:** Send the same request twice (with an idempotency key) and assert the second response equals the first, and side effects (DB rows, messages) happened only once.

---

**Q33. How do you test database migrations in CI?**
**A:** Apply migrations to a fresh test database, verify schema, run the app, then roll back and confirm the schema reverts cleanly.

---

**Q34. How do you test rate limiting?**
**A:** Send N+1 requests rapidly and assert the (N+1)th returns 429 with a `Retry-After` header; verify the limit resets after the window.

---

**Q35. How do you test authentication and authorization?**
**A:** Test unauthenticated access (401), unauthorized access (403), valid token (200), expired token (401), and role-based access to each endpoint.

---

**Q36. How do you test concurrent writes?**
**A:** Fire multiple concurrent requests that modify the same row and assert the database reflects all changes correctly (no lost updates) — use transactions and row locking.

---

**Q37. What is consumer-driven contract testing and who writes the contract?**
**A:** The consumer team writes the contract (what requests they make and responses they need); the provider team verifies its implementation fulfills the contract.

---

**Q38. How do you handle tests that depend on the current date/time?**
**A:** Use a fixed clock, mock `Date.now()`, or freeze time (e.g., `lib/fake-timers`, `freezegun`) so tests are deterministic across days.

---

**Q39. What is the difference between stubbing an external service and using a test sandbox?**
**A:** Stubbing replaces the service with canned responses (fast, unit-level). A sandbox is a real but isolated instance of the service (integration-level, closer to production).

---

**Q40. How do you decide what not to test?**
**A:** Skip testing third-party code (frameworks, libraries), trivial wrappers, and low-risk internal admin features. Focus testing effort on business logic, critical paths, and complex integrations.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your CI test suite takes 25 minutes and PRs are waiting. How do you speed it up?**
**A:**
1. Profile the suite — find the slowest test files (jest --listTests, pytest --durations).
2. Parallelize test execution across CI containers/jobs.
3. Split unit tests (run on every push) from integration/E2E (run on PR merge or nightly).
4. Use Testcontainers with reused containers instead of spinning up per test.
5. Mock slow external services in unit/integration tests.
6. Target < 10 minutes for PR-blocking tests; defer slower suites to nightly.

---

**Q42. A test passes locally but fails in CI intermittently. How do you investigate?**
**A:**
1. Reproduce locally by running the test in a loop (`--repeat 50` or a bash loop).
2. Check for date/time dependence, random IDs, or `Date.now()` in assertions.
3. Check for shared state (same DB rows, file ports) colliding with parallel CI workers.
4. Check external service availability (CI network vs. local).
5. Run tests in random order to detect ordering dependencies.
6. Fix the root cause (deterministic data, isolated resources, mocked clocks); if it can't be fixed quickly, quarantine it.

---

**Q43. A new payment endpoint needs testing. What tests do you write and in what order?**
**A:**
1. Unit tests: validation logic, fee calculation, tax computation (fast, many cases).
2. Integration tests: endpoint → service → database (happy path, invalid input, duplicate idempotency key).
3. Contract tests: provider publishes the `POST /v1/payments` contract; consumers verify.
4. Security tests: unauthenticated (401), unauthorized card access (403).
5. E2E test: full checkout flow (one critical path only).
6. Load test: ensure payment endpoint handles expected checkout traffic.
7. Chaos test: payment gateway down → graceful error, no double charges.

---

**Q44. Your team is debating 100% test coverage. What do you advise?**
**A:**
1. Coverage is a diagnostic, not a goal. 100% coverage can be achieved with meaningless tests (no assertions).
2. Target meaningful coverage (80–90% on core logic) and focus on risk: payments, auth, and complex business logic first.
3. Use coverage to find untested branches, then decide if they need tests based on risk.
4. Prefer a smaller suite of high-quality tests with real assertions over a large suite of weak tests.

---

**Q45. A third-party API your integration depends on is flaky in tests. How do you handle it?**
**A:**
1. Stub the third-party in unit and integration tests (canned responses, including error cases).
2. Use a test sandbox or sandbox environment provided by the vendor for a few integration tests.
3. Add retry logic in the client and test the retry behavior with simulated failures.
4. Run real third-party tests nightly (not on every PR) to detect breaking changes.
5. Set timeouts and circuit breakers so flakiness in production doesn't cascade.

---

## 20. Glossary

| Term | Meaning |
|------|---------|
| **Test pyramid** | Distribution of tests: many unit, fewer integration, fewest E2E. |
| **Unit test** | Test of a single function/class in isolation. |
| **Integration test** | Test of multiple components working together. |
| **Contract test** | Verification that two services agree on an API contract. |
| **E2E test** | End-to-end test of a full user flow across services. |
| **Test double** | Object replacing a real dependency (mock, stub, spy, fake, dummy). |
| **Testcontainers** | Tool to run real dependencies (DB, Kafka) in Docker for tests. |
| **Flaky test** | Test that passes/fails intermittently without code changes. |
| **Test isolation** | Tests run independently without shared state. |
| **AAA** | Arrange-Act-Assert test structure. |
| **Code coverage** | % of production code executed by tests. |
| **Smoke test** | Minimal test of critical functionality after deploy. |
| **Chaos engineering** | Deliberate failure injection to verify resilience. |
| **Load test** | Performance test under expected or peak traffic. |
| **Idempotent test** | Test producing the same result on repeated runs. |
| **Pact** | Consumer-driven contract testing framework. |
| **Mutation testing** | Introducing bugs to measure test effectiveness. |

---

## 21. Further Reading

- *xUnit Test Patterns* — Gerard Meszaros
- *Continuous Delivery* — Jez Humble & David Farley
- *The Art of Unit Testing* — Roy Osherove
- [Pact — Consumer Driven Contract Testing](https://pact.io/)
- [Testcontainers](https://testcontainers.com/)
- [k6 — Load Testing](https://k6.io/)
- [Chaos Mesh — Chaos Engineering for Kubernetes](https://chaos-mesh.org/)
- [Google — Testing Blog](https://testing.googleblog.com/)
- [Martin Fowler — Test Pyramid](https://martinfowler.com/bliki/TestPyramid.html)

---

### ✅ Summary

> **Backend testing** relies on the test pyramid: many fast unit tests, fewer integration tests with real databases/queues (via Testcontainers), contract tests for API agreements, and a small set of E2E tests for critical flows. Key practices: isolate tests, use deterministic data, test failure paths and authz, keep suites fast and flake-free, integrate testing into CI, and treat coverage as a diagnostic not a target. Performance, chaos, and security testing complete a strategy that gives teams confidence to deploy frequently and safely.

*End of document.*
