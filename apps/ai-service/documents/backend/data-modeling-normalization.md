---
title: Data Modeling & Normalization
topic: data-modeling
role: backend
license_note: Original engineering handbook material.
---

# Data Modeling & Normalization — A Complete Guide

> **Author's note:** This document is a self-contained reference on data modeling and normalization for backend engineers. It covers entity-relationship modeling, cardinality, normal forms (1NF through BCNF), denormalization patterns, dimensional modeling, schema evolution, and how to choose between normalized and denormalized designs. It assumes familiarity with SQL basics but goes deep enough to be useful for designing production database schemas. Cross-references the Databases & SQL handbook where topics overlap. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Data Modeling](#1-introduction-to-data-modeling)
2. [Entity-Relationship Modeling (ER Modeling)](#2-entity-relationship-modeling-er-modeling)
3. [Cardinality and Relationship Types](#3-cardinality-and-relationship-types)
4. [Normal Forms: 1NF to BCNF](#4-normal-forms-1nf-to-bcnf)
5. [Normalization Step-by-Step Example](#5-normalization-step-by-step-example)
6. [Functional Dependencies](#6-functional-dependencies)
7. [Denormalization: When and Why](#7-denormalization-when-and-why)
8. [Common Denormalization Patterns](#8-common-denormalization-patterns)
9. [Dimensional Modeling: Star and Snowflake Schemas](#9-dimensional-modeling-star-and-snowflake-schemas)
10. [Entity Subtypes and Inheritance Modeling](#10-entity-subtypes-and-inheritance-modeling)
11. [Modeling State and History](#11-modeling-state-and-history)
12. [Schema Evolution and Migration Strategy](#12-schema-evolution-and-migration-strategy)
13. [Data Integrity Rules Beyond Normalization](#13-data-integrity-rules-beyond-normalization)
14. [Choosing Normalized vs. Denormalized Design](#14-choosing-normalized-vs-denormalized-design)
15. [Anti-Patterns in Data Modeling](#15-anti-patterns-in-data-modeling)
16. [Practical Examples](#16-practical-examples)
17. [Questions & Answers](#17-questions--answers)
18. [Glossary](#18-glossary)
19. [Further Reading](#19-further-reading)

---

## 1. Introduction to Data Modeling

**Data modeling** is the process of defining how data is structured, stored, related, and constrained in a database. A good data model reflects the business domain accurately, enforces integrity, supports the required queries efficiently, and can evolve as requirements change.

### Goals of data modeling

| Goal | Description |
|------|-------------|
| **Accuracy** | The model faithfully represents real-world entities and business rules |
| **Integrity** | Invalid data cannot be stored (constraints, types, relationships) |
| **Query efficiency** | Common queries are simple and performant |
| **Evolvability** | The schema can change without catastrophic rewrites |
| **Understandability** | Developers and analysts can reason about the model |

### The cost of a bad model

- Data anomalies (insert, update, delete anomalies)
- Inconsistent data (same fact stored two ways, values disagree)
- Complex, fragile queries with many joins
- Schema migrations that lock tables for hours
- Business logic leaking into application code because the schema can't express constraints

> **Principle:** Model the domain first, then optimize for access patterns. A schema that doesn't reflect the domain will constantly fight you.

---

## 2. Entity-Relationship Modeling (ER Modeling)

ER modeling is a graphical technique for designing databases. It identifies **entities**, their **attributes**, and the **relationships** between them.

### ER diagram components

```
┌─────────────┐           ┌─────────────┐
│   Entity    │           │   Entity    │
│  (rectangle)│           │  (rectangle)│
│             │           │             │
│ - attributes│           │ - attributes│
└──────┬──────┘           └──────┬──────┘
       │                          │
       └─────── relationship ─────┘
             (diamond or line)
```

| Component | Symbol | Meaning |
|-----------|--------|---------|
| **Entity** | Rectangle | A thing in the domain (User, Order, Product) |
| **Attribute** | Oval / listed inside | A property (email, total_price) |
| **Primary key** | Underlined attribute | Unique identifier |
| **Relationship** | Diamond / line | Association between entities |
| **Cardinality** | Notation on line | 1:1, 1:N, M:N |

### Example ER model: e-commerce

```
┌──────────┐       ┌───────────┐       ┌───────────┐
│ Customer │       │  Order    │       │  Product  │
├──────────┤       ├───────────┤       ├───────────┤
│ id *     │1      │ id *      │       │ id *      │
│ email    │       │ customer_ │       │ name      │
│ name     │───────│_id FK     │       │ price     │
│ address  │  N    │ total     │       │ sku       │
└──────────┘       │ status    │       └─────▲─────┘
                   └───────────┘             │
                             N              │ 1
                                             │
                                   ┌────────▼─────────┐
                                   │ OrderItem        │
                                   ├───────────┐      │
                                   │ id *      │      │
                                   │ order_id FK│─────┴── many order items per order
                                   │ product_idFK│────┴── many order items per product
                                   │ quantity    │
                                   │ unit_price  │
                                   └─────────────┘
```

### Translating ER to SQL

```sql
CREATE TABLE customers (
    id      BIGSERIAL PRIMARY KEY,
    email   VARCHAR(255) NOT NULL UNIQUE,
    name    VARCHAR(200) NOT NULL,
    address TEXT
);

CREATE TABLE products (
    id   BIGSERIAL PRIMARY KEY,
    sku  VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(200) NOT NULL,
    price NUMERIC(10,2) NOT NULL CHECK (price >= 0)
);

CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers(id),
    total       NUMERIC(12,2) NOT NULL DEFAULT 0,
    status      VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    id         BIGSERIAL PRIMARY KEY,
    order_id   BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id),
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0),
    UNIQUE (order_id, product_id)
);
```

> Note the `UNIQUE (order_id, product_id)` — prevents the same product from appearing twice on one order line. This is a business rule captured as a constraint.

---

## 3. Cardinality and Relationship Types

Cardinality defines how many instances of one entity relate to instances of another.

### 1:1 (one-to-one)

Each instance of A relates to exactly one instance of B, and vice versa.

| Example | Modeling approach |
|---------|-------------------|
| User ↔ UserProfile | Same table, or separate table sharing PK |
| Person ↔ Passport | Separate table with 1:1 FK + UNIQUE |

```sql
-- UserProfile shares the user's primary key
CREATE TABLE user_profiles (
    user_id  BIGINT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    bio      TEXT,
    avatar_url VARCHAR(500)
);
```

> **When to split into 1:1:** when the optional attributes are rarely accessed (e.g., profile bio), storing them separately keeps the main table narrow and fast.

### 1:N (one-to-many)

One instance of A relates to many instances of B; each B relates to one A.

| Example | Modeling |
|---------|----------|
| Customer → Orders | `orders.customer_id` references `customers.id` |
| Department → Employees | `employees.department_id` references `departments.id` |

This is the most common relationship. Model it with a foreign key on the "many" side.

### M:N (many-to-many)

Many instances of A relate to many instances of B. Cannot be modeled with a single foreign key — needs a **junction table** (associative entity).

| Example | Modeling |
|---------|----------|
| Students ↔ Courses | `enrollments(student_id, course_id)` |
| Products ↔ Tags | `product_tags(product_id, tag_id)` |
| Users ↔ Roles | `user_roles(user_id, role_id)` |

```sql
CREATE TABLE enrollments (
    student_id BIGINT NOT NULL REFERENCES students(id),
    course_id  BIGINT NOT NULL REFERENCES courses(id),
    enrolled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    grade      VARCHAR(2),
    PRIMARY KEY (student_id, course_id)
);
```

### Relationship attributes

Attributes sometimes belong to the relationship, not the entities (e.g., `enrolled_at`, `grade` in enrollments). These go in the junction table.

---

## 4. Normal Forms: 1NF to BCNF

Normalization is a formal process for removing redundancy and anomalies. Each normal form builds on the previous.

| Normal Form | Informal requirement |
|-------------|----------------------|
| **1NF** | Atomic values; no repeating groups; every row unique |
| **2NF** | 1NF + no partial dependency (non-key column depends on whole PK) |
| **3NF** | 2NF + no transitive dependency (non-key depends only on key) |
| **BCNF** | 3NF + every determinant is a candidate key |

### 1NF (First Normal Form)

Each column contains atomic (indivisible) values. No lists, no repeated column groups.

**Violation:**
```
orders
id | customer | products
1  | Alice    | Widget, Gadget, Doodad   ← not atomic
```

**Fix:**
```
orders         order_items
id | customer  id | order_id | product | qty
1  | Alice    1  | 1        | Widget  | 2
                     1  | 1        | Gadget  | 1
                     1  | 1        | Doodad  | 3
```

### 2NF (Second Normal Form)

Applies to tables with composite primary keys. No non-key attribute may depend on only part of the key.

**Violation:**
```
order_items (PK: order_id, product_id)
order_id | product_id | customer_name   ← depends only on order_id
1        | 101        | Alice
1        | 102        | Alice           ← repeated
```

**Fix:** Move `customer_name` to an `orders` table keyed by `order_id` alone.

### 3NF (Third Normal Form)

No transitive dependencies: a non-key column must not depend on another non-key column.

**Violation:**
```
orders (PK: id)
id | customer_id | customer_zone   ← zone depends on customer, not directly on order id
1  | 42          | West
2  | 42          | West            ← repeated
```

**Fix:** Move `customer_zone` to a `customers` table keyed by `customer_id`.

### BCNF (Boyce-Codd Normal Form)

Stronger than 3NF. Every determinant (column that determines another) must be a candidate key.

**Classic BCNF violation:**
```
teaching (PK: student, subject)
student | subject | teacher        ← teacher determines subject
Alice   | Math    | Smith
Alice   | Physics | Jones
Bob     | Math    | Smith
```
`teacher → subject` (a teacher teaches one subject), but `{teacher}` is not a candidate key. Split into:
- `teaching(student, teacher)`
- `teaches(teacher, subject)`

> **Pragmatic note:** 3NF is usually sufficient. BCNF violations are rare in practice but worth knowing when you see circular or overlapping candidate keys.

---

## 5. Normalization Step-by-Step Example

Starting from a flat, denormalized report:

```
reports (flat)
order_id | order_date | customer_name | customer_email | product_sku | product_name | qty | unit_price | total
101      | 2024-01-05 | Alice         | a@x.com        | W-01        | Widget       | 2   | 49.99      | 99.98
101      | 2024-01-05 | Alice         | a@x.com        | G-02        | Gadget       | 1   | 49.99      | 49.99
102      | 2024-01-06 | Bob           | b@x.com        | W-01        | Widget       | 1   | 49.99      | 49.99
```

Problems: customer info repeated per line; product info repeated; `total` is derivable (violates "store derived data" caution).

### Step 1 — 1NF

Already atomic per column, but `total` is derivable. Split into tables.

### Step 2 — Identify entities

- `orders` (order_id, order_date, customer_id)
- `customers` (customer_id, customer_name, customer_email)
- `products` (product_sku, product_name, unit_price)
- `order_lines` (order_id, product_sku, qty)

### Step 3 — 2NF and 3NF

All non-key columns depend on the whole key, nothing transitively. Result:

```sql
CREATE TABLE customers (
    customer_id BIGSERIAL PRIMARY KEY,
    customer_name VARCHAR(200) NOT NULL,
    customer_email VARCHAR(255) NOT NULL UNIQUE
);

CREATE TABLE products (
    product_sku VARCHAR(50) PRIMARY KEY,
    product_name VARCHAR(200) NOT NULL,
    unit_price NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0)
);

CREATE TABLE orders (
    order_id BIGSERIAL PRIMARY KEY,
    order_date DATE NOT NULL,
    customer_id BIGINT NOT NULL REFERENCES customers(customer_id)
);

CREATE TABLE order_lines (
    order_id BIGINT NOT NULL REFERENCES orders(order_id),
    product_sku VARCHAR(50) NOT NULL REFERENCES products(product_sku),
    qty INTEGER NOT NULL CHECK (qty > 0),
    PRIMARY KEY (order_id, product_sku)
);
```

Anomalies eliminated:
- **Insert anomaly:** can add a customer without orders ✅
- **Update anomaly:** change Alice's email in one row ✅
- **Delete anomaly:** delete an order without losing the customer ✅

---

## 6. Functional Dependencies

A **functional dependency** `X → Y` means: for a given value of X, Y is always determined.

| Notation | Meaning |
|----------|---------|
| `student_id → name` | A student ID determines one name |
| `{order_id, product_sku} → qty` | Order + product determines quantity |
| `teacher → subject` | A teacher teaches exactly one subject |

### Armstrong's axioms (basis for reasoning)

| Axiom | Meaning |
|-------|---------|
| Reflexivity | If Y ⊆ X, then X → Y |
| Augmentation | If X → Y, then XZ → YZ |
| Transitivity | If X → Y and Y → Z, then X → Z |

### Candidate keys

A **candidate key** is a minimal set of attributes that determines all other attributes. A table may have multiple candidate keys; one is chosen as the primary key.

Example: `orders` could have candidate keys `{order_id}` and `{order_number}` (if both unique). Choose one as PK; mark the other `UNIQUE`.

### Why this matters for normalization

Normal forms are defined in terms of functional dependencies:
- 2NF: every non-key attribute is fully functionally dependent on the whole PK.
- 3NF: every non-key attribute is non-transitively dependent on the PK.
- BCNF: every determinant is a superkey.

You don't need to prove normal forms by hand daily, but understanding FDs helps you spot denormalization and redundancy.

---

## 7. Denormalization: When and Why

**Denormalization** intentionally introduces redundancy to improve read performance or simplify queries. It trades write complexity and consistency risk for read speed.

| Reason | Example |
|--------|---------|
| Read performance | Store `order_total` on orders instead of summing lines |
| Avoid joins | Embed `customer_name` on orders for a fast order list |
| Pre-computed aggregates | Store `comment_count` on posts |
| Historical snapshots | Store `product_price_snapshot` on order lines (price may change later) |
| Caching expensive calculations | Store `average_rating` on products |

### The consistency cost

Denormalized data can become stale. You must keep copies in sync via:
- Application logic (update both tables in one transaction)
- Database triggers
- Change data capture (CDC)
- Event-driven updates (outbox pattern)

```sql
-- Denormalized: total cached on orders
CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    customer_id BIGINT NOT NULL REFERENCES customers(id),
    total       NUMERIC(12,2) NOT NULL DEFAULT 0,   -- cached
    ...
);

-- Keep in sync when a line item changes
CREATE OR REPLACE FUNCTION refresh_order_total()
RETURNS TRIGGER AS $$
BEGIN
    UPDATE orders
    SET total = (SELECT COALESCE(SUM(unit_price * qty), 0)
                 FROM order_lines WHERE order_id = NEW.order_id)
    WHERE id = NEW.order_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_order_total
AFTER INSERT OR UPDATE OR DELETE ON order_lines
FOR EACH ROW EXECUTE FUNCTION refresh_order_total();
```

> **Rule:** Denormalize only when measurements show a real problem. Document every denormalized field and its sync mechanism.

---

## 8. Common Denormalization Patterns

| Pattern | Description | Example |
|---------|-------------|---------|
| **Summary table** | Pre-aggregated table for dashboards | `daily_sales(date, total)` |
| **Wide table (flattened)** | Join results materialized into one table | `order_summary` with customer + order + item |
| **JSONB document** | Store semi-structured data alongside | `orders.meta JSONB` for custom attributes |
| **Snapshot column** | Store a point-in-time copy | `order_lines.price_snapshot` |
| **Counter column** | Incremented counter instead of counting | `posts.comment_count` |
| **Materialized view** | DB-managed pre-computed query | `CREATE MATERIALIZED VIEW ...` |

### Materialized view example

```sql
-- Expensive aggregation pre-computed
CREATE MATERIALIZED VIEW product_sales_summary AS
SELECT p.id, p.name, COUNT(o.id) AS order_count, SUM(o.total) AS revenue
FROM products p
LEFT JOIN orders o ON o.product_id = p.id
GROUP BY p.id, p.name;

-- Refresh periodically (not automatic on writes)
REFRESH MATERIALIZED VIEW product_sales_summary;
```

| Benefit | Trade-off |
|---------|-----------|
| Instant reads of expensive aggregations | Data is stale until refreshed |
| Reduces load on base tables | Extra storage, refresh overhead |

---

## 9. Dimensional Modeling: Star and Snowflake Schemas

Dimensional modeling is used in analytics/OLAP (read-heavy), as opposed to OLTP (write-heavy, normalized).

### Star schema

A central **fact table** surrounded by **dimension tables**.

```
                    ┌───────────┐
                    │   Date    │
                    │  (dim)    │
                    └─────▲─────┘
                          │
┌──────────┐     ┌────────┴────────┐     ┌──────────┐
│ Product  │─────│   Sales       │─────│  Store   │
│  (dim)   │     │  (fact)       │     │  (dim)   │
└──────────┘     │               │     └──────────┘
                 └──────────┬────┘
                            │
                    ┌───────▼───────┐
                    │   Customer    │
                    │   (dim)       │
                    └───────────────┘
```

**Fact table:** `sales(sale_id, date_id, product_id, store_id, customer_id, quantity, amount)` — foreign keys to dimensions, plus measures.

**Dimension tables:** `date`, `product`, `store`, `customer` — denormalized, descriptive attributes.

```sql
-- Fact table
CREATE TABLE sales (
    sale_id    BIGSERIAL PRIMARY KEY,
    date_id    INT NOT NULL REFERENCES dim_date(date_id),
    product_id INT NOT NULL REFERENCES dim_product(product_id),
    store_id   INT NOT NULL REFERENCES dim_store(store_id),
    customer_id INT NOT NULL REFERENCES dim_customer(customer_id),
    quantity   INT NOT NULL,
    amount     NUMERIC(12,2) NOT NULL
);

-- Dimension (denormalized intentionally)
CREATE TABLE dim_product (
    product_id    INT PRIMARY KEY,
    sku           VARCHAR(50),
    name          VARCHAR(200),
    category      VARCHAR(100),
    brand         VARCHAR(100)
);
```

### Snowflake schema

Dimensions are further normalized (e.g., `dim_product` → `dim_category`). Saves space but adds joins. Star schema is usually preferred for OLAP because fewer joins = faster queries and simpler BI tooling.

| Star | Snowflake |
|------|-----------|
| Denormalized dimensions | Normalized dimensions |
| Fewer joins, faster reads | More joins, slower reads |
| More storage (redundancy) | Less storage |
| Simpler for BI tools | More complex |

> **Guideline:** Use normalized 3NF for OLTP (transactional systems). Use star schema for OLAP (analytics/reporting).

---

## 10. Entity Subtypes and Inheritance Modeling

When entities share common attributes but also have type-specific attributes.

| Approach | SQL example | Pros | Cons |
|----------|-------------|------|------|
| **Single Table Inheritance** | One `payments` table with `type` column and nullable type-specific columns | Simple, one query | Many NULLs, no type-specific constraints |
| **Class Table Inheritance** | `payments` base + `card_payments`, `bank_payments` subtype tables | Clean constraints, no NULLs | Multiple joins |
| **Concrete Table Inheritance** | Separate `card_payments`, `bank_payments` tables, no base | No NULLs, no join for type queries | Duplicated common columns |

### Class table inheritance (recommended)

```sql
CREATE TABLE payments (
    id          BIGSERIAL PRIMARY KEY,
    amount      NUMERIC(12,2) NOT NULL,
    currency    VARCHAR(3) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    type        VARCHAR(20) NOT NULL
        CHECK (type IN ('card', 'bank', 'wallet'))
);

CREATE TABLE card_payments (
    id          BIGINT PRIMARY KEY REFERENCES payments(id) ON DELETE CASCADE,
    card_last4  CHAR(4) NOT NULL,
    card_type   VARCHAR(20) NOT NULL
);

CREATE TABLE bank_payments (
    id          BIGINT PRIMARY KEY REFERENCES payments(id) ON DELETE CASCADE,
    bank_name   VARCHAR(100) NOT NULL,
    account_last4 CHAR(4) NOT NULL
);
```

### Discriminator column

A `type` column tells the application which subtype table to join. Some ORMs call this a "discriminator".

---

## 11. Modeling State and History

### Current state vs. history

An OLTP schema often stores only current state. But business questions need history: "What was the price when this order was placed?", "Who changed this record and when?"

### Pattern 1: Snapshot columns (point-in-time copy)

```sql
CREATE TABLE order_lines (
    id             BIGSERIAL PRIMARY KEY,
    order_id       BIGINT NOT NULL REFERENCES orders(id),
    product_sku    VARCHAR(50) NOT NULL,
    product_name   VARCHAR(200) NOT NULL,   -- snapshot
    unit_price     NUMERIC(10,2) NOT NULL,   -- snapshot at order time
    qty            INTEGER NOT NULL
);
```

If the product price changes later, the order line retains the historical price.

### Pattern 2: Audit table / history table

```sql
CREATE TABLE order_audit (
    id           BIGSERIAL PRIMARY KEY,
    order_id     BIGINT NOT NULL,
    changed_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    changed_by   BIGINT NOT NULL REFERENCES users(id),
    field_name   VARCHAR(50) NOT NULL,
    old_value    TEXT,
    new_value    TEXT
);
```

Populated via triggers or application logic on every update.

### Pattern 3: Temporal tables (system-versioned)

Some databases (SQL Server, MariaDB) support automatic history tables. PostgreSQL does not natively; use extensions or application-managed audit tables.

### Pattern 4: Event sourcing (advanced)

Store an immutable log of events (`OrderPlaced`, `OrderPaid`, `OrderShipped`) rather than just current state. Replay events to reconstruct state. Powerful but operationally complex.

---

## 12. Schema Evolution and Migration Strategy

Schemas change. The goal is to evolve without downtime or data loss.

### Safe vs. unsafe changes

| Change | Safety | Notes |
|--------|--------|-------|
| Add nullable column | ✅ Safe | No existing rows affected |
| Add column with default | ⚠️ Caution | May rewrite table on large tables (depends on DB) |
| Add NOT NULL column (no default) | ❌ Unsafe | Fails on existing rows |
| Drop column | ⚠️ Caution | Ensure no code references it first |
| Rename column | ❌ Unsafe | Breaks existing queries (use add-new/migrate/drop-old) |
| Change column type | ❌ Unsafe | Requires table rewrite; do via new column + backfill |

### Recommended migration flow (expand-contract)

For a column rename `email` → `contact_email`:

1. **Expand:** Add `contact_email` column (nullable).
2. **Migrate:** Backfill data; write to both columns; read from `email`.
3. **Switch:** Read from `contact_email`; write to `contact_email`.
4. **Contract:** Drop `email` column after confirming no dependencies.

### Migration best practices

- Test migrations on a copy of production data.
- Run migrations during low-traffic windows if locking is involved.
- Use online schema change tools for large tables (`gh-ost`, `pt-online-schema-change`, `pg-online-schema-change`).
- Keep migrations idempotent where possible.
- Version-control migration files and review them like application code.
- Always have a rollback plan (and test it).

---

## 13. Data Integrity Rules Beyond Normalization

Normalization handles structural redundancy. Additional integrity rules:

| Rule | Mechanism | Example |
|------|-----------|---------|
| **Domain integrity** | Data types, CHECK constraints | `CHECK (age >= 0)` |
| **Entity integrity** | PRIMARY KEY, NOT NULL | `id BIGSERIAL PRIMARY KEY` |
| **Referential integrity** | FOREIGN KEY, ON DELETE actions | `ORDER LINES.order_id → orders.id` |
| **User-defined integrity** | Triggers, application validation | "An order cannot be cancelled after shipping" |
| **Temporal integrity** | START/END dates, exclusion constraints | Prevent overlapping room reservations |

### Exclusion constraints (PostgreSQL)

```sql
-- Prevent overlapping meeting room bookings
CREATE TABLE bookings (
    room_id   INT NOT NULL,
    start_ts  TIMESTAMPTZ NOT NULL,
    end_ts    TIMESTAMPTZ NOT NULL,
    EXCLUDE USING gist (
        room_id WITH =,
        tstzrange(start_ts, end_ts) WITH &&
    )
);
```

---

## 14. Choosing Normalized vs. Denormalized Design

| Workload | Recommendation |
|----------|---------------|
| OLTP (orders, payments, users) | **Normalized** (3NF) — write integrity matters most |
| OLAP (dashboards, reporting) | **Star schema** — read performance matters most |
| Mixed workload | Normalized core + selective denormalization/materialized views for hot reads |
| Event sourcing / audit | Immutable event store + read projections (denormalized) |

### Decision checklist

- [ ] Is the dominant workload read or write?
- [ ] How many joins does the hottest query need?
- [ ] Can stale data be tolerated for some fields?
- [ ] Do we have a mechanism to keep denormalized copies in sync?
- [ ] Is the schema change frequency high? (Favor normalization for easier evolution)

---

## 15. Anti-Patterns in Data Modeling

| Anti-pattern | Problem | Fix |
|--------------|---------|-----|
| **Entity-Attribute-Value (EAV)** | `entity_id, attr, value` table — no types, no constraints, slow queries | Use proper columns or JSONB for truly dynamic data |
| **Polymorphic associations** | `imageable_id, imageable_type` — no foreign key integrity | Separate tables per type, or a junction table |
| **Storing multiple values in one column** | Comma-separated list in a VARCHAR | Junction table or array type |
| **No primary key** | Duplicate rows, no way to reference rows | Always add `id BIGSERIAL PRIMARY KEY` |
| **Reserved words as names** | Tables named `order`, `user`, `group` | Quote identifiers or rename (`orders`, `app_users`) |
| **Ignoring NULL semantics** | `column = NULL` never true | Use `IS NULL` / `COALESCE` |
| **Storing derived data without sync** | Cached totals drift from reality | Trigger, application sync, or recompute on read |

---

## 16. Practical Examples

### 16.1 E-commerce schema (normalized core)

```sql
CREATE TABLE customers (
    id          BIGSERIAL PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    full_name   VARCHAR(200) NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE products (
    id          BIGSERIAL PRIMARY KEY,
    sku         VARCHAR(50) NOT NULL UNIQUE,
    name        VARCHAR(200) NOT NULL,
    description TEXT,
    price       NUMERIC(10,2) NOT NULL CHECK (price >= 0),
    stock_qty   INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
    active      BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE orders (
    id             BIGSERIAL PRIMARY KEY,
    customer_id    BIGINT NOT NULL REFERENCES customers(id),
    status         VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','paid','shipped','cancelled','refunded')),
    total          NUMERIC(12,2) NOT NULL DEFAULT 0 CHECK (total >= 0),   -- denormalized cache
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_lines (
    id         BIGSERIAL PRIMARY KEY,
    order_id   BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id BIGINT NOT NULL REFERENCES products(id),
    product_name_snapshot VARCHAR(200) NOT NULL,   -- historical snapshot
    unit_price_snapshot   NUMERIC(10,2) NOT NULL,   -- price at order time
    quantity   INTEGER NOT NULL CHECK (quantity > 0),
    UNIQUE (order_id, product_id)
);

-- Denormalized: product category for fast filtering
ALTER TABLE products ADD COLUMN category VARCHAR(100);
CREATE INDEX idx_products_category ON products(category);
```

### 16.2 Star schema for analytics

```sql
-- Fact table
CREATE TABLE fact_sales (
    sale_id      BIGSERIAL PRIMARY KEY,
    date_id      INT NOT NULL,
    product_id   INT NOT NULL,
    store_id     INT NOT NULL,
    quantity     INT NOT NULL,
    amount       NUMERIC(12,2) NOT NULL
);

-- Dimensions (denormalized)
CREATE TABLE dim_date (
    date_id   INT PRIMARY KEY,
    full_date DATE NOT NULL,
    month     INT NOT NULL,
    quarter   INT NOT NULL,
    year      INT NOT NULL
);

CREATE TABLE dim_product (
    product_id INT PRIMARY KEY,
    sku        VARCHAR(50),
    name       VARCHAR(200),
    category   VARCHAR(100),
    brand      VARCHAR(100)
);

-- Typical analytics query (few joins)
SELECT d.year, d.month, p.category, SUM(f.amount) AS revenue
FROM fact_sales f
JOIN dim_date d ON d.date_id = f.date_id
JOIN dim_product p ON p.product_id = f.product_id
GROUP BY d.year, d.month, p.category;
```

### 16.3 History via snapshot columns

```sql
-- Product price can change; order line keeps historical price
INSERT INTO order_lines (order_id, product_id, product_name_snapshot, unit_price_snapshot, quantity)
VALUES (101, 42, 'Widget Pro', 49.99, 2);

-- Later: UPDATE products SET price = 54.99 WHERE id = 42;
-- Order line still shows 49.99 — correct for accounting
```

### 16.4 Migration: expand-contract column rename

```sql
-- Step 1: Expand
ALTER TABLE users ADD COLUMN contact_email VARCHAR(255);

-- Step 2: Backfill
UPDATE users SET contact_email = email WHERE contact_email IS NULL;

-- Step 3: Dual-write in application; read from contact_email; write to both

-- Step 4: Contract (after deploy verified)
ALTER TABLE users DROP COLUMN email;
ALTER TABLE users RENAME COLUMN contact_email TO email;
```

---

## 17. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is data modeling?**
**A:** Data modeling is the process of defining how data is structured, stored, related, and constrained in a database, so it accurately reflects the business domain and supports required queries.

---

**Q2. What is an entity in ER modeling?**
**A:** An entity is a thing in the business domain that has attributes and can be uniquely identified, such as a Customer, Order, or Product.

---

**Q3. What is a primary key?**
**A:** A primary key is a column (or set of columns) that uniquely identifies each row in a table. It cannot be NULL and there is only one per table.

---

**Q4. What is a foreign key?**
**A:** A foreign key is a column in one table that references the primary key of another table, enforcing a relationship between them.

---

**Q5. What is normalization?**
**A:** Normalization is the process of organizing tables to reduce data redundancy and improve integrity by splitting data into related tables (1NF, 2NF, 3NF, BCNF).

---

**Q6. What is denormalization?**
**A:** Denormalization intentionally introduces redundancy (e.g., cached totals, embedded names) to improve read performance, at the cost of write complexity and consistency risk.

---

**Q7. What is a junction table?**
**A:** A junction table (associative entity) resolves a many-to-many relationship by storing pairs of foreign keys, e.g., `enrollments(student_id, course_id)`.

---

**Q8. What is 1NF?**
**A:** First Normal Form requires atomic (indivisible) column values, no repeating groups, and every row uniquely identifiable — typically via a primary key.

---

**Q9. What is a star schema?**
**A:** A star schema is a dimensional model with a central fact table (measures + foreign keys) surrounded by denormalized dimension tables, used for analytics.

---

**Q10. What is a fact table?**
**A:** A fact table in dimensional modeling stores quantitative measures (amount, quantity) and foreign keys to dimensions; each row is an event (a sale, a click).

---

**Q11. What is a dimension table?**
**A:** A dimension table contains descriptive attributes (product name, customer name, date) that contextualize fact table measures.

---

**Q12. What is functional dependency?**
**A:** A functional dependency `X → Y` means that for every value of X, there is exactly one corresponding value of Y (e.g., `student_id → name`).

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between 1:1, 1:N, and M:N relationships?**
**A:** 1:1 — one instance of A relates to one of B. 1:N — one A relates to many B (foreign key on the many side). M:N — many A relate to many B (requires a junction table).

---

**Q14. What is 2NF and when does it apply?**
**A:** 2NF applies to tables with composite primary keys: every non-key attribute must depend on the whole key, not just part of it.

---

**Q15. What is 3NF?**
**A:** 3NF requires 2NF plus no transitive dependencies: a non-key column must depend only on the key, not on another non-key column.

---

**Q16. What is BCNF?**
**A:** BCNF is stricter than 3NF: every determinant (any column that determines another) must be a candidate key.

---

**Q17. What is an insert anomaly?**
**A:** An insert anomaly occurs when you cannot add a fact without adding unrelated data (e.g., cannot add a new customer without also creating an order).

---

**Q18. What is an update anomaly?**
**A:** An update anomaly occurs when changing one fact requires updating many rows, risking inconsistency (e.g., changing a customer's address repeated across 100 orders).

---

**Q19. What is a delete anomaly?**
**A:** A delete anomaly occurs when deleting a row unintentionally loses unrelated information (e.g., deleting the last order for a customer also loses the customer's details).

---

**Q20. What is a candidate key?**
**A:** A candidate key is a minimal set of columns that uniquely identifies a row. A table can have multiple candidate keys; one is chosen as the primary key, others are marked UNIQUE.

---

**Q21. What is a transitive dependency?**
**A:** A transitive dependency occurs when A → B and B → C, so A → C indirectly. In 3NF, non-key attributes must not depend on other non-key attributes.

---

**Q22. What is a surrogate key?**
**A:** A surrogate key is an artificial primary key (e.g., auto-increment `id`) with no business meaning, used instead of a natural key (e.g., email, SSN).

---

**Q23. What is a natural key?**
**A:** A natural key uses real-world attributes to identify a row (e.g., `email`, `ISBN`). It is meaningful but can change, making it a poor primary key candidate.

---

**Q24. What is a composite key?**
**A:** A composite key is a primary key made of multiple columns, e.g., `PRIMARY KEY (order_id, product_sku)` in a junction table.

---

**Q25. What is a slow-changing dimension (SCD)?**
**A:** In dimensional modeling, SCD handles how dimension attributes change over time (Type 1: overwrite, Type 2: add new row with dates, Type 3: add extra column).

---

**Q26. What is the difference between OLTP and OLAP?**
**A:** OLTP (Online Transaction Processing) handles many small writes/reads (orders, payments) — normalized 3NF. OLAP (Online Analytical Processing) handles large read aggregations (dashboards) — star schema.

---

**Q27. What is a materialized view?**
**A:** A materialized view stores the result of a query physically and must be refreshed periodically; it trades data freshness for read speed.

---

**Q28. What is an exclusion constraint?**
**A:** An exclusion constraint guarantees that any two rows satisfy a condition (e.g., no overlapping time ranges for the same room), implemented via GiST indexes in PostgreSQL.

---

**Q29. What is referential integrity?**
**A:** Referential integrity ensures that a foreign key value always references an existing primary key value (or NULL), enforced by foreign key constraints.

---

**Q30. What is schema evolution?**
**A:** Schema evolution is the process of changing a database schema over time (add/drop columns, rename, type changes) while preserving data and minimizing downtime.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you decide between single-table and class-table inheritance?**
**A:** Single-table inheritance (one table, type discriminator, nullable subtype columns) is simpler but allows invalid combinations and has many NULLs. Class-table inheritance (base table + subtype tables) enforces type-specific constraints but requires joins. Use class-table for clean constraints; single-table for simple cases with few subtype attributes.

---

**Q32. What is the expand-contract migration pattern?**
**A:** To change a column without downtime: (1) add the new column, (2) backfill and dual-write, (3) switch reads/writes to the new column, (4) drop the old column. Each step is deployable independently.

---

**Q33. What is event sourcing and how does it relate to data modeling?**
**A:** Event sourcing stores an immutable log of state-changing events rather than just current state. The model becomes an append-only event store; current state is derived by replaying events. Good for audit, hard to query directly (use read projections).

---

**Q34. What is CQRS and how does it affect schema design?**
**A:** CQRS (Command Query Responsibility Segregation) separates write and read models. The write model is normalized for consistency; read models are denormalized projections optimized for queries. They are kept in sync via events.

---

**Q35. What is an EAV anti-pattern and when is it acceptable?**
**A:** EAV (entity-attribute-value) stores attributes as rows (`entity_id, attr, value`). It sacrifices types, constraints, and query performance. Acceptable only for truly unpredictable, sparse attributes; prefer JSONB columns instead.

---

**Q36. How do you model historical prices on order lines?**
**A:** Snapshot the price on the order line at order time (`unit_price_snapshot`). Do not compute order totals by joining to the live products table, because prices change.

---

**Q37. What is a slow-changing dimension Type 2?**
**A:** Type 2 SCD preserves history by inserting a new dimension row with effective dates (`valid_from`, `valid_to`) when an attribute changes, keeping both old and new versions.

---

**Q38. How do you prevent overlapping time ranges (e.g., room bookings)?**
**A:** Use an exclusion constraint with `tstzrange` in PostgreSQL: `EXCLUDE USING gist (room_id WITH =, tstzrange(start, end) WITH &&)`.

---

**Q39. What is a polymorphic association and why is it an anti-pattern?**
**A:** A polymorphic association uses `(type, id)` to reference rows in multiple tables (e.g., `commentable`). It lacks foreign key integrity and makes queries awkward. Use separate junction tables per type instead.

---

**Q40. How do you model a many-to-many relationship with relationship attributes?**
**A:** Use a junction table with the two foreign keys plus the relationship attributes, e.g., `enrollments(student_id, course_id, enrolled_at, grade)`. The PK is typically the pair of foreign keys.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. You are designing an e-commerce schema. Product prices change, but invoices must reflect the price at purchase time. How do you model this?**
**A:**
1. Do not compute invoice totals by joining to the live `products.price` column.
2. Add snapshot columns to `order_lines`: `unit_price_snapshot` and `product_name_snapshot`.
3. Populate them from the product at order creation time within a transaction.
4. Store `total` on `orders` as a cached value, kept in sync via trigger or application logic.
5. The `products` table holds current price for new orders; historical orders retain their snapshots forever.

---

**Q42. A dashboard query joins 8 tables and takes 15 seconds. How do you restructure?**
**A:**
1. Identify if this is an OLAP query on an OLTP schema — likely the root cause.
2. Build a star schema: a fact table for the measures (sales, events) and denormalized dimension tables.
3. Denormalize frequently filtered attributes into dimensions to avoid joins.
4. Create a materialized view for the dashboard aggregation, refreshed on a schedule (or incrementally).
5. Add indexes on the fact table foreign keys and date columns.
6. Re-test the dashboard query against the new model.

---

**Q43. You need to store user preferences that vary per user and per feature, with new features added frequently. How do you model this?**
**A:**
1. Options: EAV table (anti-pattern — avoid), JSONB column on users, or a separate `user_preferences(user_id, feature_key, value)` table.
2. Recommended: `user_preferences` table with `user_id`, `feature_key`, `value` (typed or text), unique constraint on `(user_id, feature_key)`.
3. If values are heterogeneous and rarely queried, a `preferences JSONB` column on `users` is simpler and schema-flexible.
4. Document expected keys and validate in the application layer.

---

**Q44. Two services write to the same `orders` table and occasionally overwrite each other's updates. How do you prevent lost updates?**
**A:**
1. Use optimistic concurrency: add a `version INTEGER` column to orders.
2. On update: `UPDATE orders SET ..., version = version + 1 WHERE id = ? AND version = ?` with the version the client read.
3. If zero rows updated, another transaction changed the row — return a conflict error and ask the client to re-read and retry.
4. Alternatively, use `SELECT ... FOR UPDATE` for pessimistic locking within a transaction.

---

**Q45. You need to change a NOT NULL column's type from INTEGER to BIGINT on a 200-million-row table. How do you do it without extended downtime?**
**A:**
1. Add a new nullable column `new_col BIGINT`.
2. Backfill in batches: `UPDATE orders SET new_col = col::BIGINT WHERE new_col IS NULL LIMIT 5000` in a loop.
3. Create an index on `new_col` if needed.
4. Switch application reads/writes to `new_col` (deploy).
5. Set `new_col NOT NULL` and add constraints.
6. Drop the old column in a follow-up migration after confirming no dependencies.
7. Use an online schema change tool (e.g., `pg-online-schema-change`) to avoid locks during backfill if the table is write-heavy.

---

## 18. Glossary

| Term | Meaning |
|------|---------|
| **Data Modeling** | Designing how data is structured, related, and constrained in a database. |
| **ER Model** | Entity-Relationship model — entities, attributes, relationships. |
| **Cardinality** | Number of instances of one entity related to another (1:1, 1:N, M:N). |
| **Junction Table** | Table resolving a many-to-many relationship via foreign key pairs. |
| **Normalization** | Organizing tables to reduce redundancy (1NF–BCNF). |
| **Denormalization** | Intentional redundancy for read performance. |
| **Functional Dependency** | `X → Y`; value of X determines value of Y. |
| **Candidate Key** | Minimal column set uniquely identifying a row. |
| **Surrogate Key** | Artificial key (auto-increment ID) with no business meaning. |
| **Fact Table** | Central table in star schema with measures and foreign keys. |
| **Dimension Table** | Descriptive table in star schema (product, customer, date). |
| **Star Schema** | Denormalized dimensional model for OLAP. |
| **SCD** | Slowly Changing Dimension — handling dimension attribute changes over time. |
| **Materialized View** | Pre-computed, physically stored query result. |
| **Soft Delete** | Marking rows as deleted instead of removing them. |
| **Expand-Contract** | Migration pattern for changing schema without downtime. |

---

## 19. Further Reading

- *The Data Model Resource Book* — Len Silverston
- *Data Modeling Essentials* — Graeme Simsion & Graham Witt
- *Designing Data-Intensive Applications* — Martin Kleppmann
- *The Data Warehouse Toolkit* — Ralph Kimball & Margy Ross
- [PostgreSQL Documentation — Constraints](https://www.postgresql.org/docs/current/ddl-constraints.html)
- [Martin Fowler — Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)
- [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html)
- [Kimball Group — Dimensional Modeling](https://www.kimballgroup.com/)

---

### ✅ Summary

> **Data modeling** translates the business domain into tables, relationships, and constraints. Normalize to 3NF by default to eliminate insert/update/delete anomalies and enforce integrity through keys, foreign keys, and constraints. Model 1:N with foreign keys, M:N with junction tables, and subtypes with single-table or class-table inheritance. Snapshot historical values (prices, names) on transaction rows so they never change. Denormalize selectively — cached totals, star schemas, materialized views — only when read performance demands it, and always keep copies in sync. Evolve schemas with the expand-contract pattern, test migrations on production-sized data, and avoid anti-patterns like EAV and polymorphic associations.

*End of document.*
