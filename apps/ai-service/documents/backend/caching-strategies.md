---
title: Caching Strategies
topic: caching
role: backend
license_note: Original engineering handbook material.
---

# Caching Strategies — A Complete Guide

> **Author's note:** This document is a self-contained reference on caching for backend engineers. It covers caching layers (CDN, edge, application, database), cache invalidation patterns, Redis data structures and patterns, HTTP caching, distributed caching, cache consistency, eviction policies, performance math, and common failure modes. It assumes familiarity with databases and HTTP but goes deep enough to be useful for designing and operating caching in production systems. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Caching](#1-introduction-to-caching)
2. [Why Cache and the Performance Math](#2-why-cache-and-the-performance-math)
3. [Caching Layers Overview](#3-caching-layers-overview)
4. [HTTP Caching](#4-http-caching)
5. [CDN and Edge Caching](#5-cdn-and-edge-caching)
6. [Application Caching with Redis](#6-application-caching-with-redis)
7. [Redis Data Structures for Caching](#7-redis-data-structures-for-caching)
8. [Cache Invalidation Patterns](#8-cache-invalidation-patterns)
9. [Cache-Aside, Read-Through, Write-Through, Write-Back](#9-cache-aside-read-through-write-through-write-back)
10. [Cache Eviction Policies](#10-cache-eviction-policies)
11. [Cache Consistency and Stale Data](#11-cache-consistency-and-stale-data)
12. [Distributed Caching and Sharding](#12-distributed-caching-and-sharding)
13. [Caching Anti-Patterns](#13-caching-anti-patterns)
14. [Cache Warming and Preloading](#14-cache-warming-and-preloading)
15. [Monitoring Cache Performance](#15-monitoring-cache-performance)
16. [Failure Modes and Resilience](#16-failure-modes-and-resilience)
17. [Practical Examples](#17-practical-examples)
18. [Questions & Answers](#18-questions--answers)
19. [Glossary](#19-glossary)
20. [Further Reading](#20-further-reading)

---

## 1. Introduction to Caching

**Caching** is storing copies of data in a faster, closer, or cheaper location so future requests can be served without recomputing or refetching from the original source (the "source of truth", usually a database or upstream API).

### Core idea

```
Request ─────────────────────► Cache (fast, small)
        │                         │
        │ (miss)                  │ (hit) ← return immediately
        ▼                         ▼
Source of Truth ───────────────► (slow, large)
        │
        │ (fill cache on miss)
        └──────────────────────────┘
```

### Goals of caching

| Goal | Description |
|------|-------------|
| **Lower latency** | Cache is orders of magnitude faster than DB (µs vs ms) |
| **Reduce load** | Fewer queries hit the database, protecting it under traffic spikes |
| **Lower cost** | Fewer database read replicas, less upstream API cost |
| **Availability** | Serve stale data during short source outages (stale-while-revalidate) |

### The fundamental trade-off

Caching introduces **stale data**: the cache may hold an older version while the source of truth has changed. Every caching decision is a trade-off between **performance** and **data freshness**.

> **Golden rule:** Cache data that is expensive to compute/fetch and read frequently. Do not cache data that changes constantly or is read once.

---

## 2. Why Cache and the Performance Math

### Latency comparison (approximate)

| Operation | Latency |
|-----------|---------|
| L1 CPU cache | ~1 ns |
| L2 CPU cache | ~4 ns |
| RAM | ~100 ns |
| Redis (local) | ~0.5–1 ms |
| Redis (network) | ~1–2 ms |
| PostgreSQL (indexed, in memory) | ~1–5 ms |
| PostgreSQL (disk) | ~10–50 ms |
| Upstream API call | ~50–500 ms |

### Hit rate math

```
Effective latency = (hit_rate × cache_latency) + ((1 − hit_rate) × source_latency)
```

Example: cache latency 1 ms, DB latency 10 ms.

| Hit rate | Effective latency |
|----------|-------------------|
| 50% | 5.5 ms |
| 90% | 1.9 ms |
| 99% | 1.09 ms |

Even a modest hit rate dramatically reduces average latency and DB load.

### Load reduction math

```
Requests to DB = total requests × (1 − hit_rate)
```

At 10,000 req/s and 95% hit rate, the DB sees only 500 req/s — a 20× reduction.

---

## 3. Caching Layers Overview

| Layer | Location | Typical use | Invalidated by |
|-------|----------|-------------|----------------|
| **Browser cache** | Client | HTML, JS, CSS, images | Cache-Control, user action |
| **CDN / Edge** | Points of presence near users | Static assets, full-page HTML | Purge API, TTL |
| **Reverse proxy** | In front of app (Nginx, Varnish) | Pages, API responses | TTL, purge |
| **Application cache** | App process (Redis, Memcached) | Query results, sessions, computed data | TTL, explicit delete |
| **Database buffer pool** | Inside DB | Data pages | DB internal (LRU) |
| **CPU cache** | Processor | Instructions, data | Hardware |

### Multi-layer caching (in practice)

```
Client browser
      │
      ▼
CDN (edge) ─────────────────┐
      │                     │
      ▼                     │
Reverse proxy (Nginx/Varnish)─┤
      │                     │
      ▼                     │
Application (Redis cache)───┤
      │                     │
      ▼                     │
Database (source of truth)──┘
```

A request may be served at any layer; the deeper it goes, the slower and more expensive.

---

## 4. HTTP Caching

HTTP caching is standardized via headers. It operates between client, proxies, CDN, and origin.

### Cache-Control directives

| Directive | Meaning |
|-----------|---------|
| `max-age=N` | Fresh for N seconds |
| `s-maxage=N` | Fresh for N seconds for shared caches (CDN/proxy) |
| `public` | Any cache may store |
| `private` | Only browser cache (not shared) |
| `no-cache` | Must revalidate before use |
| `no-store` | Never store (sensitive data) |
| `must-revalidate` | Must not use stale without revalidation |
| `stale-while-revalidate=N` | Serve stale for N seconds while revalidating in background |
| `stale-if-error=N` | Serve stale for N seconds if origin errors |

### Validation headers

| Header | Purpose |
|--------|---------|
| `ETag` | Opaque validator for a resource version |
| `Last-Modified` | Date the resource changed |
| `If-None-Match` | Client sends ETag → 304 if unchanged |
| `If-Modified-Since` | Client sends date → 304 if unchanged |

### Conditional GET flow

```
Client: GET /api/users/123
        If-None-Match: "v3-abc123"

Server: resource unchanged → 304 Not Modified (no body)
        resource changed   → 200 OK + new body + new ETag
```

### Example response headers

```http
HTTP/1.1 200 OK
Content-Type: application/json
Cache-Control: public, max-age=300, s-maxage=600
ETag: "v3-abc123"
Vary: Accept-Encoding
```

```http
# Private user data — never cache in CDN
Cache-Control: private, no-store
```

> **Best practice:** Set `Cache-Control` explicitly on every response. Do not rely on defaults, which vary by client and proxy. Never cache responses with PII or auth data in shared caches (`private` or `no-store`).

---

## 5. CDN and Edge Caching

A **CDN** (Content Delivery Network) caches content at edge locations close to users.

### What to cache on CDN

- Static assets: JS, CSS, images, fonts, videos
- Full HTML pages (for static or infrequently updated content)
- API responses that are public and cacheable

### CDN caching flow

```
User in Tokyo ─────────────► Tokyo edge PoP
                              │
                      (cache hit) └─────────► Return asset (fast)
                              │
                      (cache miss) ▼
                              │
                    Origin server (Frankfurt)
                              │
                              └─────────► Fetch, cache at Tokyo edge, return
```

### Cache keys

A CDN cache key typically includes: URL + host + selected headers (via `Vary`). Two requests with different `Accept-Encoding` may get different cache entries.

### Purging

When content changes before TTL expires, use a **purge** (single URL) or **purge-by-tag** (many URLs):

```bash
# Example: Cloudflare purge by URL
curl -X POST "https://api.cloudflare.com/client/v4/zones/{zone}/purge_cache" \
     -H "Authorization: Bearer <token>" \
     -H "Content-Type: application/json" \
     -d '{"files":["https://example.com/image.png"]}'
```

> **Caveat:** Propagation of purges across all edge nodes is not instantaneous. Use short TTLs for content that changes often.

---

## 6. Application Caching with Redis

**Redis** is an in-memory data structure store, commonly used as an application cache. It supports rich data structures and sub-millisecond reads.

### Basic Redis caching (Node.js)

```javascript
const redis = require('redis');
const client = redis.createClient({ url: process.env.REDIS_URL });
await client.connect();

async function getUser(userId) {
  const cacheKey = `user:${userId}`;

  // 1. Check cache
  const cached = await client.get(cacheKey);
  if (cached) {
    return JSON.parse(cached);
  }

  // 2. Cache miss — fetch from DB
  const user = await db.users.findById(userId);

  // 3. Populate cache with TTL
  await client.set(cacheKey, JSON.stringify(user), { EX: 300 }); // 5 minutes

  return user;
}

async function updateUser(userId, data) {
  await db.users.update(userId, data);

  // Invalidate cache so next read fetches fresh data
  await client.del(`user:${userId}`);
}
```

### Redis cache commands

| Command | Purpose |
|---------|---------|
| `GET key` | Read a string value |
| `SET key value [EX seconds]` | Write with optional expiry |
| `DEL key` | Delete a key |
| `EXISTS key` | Check if key exists |
| `TTL key` | Time to live in seconds |
| `INCR key` | Atomic increment (counters) |
| `HGETALL key` | Read a hash |
| `SMEMBERS key` | Read a set |
| `ZRANGE key start stop` | Read a sorted set |

### Connection handling

Use a connection pool (most Redis clients pool by default). Set timeouts:
- Connect timeout: ~1–2 s
- Read timeout: ~1–2 s
- Retry strategy with backoff

---

## 7. Redis Data Structures for Caching

| Structure | Use case | Example |
|-----------|----------|---------|
| **String** | Simple cached values, HTML fragments | `user:123` → JSON |
| **Hash** | Objects with fields updated independently | `user:123` → `{name, email, avatar}` |
| **List** | Queues, recent activity feeds | `recent:posts` |
| **Set** | Unique collections, tags | `post:123:liked_by` |
| **Sorted Set** | Leaderboards, time-ordered feeds | `leaderboard` with scores |
| **HyperLogLog** | Approximate unique counts | Unique visitors |
| **Bloom filter** (via RedisBloom) | Probabilistic membership | "Has this URL been crawled?" |

### Example: caching with hash for partial updates

```javascript
// Instead of GET/SET whole JSON, update one field
await client.hSet(`user:${userId}`, { email: newEmail });
const name = await client.hGet(`user:${userId}`, 'name');
```

### Example: rate limiter with Redis

```javascript
async function rateLimit(key, limit, windowSeconds) {
  const current = await client.incr(key);
  if (current === 1) {
    await client.expire(key, windowSeconds);
  }
  return current <= limit; // true = allowed
}
```

---

## 8. Cache Invalidation Patterns

Cache invalidation is one of the two hard problems in computer science (along with naming things and off-by-one errors).

### Common strategies

| Strategy | Description | Best for |
|----------|-------------|----------|
| **TTL (time-to-live)** | Key expires after N seconds | Data with acceptable staleness window |
| **Explicit invalidation** | Delete/update key when source changes | Strong consistency required |
| **Versioned keys** | Include version in key (`user:v2:123`) | Schema changes, bulk invalidation |
| **Write-through invalidation** | Update DB and cache in same transaction | Strong consistency, low tolerance for stale |
| **Stale-while-revalidate** | Serve stale, refresh in background | High read volume, tolerate brief staleness |

### Invalidation example (write path)

```javascript
async function updateOrder(orderId, updates) {
  await db.orders.update(orderId, updates);
  await client.del(`order:${orderId}`);        // invalidate single
  await client.del(`orders:user:${userId}`);   // invalidate related list cache
}
```

### Versioned keys for bulk invalidation

```javascript
const USER_VERSION_KEY = 'version:user_schema';
const currentVersion = await client.get(USER_VERSION_KEY) || '1';
const cacheKey = `user:v${currentVersion}:${userId}`;

// To invalidate all user caches at once:
await client.incr(USER_VERSION_KEY); // old keys become unreachable, expire via TTL
```

---

## 9. Cache-Aside, Read-Through, Write-Through, Write-Back

### Cache-aside (lazy loading)

Application manages the cache explicitly:
- Read: check cache → miss → fetch from DB → populate cache.
- Write: update DB → delete/invalidate cache.

Most common in application code with Redis.

```
Read:
App → Cache (miss) → DB → populate Cache → return

Write:
App → DB → delete Cache entry
```

### Read-through

Cache sits between app and DB; on miss, the cache layer fetches from DB itself. Transparent to the app. Requires a cache provider that supports read-through (e.g., some Redis modules, Ehcache).

### Write-through

Write goes to cache and DB synchronously before returning success. Strong consistency but higher write latency.

### Write-back (write-behind)

Write goes to cache first, acknowledged immediately, and flushed to DB asynchronously. Low write latency but risk of data loss if cache fails before flush.

| Pattern | Read latency | Write latency | Consistency | Complexity |
|---------|-------------|---------------|-------------|------------|
| Cache-aside | Low (hit) | Low | Eventual | Low |
| Read-through | Low | Low | Strong | Medium |
| Write-through | Low | High | Strong | Medium |
| Write-back | Low | Lowest | Eventual (risk window) | High |

> **Recommendation:** Use cache-aside for most application caching. It is explicit, easy to debug, and works with any cache.

---

## 10. Cache Eviction Policies

When memory is full, the cache evicts entries.

| Policy | Description | Best for |
|--------|-------------|----------|
| **LRU** (Least Recently Used) | Evicts oldest accessed | General purpose |
| **LFU** (Least Frequently Used) | Evicts least frequently accessed | Stable access patterns |
| **TTL** | Evicts by expiration time | Time-sensitive data |
| **Random** | Evicts random entry | Simple, low overhead |
| **AllKeys-LRU / Volatile-LRU** | Redis variants (all keys vs. only expiring keys) | Redis-specific tuning |

### Redis maxmemory policies

```redis
CONFIG SET maxmemory 256mb
CONFIG SET maxmemory-policy allkeys-lru
```

| Policy | Meaning |
|--------|-----------|
| `noeviction` | Return errors when memory full (writes fail) |
| `allkeys-lru` | Evict any key using LRU |
| `volatile-lru` | Evict only keys with TTL set |
| `allkeys-lfu` | Evict any key using LFU |
| `volatile-ttl` | Evict keys with nearest TTL |

> **Recommendation:** `allkeys-lru` is a good default for application caches. Monitor evictions — high eviction rates mean your cache is too small or your key design is inefficient.

---

## 11. Cache Consistency and Stale Data

### Consistency models

| Model | Guarantee | Use case |
|-------|-----------|----------|
| **Strong** | Cache always matches DB | Financial ledgers, inventory |
| **Eventual** | Cache converges to DB after writes | Social feeds, product catalogs |
| **Stale-OK** | Stale data acceptable for a window | News articles, blog posts |

### Patterns for consistency

1. **Short TTL + read-through:** Accept bounded staleness (e.g., 60 seconds). Simple.
2. **Write invalidation:** Delete cache on write; next read repopulates. Risk: cache stampede if many reads hit simultaneously after invalidation.
3. **Write-through:** Update cache and DB atomically. Complex; cache and DB can diverge on partial failure.
4. **Versioned data:** Store a version with cached data; clients detect staleness.

### Cache stampede

When a popular key expires, hundreds of concurrent requests all miss the cache and hammer the DB.

**Prevention:**
- **Mutex / lock:** One request regenerates; others wait or serve stale.
- **Probabilistic early expiration:** Each request has a small chance to refresh early, spreading load.
- **Stale-while-revalidate:** Serve stale immediately, refresh asynchronously.
- **Randomized TTL jitter:** Add randomness to TTL so keys don't expire simultaneously.

```javascript
// Mutex pattern (pseudo-code)
async function getWithLock(key, fetchFn) {
  const cached = await client.get(key);
  if (cached) return JSON.parse(cached);

  const lockKey = `lock:${key}`;
  const acquired = await client.set(lockKey, '1', { NX: true, EX: 10 });
  if (acquired) {
    try {
      const value = await fetchFn();
      await client.set(key, JSON.stringify(value), { EX: 300 });
      return value;
    } finally {
      await client.del(lockKey);
    }
  } else {
    // Wait briefly and retry, or serve stale if available
    await sleep(50);
    return getWithLock(key, fetchFn);
  }
}
```

---

## 12. Distributed Caching and Sharding

### Single Redis node limitations

- Memory limited to one machine's RAM.
- Single-threaded command processing (throughput ceiling).
- Single point of failure.

### Redis replication

- **Primary-replica:** Writes to primary, reads from replicas. Replication is asynchronous — replicas lag.
- Use for read scaling and failover, not for write scaling.

### Redis Cluster

- Automatic sharding across multiple nodes using hash slots (16384 slots).
- Each key maps to a slot: `slot = CRC16(key) % 16384`.
- Supports failover and horizontal write/read scaling.
- Multi-key operations require all keys in the same slot (use **hash tags** `{user:123}:profile` and `{user:123}:settings` both map to same slot).

### Client-side sharding

- Application computes which Redis node holds a key (consistent hashing).
- Simpler than Redis Cluster but resharding is manual.

### When to shard

- Dataset larger than one node's RAM.
- Write throughput exceeds one node.
- High availability with automatic failover needed.

---

## 13. Caching Anti-Patterns

| Anti-pattern | Problem | Fix |
|--------------|---------|-----|
| **Cache stampede** | Mass DB reload after expiry | Mutex, stale-while-revalidate, TTL jitter |
| **Caching everything** | Wasted memory, low hit rate | Cache only expensive, frequently-read data |
| **No TTL** | Data never expires → permanent staleness | Always set TTL or explicit invalidation |
| **Cache as source of truth** | Data loss if cache fails | DB is source of truth; cache is a copy |
| **Large values** | Memory pressure, slow serialization | Compress, split, or don't cache large blobs |
| **Cache thrashing** | Keys evicted before reuse | Right-size cache, review access patterns |
| **Storing secrets in cache** | Leaked memory dumps | Never cache passwords, tokens, keys |
| **Ignoring serialization cost** | JSON parse on every hit | Use MessagePack/Protobuf, or store ready-to-use |
| **Cache dependencies** | Key A invalidates Key B implicitly | Explicit invalidation or versioned keys |

---

## 14. Cache Warming and Preloading

**Cache warming** pre-populates the cache before traffic arrives, avoiding cold-start misses.

### When to warm

- After a deployment (cache flushed or new instances).
- Before expected traffic spikes (sales, launches).
- For expensive reference data (product catalog, configuration).

### Warming strategies

| Strategy | Description |
|----------|-------------|
| **Lazy warming** | Let traffic fill cache naturally; accept initial misses |
| **Eager warming** | Background job pre-loads hot keys after deploy |
| **Predictive warming** | Pre-load based on user behavior (e.g., recently viewed) |

### Example: eager warm (pseudo-code)

```javascript
async function warmCache() {
  const hotProducts = await db.products.findTopSelling(100);
  for (const p of hotProducts) {
    await client.set(`product:${p.id}`, JSON.stringify(p), { EX: 3600 });
  }
}
```

> **Caution:** Warming a cold cache with a sudden burst of writes can itself overload Redis or the DB. Throttle warming jobs.

---

## 15. Monitoring Cache Performance

### Key metrics

| Metric | What it tells you | Alert when |
|--------|-------------------|------------|
| **Hit rate** | % of reads served from cache | < 80–90% (depends on use case) |
| **Miss rate** | % of reads going to source | Rising sharply |
| **Eviction rate** | Keys evicted due to memory pressure | High sustained evictions |
| **Latency (p50/p99)** | Cache read/write time | p99 > 10 ms (Redis should be sub-ms) |
| **Memory usage** | % of maxmemory used | > 80% |
| **Connected clients** | Number of clients | Near connection limit |
| **Replication lag** | Primary → replica delay (Redis Cluster) | Growing lag |
| **Keyspace hits/misses** | Redis INFO stats | Derive hit rate from these |

### Redis monitoring

```bash
redis-cli info stats          # hits, misses, evicted keys
redis-cli info memory         # used_memory, maxmemory
redis-cli info clients        # connected clients
redis-cli info replication    # role, lag
redis-cli monitor             # real-time command stream (debug only)
```

### Application instrumentation

Instrument cache hits/misses at the application level:

```javascript
const start = Date.now();
const cached = await client.get(key);
if (cached) {
  metrics.increment('cache.hit', { key: 'user' });
} else {
  metrics.increment('cache.miss', { key: 'user' });
}
metrics.histogram('cache.latency.ms', Date.now() - start);
```

---

## 16. Failure Modes and Resilience

### Cache failure

If Redis is down, the application should degrade gracefully:

- **Fail open:** Fall back to reading from the DB directly (accept higher load).
- **Fail closed:** Return errors (safer for write-heavy or consistency-critical paths).

```javascript
async function getUser(userId) {
  let cached;
  try {
    cached = await client.get(`user:${userId}`);
  } catch (err) {
    metrics.increment('cache.error');
    cached = null; // fail open
  }
  if (cached) return JSON.parse(cached);
  return db.users.findById(userId);
}
```

### Cache penetration

Requests for data that doesn't exist (e.g., `user:99999`) repeatedly miss the cache and hit the DB.

**Prevention:**
- Cache **negative results** (store `null` or a sentinel with a short TTL).
- Use a **Bloom filter** to check existence before querying DB.

### Cache avalanche

Many keys expire simultaneously, causing a spike in DB load.

**Prevention:**
- Add TTL jitter (`TTL + random(0, 60)`).
- Stagger expiration times.
- Use stale-while-revalidate.

### Circuit breaker for cache

If the cache is slow (not down, but degraded), stop using it temporarily:

- Track cache latency/error rate.
- Open circuit when p99 latency > threshold.
- Bypass cache and read from DB until circuit closes.

---

## 17. Practical Examples

### 17.1 Redis-backed user cache (Python)

```python
import json
import redis

r = redis.Redis(host='localhost', port=6379, decode_responses=True)

def get_user(user_id):
    key = f"user:{user_id}"
    cached = r.get(key)
    if cached:
        return json.loads(cached)

    user = db_fetch_user(user_id)  # source of truth
    if user:
        r.setex(key, 300, json.dumps(user))  # TTL 5 min
    return user

def update_user(user_id, data):
    db_update_user(user_id, data)
    r.delete(f"user:{user_id}")  # invalidate
```

### 17.2 HTTP cache headers (Express.js)

```javascript
// Public static asset — cache for 1 day in browser, 2 days in CDN
res.set('Cache-Control', 'public, max-age=86400, s-maxage=172800');
res.set('ETag', `"${version}"`);
res.sendFile('logo.png');

// Private user data — no shared cache
res.set('Cache-Control', 'private, no-store');
res.json(userData);

// Conditional request support
const etag = computeEtag(data);
res.set('ETag', etag);
if (req.get('If-None-Match') === etag) {
  return res.status(304).end();
}
res.json(data);
```

### 17.3 Redis rate limiter

```javascript
async function allowRequest(identifier, limit = 100, window = 60) {
  const key = `ratelimit:${identifier}`;
  const current = await client.incr(key);
  if (current === 1) await client.expire(key, window);
  return {
    allowed: current <= limit,
    remaining: Math.max(0, limit - current),
    reset: current === 1 ? Date.now() + window * 1000 : null
  };
}
```

### 17.4 Cache-aside with stampede protection (Node.js)

```javascript
const locks = new Map(); // in production: Redis SET NX

async function getWithStampedeProtection(key, fetchFn, ttl = 300) {
  const cached = await client.get(key);
  if (cached !== null) return JSON.parse(cached);

  const lock = `lock:${key}`;
  const acquired = await client.set(lock, '1', { NX: true, EX: 10 });
  if (acquired) {
    try {
      const value = await fetchFn();
      await client.set(key, JSON.stringify(value), { EX: ttl });
      return value;
    } finally {
      await client.del(lock);
    }
  }

  // Another request is regenerating — wait briefly then retry
  await new Promise(r => setTimeout(r, 100));
  return getWithStampedeProtection(key, fetchFn, ttl);
}
```

### 17.5 Redis configuration for caching

```redis
# /etc/redis/redis.conf (relevant excerpt)
maxmemory 256mb
maxmemory-policy allkeys-lru
save ""                  # disable RDB snapshots (cache is ephemeral)
appendonly no            # no AOF (cache is ephemeral)
timeout 300
tcp-keepalive 60
```

---

## 18. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is caching?**
**A:** Caching stores copies of data in a faster or closer location so future requests can be served without going back to the original source (usually a database or upstream API).

---

**Q2. Why use a cache?**
**A:** To reduce latency (cache is much faster than a database), reduce load on the source of truth, lower cost, and improve availability during brief source outages.

---

**Q3. What is a cache hit and a cache miss?**
**A:** A **hit** is when the requested data is found in the cache. A **miss** is when it is not, so the system must fetch it from the source and typically populate the cache.

---

**Q4. What is the source of truth?**
**A:** The authoritative data store (e.g., PostgreSQL) from which cached copies are derived. The cache is always a copy, never the source of truth.

---

**Q5. What is Redis commonly used for in caching?**
**A:** Redis is an in-memory data store used as an application cache for query results, sessions, rate-limit counters, and computed data, with sub-millisecond reads and TTL support.

---

**Q6. What is a TTL?**
**A:** TTL (time-to-live) is the expiration time after which a cache entry is automatically removed, bounding how long stale data can persist.

---

**Q7. What is HTTP caching?**
**A:** HTTP caching uses headers (`Cache-Control`, `ETag`) so browsers, CDNs, and proxies can reuse responses without re-fetching from the origin server.

---

**Q8. What is a CDN?**
**A:** A Content Delivery Network caches static assets and pages at edge locations close to users, reducing latency and origin load.

---

**Q9. What is cache invalidation?**
**A:** Cache invalidation is removing or updating a cached entry when the source of truth changes, so clients don't receive stale data.

---

**Q10. What is cache-aside?**
**A:** Cache-aside is a pattern where the application manages the cache explicitly: on read, check cache then source; on write, update source then invalidate cache.

---

**Q11. What is LRU eviction?**
**A:** LRU (Least Recently Used) evicts the least recently accessed entries when the cache is full. It is a common default eviction policy.

---

**Q12. What is a cache stampede?**
**A:** A cache stampede occurs when a popular key expires and many concurrent requests all miss the cache and hammer the source of truth simultaneously.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `max-age` and `s-maxage`?**
**A:** `max-age` applies to all caches (including the browser). `s-maxage` applies only to shared caches (CDNs, proxies) and overrides `max-age` for them.

---

**Q14. What is an ETag and how is it used?**
**A:** An ETag is an opaque version identifier for a resource. The client sends it in `If-None-Match`; if unchanged, the server returns `304 Not Modified` without a body.

---

**Q15. What is the difference between `public` and `private` in Cache-Control?**
**A:** `public` allows any cache (browser, CDN, proxy) to store the response. `private` allows only the browser cache — not shared caches — suitable for user-specific data.

---

**Q16. What is `no-store` used for?**
**A:** `no-store` instructs caches not to store the response at all, used for sensitive data like passwords, PII, or auth tokens.

---

**Q17. What is stale-while-revalidate?**
**A:** A Cache-Control extension that allows a cache to serve a stale response while asynchronously revalidating it in the background, improving perceived latency.

---

**Q18. What is a cache key?**
**A:** A cache key is the identifier used to store and retrieve a cached value (e.g., `user:123`, or a URL plus headers for a CDN).

---

**Q19. What is Redis hash used for in caching?**
**A:** A Redis hash stores fields under one key, allowing partial reads/writes (e.g., update just a user's email without rewriting the whole profile).

---

**Q20. What is a distributed cache?**
**A:** A cache shared across multiple application instances (e.g., Redis cluster), so any instance can read what another wrote.

---

**Q21. What is Redis maxmemory-policy?**
**A:** It controls what Redis does when memory is full: `noeviction` (reject writes), `allkeys-lru` (evict least recently used), `volatile-ttl` (evict nearest expiry), etc.

---

**Q22. What is cache warming?**
**A:** Cache warming pre-populates the cache with frequently accessed data before traffic arrives, reducing cold-start misses after a deployment or restart.

---

**Q23. What is cache penetration?**
**A:** Cache penetration is repeated requests for data that does not exist, causing every request to miss the cache and hit the database. Mitigated by caching negative results (null with short TTL).

---

**Q24. What is cache avalanche?**
**A:** Cache avalanche is when many keys expire simultaneously, causing a sudden spike in source-of-truth load. Mitigated with TTL jitter and staggered expiration.

---

**Q25. What is a Bloom filter and how does it help caching?**
**A:** A Bloom filter is a probabilistic data structure that tests set membership. It can quickly tell if a key *definitely doesn't exist*, avoiding useless cache and DB lookups for non-existent keys.

---

**Q26. What is write-through caching?**
**A:** Write-through writes data to the cache and the source of truth synchronously before acknowledging the write, providing strong consistency at higher write latency.

---

**Q27. What is write-back (write-behind) caching?**
**A:** Write-back acknowledges the write as soon as the cache is updated, then writes to the source asynchronously. It is fast but risks data loss if the cache fails before flushing.

---

**Q28. What is a reverse proxy cache?**
**A:** A reverse proxy (Nginx, Varnish) sits in front of application servers and caches responses, serving repeat requests without reaching the app.

---

**Q29. What is the difference between Redis and Memcached?**
**A:** Redis supports rich data structures (hashes, lists, sorted sets), persistence, pub/sub, and Lua scripting. Memcached is simpler, multi-threaded, and string-only. Redis is more commonly used for application caching today.

---

**Q30. What is connection pooling for Redis?**
**A:** Connection pooling reuses a fixed set of TCP connections to Redis instead of opening one per operation, reducing connection overhead and preventing exhaustion.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you keep cache and database consistent?**
**A:** Use short TTLs for bounded staleness, explicit invalidation on writes, write-through for strong consistency, or versioned keys. Accept that perfect consistency is expensive; choose the level your business needs.

---

**Q32. What is the cache-aside race condition on write?**
**A:** Process A reads from DB, process B updates DB and deletes cache, process A populates cache with stale data. Mitigate with write-through, versioning, short TTL, or deleting cache *before* and *after* DB write (delete-delete pattern).

---

**Q33. What is the delete-delete pattern?**
**A:** Delete the cache entry before writing to the DB and again after the DB write succeeds. This reduces the window in which a stale read can repopulate the cache with old data.

---

**Q34. How does Redis Cluster shard keys?**
**A:** Redis Cluster uses 16384 hash slots; `slot = CRC16(key) % 16384`. Keys with the same hash tag `{user:123}` map to the same slot, allowing multi-key operations on related data.

---

**Q35. What is replication lag in Redis?**
**A:** Replication lag is the delay between a write on the primary and its arrival on replicas. Read-after-write consistency can break if a client reads from a lagging replica immediately after writing to the primary.

---

**Q36. How do you handle cache failure gracefully?**
**A:** Fail open (fall back to the database) for read paths, or fail closed (return errors) for consistency-critical paths. Use circuit breakers to stop using a slow cache temporarily.

---

**Q37. What is negative caching?**
**A:** Storing a "not found" result (e.g., `null` or a sentinel) with a short TTL so repeated requests for non-existent keys don't keep hitting the database.

---

**Q38. What is read-your-writes consistency in caching?**
**A:** After a user updates data, their subsequent reads should reflect the update. Achieved by invalidating the cache on write so the next read fetches fresh data.

---

**Q39. What is cache serialization overhead?**
**A:** Converting objects to/from bytes (JSON, MessagePack) takes CPU. Complex or large objects increase cache read/write latency; use efficient formats and store only needed fields.

---

**Q40. How do you size a Redis cache?**
**A:** Estimate working set size (hot data), add headroom (60–70% memory utilization target), account for replication and overhead, and monitor eviction rate — high evictions mean the cache is too small.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your product detail page is slow because it queries the database for every view. How do you cache it?**
**A:**
1. Identify the expensive query (product + variants + inventory).
2. Cache the assembled product JSON in Redis with key `product:{id}` and a TTL (e.g., 5 minutes).
3. On product updates (price, stock), invalidate `product:{id}` immediately.
4. Add stale-while-revalidate so users never wait for refresh.
5. Monitor cache hit rate and DB query latency; adjust TTL based on how often prices change.
6. For traffic spikes, warm the cache for top-selling products after deploy.

---

**Q42. After a deployment, your cache is empty and database load spikes. How do you handle it?**
**A:**
1. Implement eager cache warming: after deploy, a background job pre-loads hot keys (top products, config, reference data).
2. Throttle the warming job to avoid overwhelming Redis or the DB.
3. Use staggered TTLs (TTL + jitter) so keys don't all expire at once in the future.
4. Scale read replicas temporarily if needed during the warm-up period.
5. Monitor hit rate during warm-up and DB CPU.

---

**Q43. A frequently updated counter (e.g., like count) is cached, but reads show stale values for seconds. How do you fix it?**
**A:**
1. Reduce TTL or use explicit invalidation on every update.
2. Better: use Redis `INCR` on a counter key (`post:123:likes`) as the source of truth for reads, with periodic sync to the database.
3. For strong consistency, read the counter from the database or use Redis as authoritative with async persistence.
4. Consider eventually-consistent display (stale likes acceptable) vs. exact consistency (not acceptable).

---

**Q44. Your cache hit rate dropped from 95% to 60% after a code change. What do you check?**
**A:**
1. Check if a new code path queries data not previously cached (new cache keys).
2. Check if TTL was reduced or invalidation became more frequent.
3. Check if cache keys changed format (old entries unreachable).
4. Check if data volume grew beyond cache memory, causing evictions (`redis-cli info stats` evicted keys).
5. Review access patterns — maybe the working set changed.
6. Fix the key/TTL logic or increase cache size.

---

**Q45. You need to cache data that must be strongly consistent (inventory count). How do you do it?**
**A:**
1. Do not rely solely on cache for inventory; the database is the source of truth.
2. Use short TTL (seconds) or synchronous write-through: on inventory change, update DB and cache in one transaction, or invalidate immediately.
3. Use Redis `INCR`/`DECR` for atomic stock decrements to prevent overselling.
4. Add a Lua script or Redis transaction for check-and-decrement (stock > 0) atomically.
5. Accept brief cache inconsistency only if business logic allows overselling with backorders; otherwise always validate against DB at checkout.

---

## 19. Glossary

| Term | Meaning |
|------|---------|
| **Cache hit** | Request served from the cache |
| **Cache miss** | Request not found in cache; fetched from source |
| **TTL** | Time-to-live; expiration of a cache entry |
| **Source of truth** | The authoritative data store (e.g., database) |
| **Cache-aside** | Application-managed cache pattern (check cache, then source) |
| **Write-through** | Write to cache and source synchronously |
| **Write-back** | Write to cache first, source asynchronously |
| **Cache stampede** | Many concurrent misses on an expired popular key |
| **Cache penetration** | Repeated misses for non-existent keys |
| **Cache avalanche** | Mass simultaneous key expiration |
| **LRU** | Least Recently Used eviction policy |
| **CDN** | Content Delivery Network — edge caching |
| **ETag** | Opaque resource version validator for HTTP caching |
| **Negative caching** | Caching "not found" results |
| **Bloom filter** | Probabilistic membership test to avoid useless lookups |
| **Hit rate** | Percentage of requests served from cache |
| **Eviction** | Removal of entries when cache is full |

---

## 20. Further Reading

- *Designing Data-Intensive Applications* — Martin Kleppmann (chapters on replication, partitioning, batch vs. stream)
- *Web Caching* — Duane Wessels
- [Redis Documentation](https://redis.io/docs/)
- [MDN — HTTP Caching](https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching)
- [RFC 7234 — HTTP Caching](https://tools.ietf.org/html/rfc7234)
- [Cloudflare — How CDNs work](https://www.cloudflare.com/learning/cdn/what-is-a-cdn/)
- [Martin Fowler — Cache Aside](https://martinfowler.com/bliki/CacheAside.html)
- [AWS — ElastiCache best practices](https://docs.aws.amazon.com/AmazonElastiCache/latest/red-ug/best-practices.html)

---

### ✅ Summary

> **Caching** stores copies of data closer to the user to reduce latency and source load. The cache is always a copy; the database (or upstream API) remains the source of truth. Use HTTP headers (`Cache-Control`, `ETag`) for client/CDN caching, Redis for application caching, and CDNs for static assets at the edge. Choose cache-aside for most application caching, set TTLs to bound staleness, invalidate on writes, protect against stampedes and penetration with mutexes/negative caching, and monitor hit rate, evictions, and latency. Cache the expensive and frequently read; never cache secrets or data that changes every second.

*End of document.*
