---
title: Microservices vs Monolith
topic: microservices-vs-monolith
role: backend
license_note: Original engineering handbook material.
---

# Microservices vs Monolith — A Complete Guide

> **Author's note:** This document is a self-contained reference on architectural styles for backend systems: monolithic, microservices, and modular monoliths. It covers the trade-offs, decomposition strategies, communication patterns, data ownership, deployment, observability, migration (the strangler fig pattern), team topology, and how to choose. It assumes familiarity with backend development, APIs, and databases but goes deep enough to be useful for architects and engineers deciding or evolving service boundaries. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Architectural Styles](#1-introduction-to-architectural-styles)
2. [The Monolith](#2-the-monolith)
3. [Microservices](#3-microservices)
4. [Modular Monolith](#4-modular-monolith)
5. [Trade-off Comparison](#5-trade-off-comparison)
6. [Decomposition Strategies](#6-decomposition-strategies)
7. [Inter-Service Communication](#7-inter-service-communication)
8. [Data Ownership and Distributed Transactions](#8-data-ownership-and-distributed-transactions)
9. [Deployment and Operations](#9-deployment-and-operations)
10. [Observability in Distributed Systems](#10-observability-in-distributed-systems)
11. [Team Topology and Conway's Law](#11-team-topology-and-conways-law)
12. [Migration: The Strangler Fig Pattern](#12-migration-the-strangler-fig-pattern)
13. [When to Choose Each Style](#13-when-to-choose-each-style)
14. [Anti-Patterns](#14-anti-patterns)
15. [Practical Examples](#15-practical-examples)
16. [Questions & Answers](#16-questions--answers)
17. [Glossary](#17-glossary)
18. [Further Reading](#18-further-reading)

---

## 1. Introduction to Architectural Styles

**Architectural style** defines how a system is split into parts, how those parts communicate, who owns what data, and how the system is deployed and operated. The choice shapes everything from development speed to incident response.

### Three styles compared at a glance

| Style | Definition | Deployment unit | Data model |
|-------|-----------|-----------------|------------|
| **Monolith** | Single deployable unit, all features in one codebase | One artifact | Shared database |
| **Microservices** | Small, independent services, each owning its domain | Many artifacts | Database per service |
| **Modular monolith** | One codebase with strict module boundaries | One artifact | Shared database, logical separation |

> There is no universally "best" style. The right choice depends on team size, domain complexity, scale, and operational maturity. Many successful systems start as monoliths and extract services as needed.

---

## 2. The Monolith

A **monolith** is a single application that handles all concerns (UI, business logic, data access) in one codebase and is deployed as one artifact.

### Structure

```
┌─────────────────────────────────────────┐
│              Monolith                   │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │  Orders │ │  Users  │ │  Payments│   │
│  │  module │ │  module │ │  module │   │
│  └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┘         │
│           Shared database               │
└─────────────────────────────────────────┘
           │
    One deployable artifact
```

### Advantages

| Advantage | Explanation |
|-----------|-------------|
| **Simple deployment** | One artifact, one pipeline, one rollout |
| **Simple transactions** | Single database, ACID transactions across modules |
| **Simple communication** | In-process calls (function calls), no network latency |
| **Simple debugging** | One process, one log stream, one stack trace |
| **Lower operational overhead** | No service discovery, no inter-service networking, one monitoring target |

### Disadvantages

| Disadvantage | Explanation |
|--------------|-------------|
| **Tight coupling** | Modules share memory and database; changes ripple |
| **Deployment coupling** | Any change requires redeploying the whole application |
| **Scaling granularity** | Must scale the whole monolith even if only one module is hot |
| **Fault isolation** | A crash in one module can bring down everything |
| **Technology lock-in** | One language, one framework for everything |
| **Onboarding** | Large codebase is hard for new engineers to understand |

### When monoliths work well

- Early-stage products with uncertain requirements.
- Small teams (under ~10–15 engineers).
- Low traffic where operational complexity outweighs scaling needs.
- Domains with strong consistency requirements across many entities.

> **Principle:** Start with a monolith (or modular monolith) unless you have a clear reason not to. Extract services only when pain justifies the complexity.

---

## 3. Microservices

**Microservices** is an architectural style where an application is composed of small, independently deployable services, each owning a bounded domain and its data, communicating over network protocols.

### Structure

```
┌─────────┐   ┌─────────┐   ┌─────────┐
│ Service │   │ Service │   │ Service │
│  Orders │   │  Users  │ │ Payments│
│  (DB A) │   │  (DB B) │   │  (DB C) │
└────┬────┘   └────┬────┘   └────┬────┘
     │             │             │
     └─────────────┴─────────────┘
            Network (HTTP/gRPC/events)
```

### Advantages

| Advantage | Explanation |
|-----------|-------------|
| **Independent deployment** | Each service deploys on its own cycle |
| **Independent scaling** | Scale only hot services |
| **Fault isolation** | Failure in one service doesn't cascade (if designed well) |
| **Technology flexibility** | Different services can use different languages/data stores |
| **Team autonomy** | Small teams own services end-to-end |
| **Easier to understand** | Each service is small and focused |

### Disadvantages

| Disadvantage | Explanation |
|--------------|-------------|
| **Operational complexity** | Service discovery, load balancing, routing, monitoring many services |
| **Distributed transactions** | No single ACID transaction across services; need sagas/outbox |
| **Network latency** | Inter-service calls add latency and failure modes |
| **Data consistency** | Eventual consistency; distributed data is harder to query |
| **Deployment complexity** | Many artifacts, pipelines, version compatibility |
| **Testing complexity** | End-to-end tests need multiple services running |
| **Observability** | Requires distributed tracing and correlation IDs |

### When microservices make sense

- Large teams (50+ engineers) needing autonomous squads.
- Clear, stable bounded domains.
- Different scaling needs per domain (e.g., ingest vs. reporting).
- Need for technology heterogeneity.
- High availability requirements where fault isolation matters.

---

## 4. Modular Monolith

A **modular monolith** is a single deployable unit with strict internal module boundaries: separate packages/namespaces per domain, well-defined interfaces, ideally separate schemas or at least disciplined schema separation.

```
┌─────────────────────────────────────────┐
│          Modular Monolith               │
│  ┌─────────┐ ┌─────────┐ ┌─────────┐   │
│  │ Orders  │ │  Users  │ │ Payments│   │
│  │ module  │ │ module  │ │ module  │   │
│  │ package │ │ package │ │ package │   │
│  └────┬────┘ └────┬────┘ └────┬────┘   │
│       └───────────┴───────────┘         │
│           One database                  │
│  (logical schemas: orders., users..)    │
└─────────────────────────────────────────┘
```

### Advantages

- Simple deployment (one artifact) but clean internal boundaries.
- ACID transactions within the database.
- Easier to refactor module boundaries than service boundaries.
- Can be extracted into microservices later (modules are already separated).

### Disadvantages

- Still deploys everything together.
- Runtime coupling (one crash affects all).
- Requires discipline: without enforcement, modules become entangled.

> **Best practice:** Enforce module boundaries at build time (package visibility, lint rules) and use separate database schemas per module to prevent sneaky cross-module joins.

---

## 5. Trade-off Comparison

| Dimension | Monolith | Modular Monolith | Microservices |
|-----------|----------|------------------|---------------|
| Deployment unit | One artifact | One artifact | Many artifacts |
| Deployment coupling | High | High | Low |
| Scaling granularity | Whole app | Whole app | Per service |
| Fault isolation | Poor | Poor (process) | Good (if designed) |
| Data consistency | ACID (easy) | ACID (easy) | Eventual (hard) |
| Inter-module comm | In-process (fast) | In-process (fast) | Network (slower) |
| Operational overhead | Low | Low | High |
| Technology lock-in | High | High | Low |
| Team autonomy | Low | Medium | High |
| Testing | Simple | Simple | Complex (integration) |
| Refactoring boundaries | Easy | Easy | Hard (API contracts) |

---

## 6. Decomposition Strategies

### By bounded domain (recommended)

Split by business capability, not by technical layer.

```
✅ By domain:  Orders service, Users service, Payments service, Catalog service
❌ By layer:   API service, Business logic service, Data access service
```

### By subdomain type (DDD)

| Subdomain type | Description | Example |
|----------------|-------------|---------|
| **Core** | Differentiates your business | Recommendation engine |
| **Supporting** | Needed but not differentiating | Payment processing |
| **Generic** | Commodity | Authentication, email |

Extract core domains first; buy or use SaaS for generic domains.

### Decomposition heuristics

- **Data ownership:** each service owns its database; no service touches another's tables directly.
- **Change frequency:** services that change together should stay together.
- **Team ownership:** one team should own a service end-to-end.
- **Failure domain:** isolate failure-prone or high-traffic areas.
- **Transaction boundary:** if two functions always need a transaction together, keep them in one service.

### Size heuristic

There is no "micro" size requirement. A service should be small enough that one team can own it and rewrite it in weeks, not months. "Two-pizza team" is a common heuristic.

---

## 7. Inter-Service Communication

### Synchronous (request-response)

| Protocol | Best for | Notes |
|----------|----------|-------|
| **HTTP/REST** | Public APIs, simple integrations | Universal, easy to debug |
| **gRPC** | Internal service-to-service | Fast, typed (protobuf), streaming |
| **GraphQL** | Client-driven data fetching | Mobile/web frontends |

```
Service A ──HTTP/gRPC──► Service B (waits for response)
```

**Risks:** cascading failures, latency accumulation, tight temporal coupling (both must be up).

**Mitigations:** timeouts, retries (with idempotency), circuit breakers, bulkheads.

### Asynchronous (message-driven)

| Pattern | Best for |
|---------|----------|
| **Event publishing** | Decoupled fan-out (order placed → email, inventory, analytics) |
| **Command queue** | Background work, load leveling |
| **Request/reply** | Rarely; prefer events |

```
Service A ──event──► Broker ──► Services B, C, D (independent)
```

**Benefits:** temporal decoupling, load leveling, resilience.

**Risks:** eventual consistency, harder debugging, duplicate messages.

### Communication style matrix

| Scenario | Recommendation |
|----------|----------------|
| User waits for result | Synchronous (REST/gRPC) with timeout |
| Background processing | Async queue |
| Multiple services must react | Event publishing |
| Strong consistency needed | Keep in one service (or saga with compensating actions) |
| High fan-out | Event-driven |

---

## 8. Data Ownership and Distributed Transactions

### Core rule: database per service

Each service owns its data. Other services access it only through that service's API.

```
❌ Service A queries Service B's database directly
✅ Service A calls Service B's API
```

### Why shared databases fail in microservices

- Schema changes in one service break another.
- No clear ownership; nobody refactors fearlessly.
- Transactions couple services.
- Scaling and backup differ per domain.

### Distributed data challenges

| Challenge | Description |
|-----------|-------------|
| **No ACID across services** | Can't span transactions |
| **Distributed queries** | Joins across services are slow/impossible |
| **Eventual consistency** | Data converges over time, not immediately |
| **Distributed transactions** | Two-phase commit is brittle; avoid |

### Patterns for distributed data

| Pattern | Description |
|---------|-------------|
| **Saga** | Sequence of local transactions with compensating actions on failure |
| **Outbox** | Save events in same DB transaction, then publish |
| **CQRS** | Separate write and read models; read model denormalized |
| **Event sourcing** | Store state as event log |
| **API composition** | Service aggregates data from other services at read time |

### Saga example (orchestration)

```
Order Service:
  1. Create order (PENDING) [local tx]
  2. Call Payment Service (charge)
     - success → mark PAID
     - failure → compensate: cancel order, refund
  3. Call Inventory Service (reserve)
     - failure → compensate: cancel order, refund payment
```

Each step has a compensating transaction (undo) for rollback.

---

## 9. Deployment and Operations

### Deployment strategies

| Strategy | Description | Monolith | Microservices |
|----------|-------------|----------|---------------|
| **Big bang** | Deploy everything at once | Common | Risky |
| **Canary** | Route small % traffic to new version | Possible | Common |
| **Blue-green** | Switch traffic between two environments | Possible | Common |
| **Rolling** | Replace instances gradually | Possible | Common |
| **Feature flags** | Deploy code dark, enable at runtime | Possible | Common |

### CI/CD implications

- Monolith: one pipeline, simpler, but slower build/test and risk of breaking everything.
- Microservices: per-service pipelines, faster builds, independent releases, but more pipelines to maintain and version-compatibility concerns.

### Infrastructure needs

| Need | Monolith | Microservices |
|------|----------|---------------|
| Load balancer | Optional | Required (ingress/gateway) |
| Service discovery | Not needed | Required |
| API gateway | Optional | Recommended |
| Service mesh | Not needed | Optional (Istio, Linkerd) |
| Container orchestration | Optional | Nearly required (Kubernetes) |

---

## 10. Observability in Distributed Systems

### Challenges

- A single user request crosses many services.
- Logs are scattered; need correlation IDs.
- Metrics are per-service; need service-level and journey-level views.
- Distributed tracing is essential.

### Requirements

| Requirement | Implementation |
|-------------|----------------|
| **Correlation ID** | Propagate `trace_id`/`request_id` across service calls |
| **Distributed tracing** | OpenTelemetry, Jaeger, Tempo |
| **Centralized logging** | ELK, Loki, Datadog (structured JSON) |
| **Service-level metrics** | RED method per service |
| **Dashboards** | Per-service + end-to-end journey views |
| **Alerting** | Symptom-based, not just per-service metrics |

### Example trace flow

```
User request → Gateway [trace: abc-123] → Orders [trace: abc-123] → Payments [trace: abc-123] → Database
```

---

## 11. Team Topology and Conway's Law

**Conway's Law:** "Organizations which design systems are constrained to produce designs which are copies of their communication structures."

### Implication

- If teams are organized by function (frontend, backend, DBA), the architecture will have those boundaries (layered monolith).
- If teams are autonomous and own domains, the architecture becomes service-oriented.

### Team topologies (Team Topologies, Skelton & Pais)

| Topology | Description |
|----------|-------------|
| **Stream-aligned team** | Owns a flow of work end-to-end (e.g., checkout) |
| **Platform team** | Builds internal platforms (CI/CD, observability) used by others |
| **Complicated-subsystem team** | Owns complex, knowledge-heavy subsystems |
| **Enabling team** | Helps other teams adopt capabilities |

### Recommendation

Align service boundaries with team boundaries. Each service should be owned by one stream-aligned team end-to-end (code, deploy, operate).

---

## 12. Migration: The Strangler Fig Pattern

### Concept

Gradually replace a monolith by routing new functionality to services, letting the monolith "wither" like a fig tree strangling a host tree.

```
Traffic router:
  /new-feature  ───► New Service
  /everything   ───► Monolith (shrinks over time)
```

### Steps

1. Identify a bounded domain to extract (low risk, clear boundary).
2. Build the new service alongside the monolith.
3. Route traffic for that domain to the new service (feature flag or router).
4. De-duplicate: remove the old code from the monolith.
5. Repeat for the next domain.

### Strangler fig anti-patterns

- Extracting too many services at once ("distributed monolith").
- No clear ownership of shared data.
- Keeping the monolith and services in sync with dual writes indefinitely.
- Forgetting to decommission the monolith code.

### Alternative: modular monolith first

If you're not ready for microservices, build a modular monolith with clean boundaries. It's easier to extract a module into a service later than to untangle a big ball of mud.

---

## 13. When to Choose Each Style

| Scenario | Recommendation |
|----------|----------------|
| New product, unknown requirements | Monolith |
| Small team (< 15) | Monolith |
| Low traffic, simple domain | Monolith |
| Large team (50+), autonomous squads | Microservices |
| Clear, stable bounded domains | Microservices |
| Different scaling needs per domain | Microservices |
| Need tech heterogeneity | Microservices |
| High consistency across many entities | Monolith (or modular monolith) |
| Limited DevOps/SRE capacity | Monolith |
| Uncertain about microservices | Modular monolith |

### Decision checklist

- [ ] Team size justifies service ownership overhead?
- [ ] Domain boundaries are clear and stable?
- [ ] Can we operate distributed tracing, service discovery, CI/CD per service?
- [ ] Do we truly need independent deployment/scaling?
- [ ] Are we okay with eventual consistency?
- [ ] If no to most: stay with monolith/modular monolith.

---

## 14. Anti-Patterns

| Anti-pattern | Problem | Fix |
|--------------|---------|-----|
| **Distributed monolith** | Services deployed independently but tightly coupled (shared DB, sync calls) | Decouple data, use async where possible |
| **Nano-services** | Services too small (one endpoint each) | Too much overhead; merge |
| **Shared database** | Couples services, breaks ownership | Database per service |
| **Sync chains** | A→B→C→D synchronous; slow and fragile | Async events, timeouts, circuit breakers |
| **No service boundaries** | Monolith disguised as services | Enforce boundaries, separate repos |
| **Big-bang migration** | Rewrite everything at once | Strangler fig, incremental |
| **Ignoring operations** | No observability, no automation | Invest in platform early |

---

## 15. Practical Examples

### 15.1 Monolith structure (Java Spring)

```
com.example.app
├── order/
│   ├── OrderController.java
│   ├── OrderService.java
│   └── OrderRepository.java
├── user/
│   ├── UserController.java
│   └── UserRepository.java
└── App.java (single entry point)
```

One database, one JAR, one deployment.

### 15.2 Microservices structure

```
orders-service/
├── src/
├── Dockerfile
├── pipeline.yaml
└── orders.db (PostgreSQL)

users-service/
├── src/
├── Dockerfile
├── pipeline.yaml
└── users.db (PostgreSQL)

api-gateway/
├── routes to orders-service, users-service
└── Dockerfile
```

Each service has its own repo, pipeline, database, and deploy cycle. Communication via REST/gRPC and events.

### 15.3 Strangler fig traffic routing (Nginx)

```nginx
upstream monolith { server monolith:8080; }
upstream orders_service { server orders:8080; }

server {
    location /api/orders/ {
        proxy_pass http://orders_service;   # new service
    }
    location / {
        proxy_pass http://monolith;         # legacy
    }
}
```

Gradually move more routes to `orders_service` as functionality migrates.

### 15.4 Saga with outbox (pseudo-code)

```java
// OrderService: local transaction saves order + outbox event
@Transactional
public void placeOrder(Order order) {
    orderRepository.save(order);
    outboxRepository.save(new OutboxEvent("OrderPlaced", order));
}

// Separate relay publishes outbox events to Kafka
// PaymentService consumes "OrderPladed", charges, publishes "PaymentCompleted"
// OrderService consumes "PaymentCompleted", marks order PAID
// On failure: compensating transaction cancels order
```

---

## 16. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is a monolith?**
**A:** A monolith is a single application where all features run in one codebase and are deployed as one artifact, typically sharing one database.

---

**Q2. What are microservices?**
**A:** Microservices are small, independently deployable services, each owning a bounded domain and its data, communicating over the network.

---

**Q3. What is a modular monolith?**
**A:** A modular monolith is one deployable unit with strict internal module boundaries (separate packages, logical schemas), combining simple deployment with clean separation.

---

**Q4. What is Conway's Law?**
**A:** Conway's Law states that system architecture reflects organizational communication structure; team boundaries tend to become module or service boundaries.

---

**Q5. What is a bounded domain?**
**A:** A bounded domain is a cohesive business area with clear boundaries (e.g., orders, payments), used to define service or module scope in domain-driven design.

---

**Q6. What is database per service?**
**A:** Each microservice owns its database and other services access it only through the service's API, never directly.

---

**Q7. What is synchronous communication?**
**A:** Synchronous communication is when the caller waits for a response (HTTP, gRPC); both services must be available at the same time.

---

**Q8. What is asynchronous communication?**
**A:** Asynchronous communication uses messages/events through a broker; the sender doesn't wait, enabling decoupling and load leveling.

---

**Q9. What is eventual consistency?**
**A:** Eventual consistency means data across services converges over time rather than being immediately consistent (no distributed ACID transactions).

---

**Q10. What is the strangler fig pattern?**
**A:** The strangler fig pattern is gradually replacing a monolith by routing new functionality to services while the monolith shrinks over time.

---

**Q11. What is an API gateway?**
**A:** An API gateway is a single entry point that routes client requests to the appropriate backend services, handling authentication, rate limiting, and routing.

---

**Q12. What is a circuit breaker?**
**A:** A circuit breaker stops calling a failing service after a threshold of errors, preventing cascading failures and allowing recovery.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between scaling a monolith and scaling microservices?**
**A:** A monolith scales as a whole (run more copies of everything); microservices let you scale only the services under load.

---

**Q14. What is the two-pizza team rule?**
**A:** A service should be small enough to be owned by a team that can be fed by two pizzas (~6–10 people), keeping ownership clear and communication overhead low.

---

**Q15. What is a distributed transaction?**
**A:** A distributed transaction spans multiple services/databases. Since ACID across services is impractical, use sagas with compensating actions instead.

---

**Q16. What is a compensating transaction?**
**A:** A compensating transaction undoes the effects of a prior step in a saga (e.g., refund a payment if inventory reservation fails).

---

**Q17. What is an outbox pattern?**
**A:** The outbox pattern saves events in the same database transaction as the business change, then a relay publishes them to a message broker, ensuring atomicity.

---

**Q18. What is CQRS?**
**A:** CQRS (Command Query Responsibility Segregation) separates write and read models, often with different data stores optimized for each.

---

**Q19. What is event sourcing?**
**A:** Event sourcing stores state as an immutable sequence of events; current state is derived by replaying events, giving full audit and replay capability.

---

**Q20. What is a service mesh?**
**A:** A service mesh (Istio, Linkerd) is a dedicated infrastructure layer handling service-to-service communication: retries, timeouts, mTLS, observability.

---

**Q21. What is an anti-corruption layer?**
**A:** An anti-corruption layer translates between two systems' data models so one service's domain doesn't leak into another's (common during migration).

---

**Q22. What is consumer-driven contract testing?**
**A:** The consumer defines the API contract it needs; the provider verifies it can fulfill it (Pact), allowing independent evolution.

---

**Q23. What is a canary deployment?**
**A:** A canary deployment routes a small percentage of traffic to a new version, monitors it, then gradually increases traffic if healthy.

---

**Q24. What is blue-green deployment?**
**A:** Blue-green deployment runs two identical environments and switches traffic from the old (blue) to the new (green), enabling instant rollback.

---

**Q25. What is a feature flag?**
**A:** A feature flag toggles functionality at runtime, letting you deploy code dark and enable it separately from deployment.

---

**Q26. What is a distributed monolith?**
**A:** A distributed monolith is a set of services that are technically separate but tightly coupled (shared database, synchronous chains), giving microservice complexity without benefits.

---

**Q27. What is team topology?**
**A:** Team topology is the intentional organization of teams (stream-aligned, platform, enabling, complicated-subsystem) to match architecture and flow of work.

---

**Q28. What is an enabling team?**
**A:** An enabling team helps other teams adopt capabilities (e.g., observability, security) rather than owning a product domain.

---

**Q29. What is domain-driven design (DDD)?**
**A:** DDD is an approach to software design focused on the core domain, using bounded domains, ubiquitous language, and strategic partitioning.

---

**Q30. What is a generic subdomain?**
**A:** A generic subdomain is needed but not differentiating (e.g., authentication, email); consider buying or using SaaS rather than building.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you handle distributed transactions without 2PC?**
**A:** Use sagas: a sequence of local transactions, each with a compensating action. Orchestrate centrally or choreograph via events. Accept eventual consistency.

---

**Q32. What is the CAP theorem and what does it mean for microservices?**
**A:** CAP: Consistency, Availability, Partition tolerance — pick two during a partition. Microservices over networks choose availability or consistency per operation; design for partitions.

---

**Q33. What is the PACELC theorem extension?**
**A:** PACELC extends CAP: if Partition (P), choose Availability (A) or Consistency (C); else (E), choose Latency (L) or Consistency (C). Microservices typically trade latency for availability.

---

**Q34. What is idempotency and why is it critical in microservices?**
**A:** Idempotency means repeating an operation has the same effect as once. Critical because network retries and message redelivery cause duplicate processing.

---

**Q35. How do you version microservice APIs without breaking clients?**
**A:** Additive changes only (new optional fields), version in URL or header (`/v1/`, `/v2/`), support old versions for a deprecation window, communicate sunset dates.

---

**Q36. What is an idempotency key?**
**A:** A client-generated unique ID sent with a request so the server can detect and ignore duplicate processing.

---

**Q37. How do you debug a request across 10 services?**
**A:** Use distributed tracing with a propagated `trace_id`; find the trace, inspect span durations, correlate logs by `trace_id`, and identify the slow/failing span.

---

**Q38. What is bulkheading and why use it?**
**A:** Bulkheading isolates resources (thread pools, connections) per downstream service so a failure in one doesn't exhaust resources for others.

---

**Q39. What is load shedding?**
**A:** Load shedding rejects or drops requests when the system is overloaded, protecting core functionality instead of failing everything slowly.

---

**Q40. How do you decide service boundaries?**
**A:** By bounded domain, data ownership, change frequency, team ownership, and failure domain. Services that change together stay together; one team owns a service end-to-end.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your monolith is hard to deploy because any change risks breaking everything. How do you start decomposing?**
**A:**
1. Identify a bounded domain with a clear boundary and low coupling (e.g., notifications, reporting).
2. Build it as a modular monolith first (separate package/schema) to validate the boundary.
3. Extract it into its own service behind an API gateway/route.
4. Route traffic for that domain to the new service via strangler fig.
5. Decommission the monolith code for that domain.
6. Repeat with the next domain; don't extract everything at once.

---

**Q42. Two services need shared data (customer profile). How do you model this without a shared database?**
**A:**
1. Choose one service as owner of customer data (e.g., Users service).
2. Other services access it via the Users service API (synchronous) or subscribe to customer events and maintain a read-only copy (asynchronous, eventual consistency).
3. The owning service is the source of truth; copies are caches, refreshed via events (`CustomerUpdated`).
4. Avoid cross-service database joins; accept eventual consistency for read copies.

---

**Q43. A downstream service is slow and causing timeouts that cascade through your system. What do you do?**
**A:**
1. Add timeouts to all outbound calls so they fail fast.
2. Add circuit breakers to the downstream service: open after N failures, fail fast for a window, then half-open to test recovery.
3. Add bulkheads: separate thread pools/connection pools per downstream service.
4. Add retries with exponential backoff and jitter (only idempotent calls).
5. Add load shedding: reject new requests when saturated.
6. Monitor downstream latency and error rate; scale or fix the slow service.

---

**Q44. You need to refactor a monolith but the team is split between "extract microservices now" and "stay monolith". How do you decide?**
**A:**
1. Assess team size, domain clarity, and operational maturity (observability, CI/CD, SRE).
2. If the team is small or the domain is unclear, stay with a modular monolith with enforced boundaries.
3. If you have large autonomous teams, clear domains, and ops capacity, extract services incrementally via strangler fig.
4. Set a decision framework: extract when deployment coupling or scaling granularity becomes a measurable pain.
5. Revisit quarterly; architecture evolves with the organization.

---

**Q45. Your services communicate synchronously in a long chain (A→B→C→D), and a failure in D fails A. How do you redesign?**
**A:**
1. Identify which steps are truly needed synchronously (user waits) vs. asynchronously (can happen later).
2. Convert non-critical steps to events (A publishes, B/C/D consume independently).
3. For synchronous steps, add timeouts, circuit breakers, and bulkheads.
4. Consider an API gateway or orchestration service to manage the flow with retries and fallbacks.
5. Add distributed tracing to find the slowest link.
6. Re-architect so A responds quickly and background work happens async.

---

## 17. Glossary

| Term | Meaning |
|------|---------|
| **Monolith** | Single deployable application with all features in one codebase. |
| **Microservice** | Small, independently deployable service owning a bounded domain and data. |
| **Modular monolith** | One artifact with strict internal module boundaries. |
| **Bounded domain** | Cohesive business area with clear boundaries (DDD). |
| **Database per service** | Each service owns its data; others access via API. |
| **Saga** | Distributed transaction as local transactions with compensating actions. |
| **Outbox** | Events saved in same DB transaction, then published. |
| **CQRS** | Separate write and read models. |
| **Event sourcing** | State stored as an immutable event log. |
| **Strangler fig** | Gradual migration from monolith to services by routing new functionality. |
| **API gateway** | Single entry point routing requests to services. |
| **Service mesh** | Infrastructure layer for service-to-service communication (Istio, Linkerd). |
| **Circuit breaker** | Stops calling a failing service to prevent cascading failure. |
| **Bulkhead** | Isolates resources per downstream service. |
| **Load shedding** | Rejects requests under overload to protect the system. |
| **Conway's Law** | Architecture reflects organizational communication structure. |
| **Eventual consistency** | Data converges over time across services. |
| **Idempotency key** | Client-generated ID to detect duplicate processing. |

---

## 18. Further Reading

- *Monolith to Microservices* — Sam Newman
- *Building Microservices* — Sam Newman
- *Domain-Driven Design* — Eric Evans
- *Team Topologies* — Matthew Skelton & Manuel Pais
- *Designing Data-Intensive Applications* — Martin Kleppmann
- [Microservices.io — Patterns](https://microservices.io/patterns/)
- [Martin Fowler — Microservices](https://martinfowler.com/articles/microservices.html)
- [Strangler Fig Pattern — Microsoft Learn](https://learn.microsoft.com/en-us/azure/architecture/patterns/strangler-fig)
- [CNCF Cloud Native Landscape](https://landscape.cncf.io/)

---

### ✅ Summary

> **Monoliths** are simple to deploy, transact, and debug — ideal for early-stage products and small teams. **Microservices** offer independent deployment, scaling, and fault isolation at the cost of operational complexity, distributed data, and eventual consistency. **Modular monoliths** sit in between: one artifact with enforced boundaries, a practical stepping stone. Choose by team size, domain clarity, and operational maturity — not fashion. Decompose by bounded domain, own data per service, communicate via sync (request-response) or async (events), use sagas for distributed transactions, and migrate incrementally via the strangler fig pattern. Align service boundaries with team boundaries (Conway's Law), and only extract services when the pain justifies the complexity.

*End of document.*
