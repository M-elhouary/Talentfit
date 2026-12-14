---
title: Databases & SQL Fundamentals
topic: databases-sql
role: backend
license_note: Original engineering handbook material.
---

# Databases & SQL Fundamentals — A Complete Guide

> **Author's note:** This document is a self-contained reference on databases and SQL for backend engineers. It covers the relational model, SQL syntax, data types, constraints, indexing, queries, joins, aggregation, transactions, isolation levels, normalization, schema design, performance, concurrency, backup/restore, and NoSQL alternatives. It assumes no prior database knowledge but goes deep enough to be useful for designing, querying, and operating production database systems. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Databases](#1-introduction-to-databases)
2. [The Relational Model](#2-the-relational-model)
3. [SQL Basics: DDL and DML](#3-sql-basics-ddl-and-dml)
4. [Data Types](#4-data-types)
5. [Constraints and Integrity](#5-constraints-and-integrity)
6. [The SELECT Statement](#6-the-select-statement)
7. [Joins](#7-joins)
8. [Aggregation and Grouping](#8-aggregation-and-grouping)
9. [Subqueries and CTEs](#9-subqueries-and-ctes)
10. [Transactions](#10-transactions)
11. [Isolation Levels](#11-isolation-levels)
12. [Indexes](#12-indexes)
13. [Normalization](#13-normalization)
14. [Schema Design Best Practices](#14-schema-design-best-practices)
15. [Query Performance and EXPLAIN](#15-query-performance-and-explain)
16. [Concurrency and Locking](#16-concurrency-and-locking)
17. [Backup, Restore, and Replication](#17-backup-restore-and-replication)
18. [NoSQL vs. Relational Databases](#18-nosql-vs-relational-databases)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to Databases

A **database** is an organized collection of data that can be efficiently accessed, managed, and updated. A **Database Management System (DBMS)** is the software that provides the interface between applications and the stored data.

### Types of databases

| Type | Examples | Best for |
|------|----------|----------|
| **Relational (RDBMS)** | PostgreSQL, MySQL, SQL Server, Oracle, SQLite | Structured data, ACID transactions, complex queries |
| **Document** | MongoDB, CouchDB | Semi-structured JSON-like data, rapid iteration |
| **Key-value** | Redis, DynamoDB, RocksDB | Caching, sessions, simple lookups |
| **Column-family** | Cassandra, HBase, Scylla | Write-heavy workloads, wide rows |
| **Graph** | Neo4j, Amazon Neptune | Connected data, relationships |
| **Search** | Elasticsearch, Solr | Full-text search, analytics |

### Relational databases dominate backend development because:

- Strong consistency via ACID transactions
- Declarative querying (SQL)
- Mature ecosystem, tooling, and operational knowledge
- Rigid schema enforces data integrity

```
Application
     │
     ▼
┌─────────────┐      ┌─────────────────────────────┐
│   Driver    │─────►│       Database Server       │
│  (lib/pq)   │      │                             │
└─────────────┘      │ ┌─────────┐ ┌─────────┐   │
                     │ │  Table  │ │  Table  │   │
                     │ │  users  │ │  orders │   │
                     │ └─────────┘ └─────────┘   │
                     │       │          │          │
                     │       └──────────┴─────────┘
                     │              │
                     └─────────────►│  Disk / Storage
                                    └─────────────────────────────┘
```

---

## 2. The Relational Model

The relational model, proposed by E. F. Codd in 1970, organizes data into **relations** (tables) of **tuples** (rows) with **attributes** (columns).

### Core concepts

| Concept | Description | Example |
|---------|-------------|---------|
| **Table / Relation** | Named collection of rows with the same columns | `users`, `orders` |
| **Row / Tuple** | A single record | one user |
| **Column / Attribute** | A named property with a type | `email`, `created_at` |
| **Primary Key** | Unique identifier for each row | `id` |
| **Foreign Key** | Column referencing a primary key in another table | `orders.user_id → users.id` |
| **Schema** | Formal structure of tables, columns, types, constraints | `CREATE TABLE ...` |

### A simple schema

```sql
CREATE TABLE users (
    id         SERIAL PRIMARY KEY,
    email      VARCHAR(255) NOT NULL UNIQUE,
    name       VARCHAR(100) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE TABLE orders (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL REFERENCES users(id),
    total       NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    status      VARCHAR(20) NOT NULL DEFAULT 'pending',
    created_at  TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Relationship types

| Type | Cardinality | Example | Modeling |
|------|-------------|---------|----------|
| One-to-one | 1:1 | User ↔ Profile | Same table or separate table with 1:1 FK |
| One-to-many | 1:N | User → Orders | `orders.user_id` references `users.id` |
| Many-to-many | M:N | Students ↔ Courses | Junction table `enrollments(student_id, course_id)` |

---

## 3. SQL Basics: DDL and DML

SQL is divided into sub-languages:

- **DDL** (Data Definition Language): `CREATE`, `ALTER`, `DROP`, `TRUNCATE` — defines schema
- **DML** (Data Manipulation Language): `INSERT`, `UPDATE`, `DELETE`, `SELECT` — manipulates data
- **DCL** (Data Control Language): `GRANT`, `REVOKE` — controls access
- **TCL** (Transaction Control Language): `BEGIN`, `COMMIT`, `ROLLBACK` — controls transactions

### DDL examples

```sql
-- Create table
CREATE TABLE products (
    id          SERIAL PRIMARY KEY,
    sku         VARCHAR(50) NOT NULL UNIQUE,
    name        VARCHAR(200) NOT NULL,
    price       NUMERIC(10,2) NOT NULL,
    stock       INTEGER NOT NULL DEFAULT 0,
    active      BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Add a column
ALTER TABLE products ADD COLUMN description TEXT;

-- Drop a column
ALTER TABLE products DROP COLUMN description;

-- Rename table
ALTER TABLE products RENAME TO items;

-- Drop table
DROP TABLE items;

-- Remove all rows (fast, cannot be rolled back in some DBs)
TRUNCATE TABLE orders RESTART IDENTITY CASCADE;
```

### DML examples

```sql
-- Insert
INSERT INTO users (email, name) VALUES ('alice@example.com', 'Alice');

-- Insert multiple rows
INSERT INTO orders (user_id, total, status) VALUES
    (1, 49.99, 'pending'),
    (1, 19.50, 'shipped');

-- Update
UPDATE orders SET status = 'shipped', updated_at = NOW() WHERE id = 10;

-- Delete
DELETE FROM orders WHERE id = 10 AND status = 'pending';

-- Select
SELECT id, email, name FROM users WHERE active = true;
```

> **Safety:** Always run `UPDATE` and `DELETE` with a `WHERE` clause. Run a `SELECT` first with the same `WHERE` to confirm which rows will be affected. Accidentally omitting `WHERE` modifies or deletes every row.

---

## 4. Data Types

### Common SQL data types

| Category | Type | Description | Example |
|----------|------|-------------|---------|
| **Numeric** | `INTEGER` / `INT` | Whole number | `42` |
| | `BIGINT` | Large whole number | `9223372036854775807` |
| | `NUMERIC(p,s)` / `DECIMAL` | Exact fixed-point (money) | `19.99` |
| | `REAL` / `DOUBLE PRECISION` | Inexact floating-point | `3.14159` |
| **Character** | `VARCHAR(n)` | Variable-length string | `'Alice'` |
| | `TEXT` | Unlimited-length string | long text |
| **Date/time** | `DATE` | Calendar date | `2024-01-15` |
| | `TIMESTAMP` | Date + time | `2024-01-15 10:30:00` |
| | `TIMESTAMPTZ` | Date + time with time zone | recommended for stored times |
| | `INTERVAL` | Span of time | `'3 days'` |
| **Boolean** | `BOOLEAN` | true / false | `true` |
| **UUID** | `UUID` | Universally unique identifier | `550e8400-e29b-...` |
| **JSON** | `JSONB` | Binary JSON (PostgreSQL) | `{"a": 1}` |
| **Array** | `INTEGER[]` | Array type | `{1,2,3}` |

### Best practices

- Store **money** in `NUMERIC(12,2)` or in cents as `BIGINT` — never `FLOAT`/`REAL` (rounding errors).
- Store **timestamps** in `TIMESTAMPTZ` (UTC) and convert to local time in the application layer.
- Use `UUID` for distributed primary keys; `SERIAL`/`BIGSERIAL` for single-node auto-increment.
- Use `JSONB` sparingly for truly schemaless data; prefer normalized columns for queryable fields.

---

## 5. Constraints and Integrity

Constraints enforce data correctness at the database level.

| Constraint | Purpose | Example |
|------------|---------|---------|
| `PRIMARY KEY` | Uniquely identifies each row; implies `NOT NULL` | `id SERIAL PRIMARY KEY` |
| `NOT NULL` | Column cannot be null | `email VARCHAR(255) NOT NULL` |
| `UNIQUE` | All values in column must be distinct | `email VARCHAR(255) UNIQUE` |
| `CHECK` | Values must satisfy a boolean expression | `CHECK (price >= 0)` |
| `FOREIGN KEY` | Column references a primary key in another table | `user_id REFERENCES users(id)` |
| `DEFAULT` | Value used when none provided | `created_at DEFAULT NOW()` |

### Example with constraints

```sql
CREATE TABLE orders (
    id          SERIAL PRIMARY KEY,
    user_id     INTEGER NOT NULL,
    total       NUMERIC(10,2) NOT NULL CHECK (total >= 0),
    status      VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','paid','shipped','cancelled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT fk_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);
```

### Referential actions

| Action | Effect on dependent rows when parent row is deleted/updated |
|--------|-------------------------------------------------------------|
| `NO ACTION` | Reject the operation if dependent rows exist (default) |
| `CASCADE` | Delete/update dependent rows automatically |
| `SET NULL` | Set foreign key column to NULL |
| `SET DEFAULT` | Set foreign key column to its default |

> **Caveat:** `ON DELETE CASCADE` can cause surprising bulk deletes. Use cautiously; prefer application-level soft deletes or explicit deletion flows.

---

## 6. The SELECT Statement

The `SELECT` statement retrieves data. Its clauses execute in this logical order (not written order):

1. `FROM` / `JOIN` — build the working set
2. `WHERE` — filter rows
3. `GROUP BY` — group rows
4. `HAVING` — filter groups
5. `SELECT` — compute output columns
6. `DISTINCT` — remove duplicates
7. `ORDER BY` — sort
8. `LIMIT` / `OFFSET` — paginate

### Basic SELECT

```sql
SELECT id, email, name, created_at
FROM users
WHERE active = true
  AND created_at >= '2024-01-01'
ORDER BY created_at DESC
LIMIT 20 OFFSET 0;
```

### DISTINCT

```sql
SELECT DISTINCT status FROM orders;
SELECT DISTINCT ON (user_id) id, user_id, total, created_at
FROM orders
ORDER BY user_id, created_at DESC;  -- latest order per user (PostgreSQL)
```

---

## 7. Joins

Joins combine rows from two or more tables based on a related column.

### Join types

```
INNER JOIN   │ Only matching rows from both tables
LEFT JOIN    │ All rows from left, matched from right (NULL if no match)
RIGHT JOIN   │ All rows from right, matched from left
FULL OUTER   │ All rows from both, NULL where no match
CROSS JOIN   │ Cartesian product (every combination)
```

### Visual example

```
users                 orders
id  email             id  user_id  total
1   a@x.com           101 1        50.00
2   b@x.com           102 1        30.00
3   c@x.com           103 5        20.00   ← user_id 5 doesn't exist
```

```sql
-- INNER JOIN: only users with orders
SELECT u.email, o.total
FROM users u
INNER JOIN orders o ON o.user_id = u.id;

-- LEFT JOIN: all users, even without orders
SELECT u.email, o.total
FROM users u
LEFT JOIN orders o ON o.user_id = u.id;

-- Self join: manager and employee
SELECT e.name AS employee, m.name AS manager
FROM employees e
LEFT JOIN employees m ON e.manager_id = m.id;
```

### Join best practices

- Always qualify columns with table aliases (`u.id`, `o.total`) to avoid ambiguity.
- Join on indexed foreign keys for performance.
- Avoid `SELECT *` in joins; specify columns explicitly.
- Be careful with `LEFT JOIN` + `WHERE` on the right table — it effectively becomes an inner join unless the condition is in the `ON` clause or allows `NULL`.

---

## 8. Aggregation and Grouping

Aggregate functions compute a single value from multiple rows.

| Function | Description |
|----------|-------------|
| `COUNT(*)` | Number of rows |
| `COUNT(col)` | Number of non-null values in col |
| `SUM(col)` | Total of numeric column |
| `AVG(col)` | Average |
| `MIN(col)` / `MAX(col)` | Minimum / maximum |
| `STRING_AGG(col, ', ')` | Concatenate strings (PostgreSQL) |
| `ARRAY_AGG(col)` | Aggregate into array (PostgreSQL) |

### GROUP BY

```sql
SELECT status, COUNT(*) AS order_count, SUM(total) AS revenue
FROM orders
GROUP BY status
HAVING SUM(total) > 1000
ORDER BY revenue DESC;
```

### GROUP BY rules

- Every non-aggregated column in `SELECT` must appear in `GROUP BY`.
- `HAVING` filters groups (after aggregation); `WHERE` filters rows (before aggregation).
- `GROUP BY` can group by expressions, not just columns.

### Example: rolling totals (window functions)

```sql
SELECT
    id,
    user_id,
    total,
    SUM(total) OVER (PARTITION BY user_id ORDER BY created_at) AS running_total
FROM orders;
```

Window functions (`OVER`) compute aggregates across related rows without collapsing them — ideal for running totals, rankings, and moving averages.

---

## 9. Subqueries and CTEs

### Subquery

A subquery is a query nested inside another query.

```sql
-- Users who have placed at least one order
SELECT id, email
FROM users
WHERE id IN (SELECT DISTINCT user_id FROM orders);

-- Scalar subquery (single value)
SELECT name,
       (SELECT MAX(total) FROM orders WHERE orders.user_id = users.id) AS largest_order
FROM users;
```

### CTE (Common Table Expression)

CTEs (`WITH` clause) name a subquery for reuse, improving readability.

```sql
WITH recent_orders AS (
    SELECT * FROM orders
    WHERE created_at >= NOW() - INTERVAL '30 days'
),
user_order_stats AS (
    SELECT user_id, COUNT(*) AS cnt, SUM(total) AS total_spent
    FROM recent_orders
    GROUP BY user_id
)
SELECT u.name, s.cnt, s.total_spent
FROM users u
JOIN user_order_stats s ON s.user_id = u.id
ORDER BY s.total_spent DESC
LIMIT 10;
```

### Recursive CTE

For hierarchical data (org charts, category trees):

```sql
WITH RECURSIVE org_chart AS (
    SELECT id, name, manager_id, 1 AS level
    FROM employees
    WHERE manager_id IS NULL
    UNION ALL
    SELECT e.id, e.name, e.manager_id, oc.level + 1
    FROM employees e
    JOIN org_chart oc ON oc.id = e.manager_id
)
SELECT * FROM org_chart;
```

> **Best practice:** Prefer CTEs over deeply nested subqueries for readability. Note that in PostgreSQL, CTEs act as optimization fences (materialized) unless specified otherwise — use them for clarity, not always for performance.

---

## 10. Transactions

A **transaction** groups multiple SQL statements into a single unit of work. Either all succeed (commit) or all fail (rollback).

### ACID properties

| Property | Meaning |
|----------|---------|
| **Atomicity** | All-or-nothing: if any statement fails, the whole transaction rolls back |
| **Consistency** | Database moves from one valid state to another (constraints preserved) |
| **Isolation** | Concurrent transactions do not interfere with each other |
| **Durability** | Committed changes survive crashes |

### Transaction syntax

```sql
BEGIN;

INSERT INTO orders (user_id, total, status) VALUES (1, 99.99, 'pending');

UPDATE users SET order_count = order_count + 1 WHERE id = 1;

-- Check everything looks good
COMMIT;          -- make changes permanent
-- or
ROLLBACK;        -- discard all changes since BEGIN
```

### Example: money transfer

```sql
BEGIN;

UPDATE accounts SET balance = balance - 100 WHERE id = 1;
UPDATE accounts SET balance = balance + 100 WHERE id = 2;

-- If either UPDATE fails (e.g., insufficient funds check), ROLLBACK
COMMIT;
```

> **Best practice:** Keep transactions short. Long-running transactions hold locks and can block other sessions, causing performance problems. Do application work (HTTP calls, file I/O) outside transactions.

---

## 11. Isolation Levels

Isolation levels define how transactions interact with concurrent transactions.

| Level | Dirty Read | Non-repeatable Read | Phantom Read | Performance |
|-------|------------|---------------------|--------------|-------------|
| `READ UNCOMMITTED` | Possible | Possible | Possible | Highest |
| `READ COMMITTED` | No | Possible | Possible | High (PostgreSQL default) |
| `REPEATABLE READ` | No | No | Possible | Medium |
| `SERIALIZABLE` | No | No | No | Lowest (may abort/serialize) |

- **Dirty read:** reading uncommitted data from another transaction.
- **Non-repeatable read:** reading the same row twice and getting different values.
- **Phantom read:** a query returns different sets of rows on repeat due to other transactions' inserts/deletes.

```sql
-- Set isolation level for current transaction
BEGIN ISOLATION LEVEL REPEATABLE READ;
   -- ... statements ...
COMMIT;
```

### Recommendation

- `READ COMMITTED` is the default and a good choice for most applications.
- Use `SERIALIZABLE` only when strict correctness is required and you can handle serialization failures (retry on `40001` error).

---

## 12. Indexes

An **index** is a data structure (usually a B-tree) that speeds up data retrieval at the cost of slower writes and extra storage.

### Index types

| Type | Use case |
|------|----------|
| **B-tree** (default) | Equality, range, sorting on one or more columns |
| **Hash** | Exact equality lookups (limited support) |
| **GiST / GIN** | Full-text search, arrays, JSONB, geometric data |
| **BRIN** | Very large tables with naturally ordered data (time series) |

### Creating indexes

```sql
-- Single-column index
CREATE INDEX idx_orders_user_id ON orders(user_id);

-- Composite index (column order matters!)
CREATE INDEX idx_orders_user_status ON orders(user_id, status);

-- Unique index
CREATE UNIQUE INDEX idx_users_email ON users(email);

-- Partial index (index only matching rows)
CREATE INDEX idx_orders_pending ON orders(status) WHERE status = 'pending';

-- Expression index
CREATE INDEX idx_users_lower_email ON users(LOWER(email));
```

### Composite index column order

A composite index on `(user_id, status)` can efficiently serve queries filtering on:
- `user_id` alone ✅
- `user_id` AND `status` ✅
- `status` alone ❌ (cannot use the index effectively)

> **Rule:** Put the most selective / most frequently filtered column first. Put equality columns before range columns.

### When NOT to index

- Very small tables (full table scan is faster).
- Columns that are never filtered, joined, or sorted.
- Write-heavy tables where every index slows `INSERT`/`UPDATE`/`DELETE`.
- Low-cardinality columns (e.g., `boolean`, `status` with 2 values) unless partial/index-only scans help.

### Index trade-offs

| Benefit | Cost |
|-------|------|
| Faster `SELECT`, `JOIN`, `ORDER BY` | Slower `INSERT`, `UPDATE`, `DELETE` |
| Faster `WHERE` lookups | Extra disk space |
| Enables index-only scans | Maintenance overhead (vacuum, rebuilds) |

---

## 13. Normalization

**Normalization** organizes data to reduce redundancy and improve integrity.

### Normal forms

| Normal Form | Requirement |
|-------------|-------------|
| **1NF** | Atomic values; no repeating groups; each row unique |
| **2NF** | 1NF + all non-key attributes depend on the whole primary key |
| **3NF** | 2NF + no transitive dependencies (non-key depends only on key) |
| **BCNF** | Stronger version of 3NF; every determinant is a candidate key |

### Denormalization example (unnormalized)

```
orders (denormalized)
id | customer_name | customer_email | product | price
1  | Alice         | a@x.com        | Widget  | 10.00
2  | Alice         | a@x.com        | Gadget  | 20.00   ← customer data repeated
```

### Normalized

```
customers: id | name | email
orders:    id | customer_id | product | price
```

| Approach | Pros | Cons |
|----------|------|------|
| **Normalized** | No redundancy, single source of truth, integrity | More joins, potentially slower reads |
| **Denormalized** | Fewer joins, faster reads | Redundancy, risk of inconsistency, more updates |

### Recommendation

- Design in **3NF** by default.
- Denormalize selectively for read performance (e.g., store `order_total` on orders instead of summing line items), and accept the consistency cost (use triggers or application logic to keep denormalized data in sync).

---

## 14. Schema Design Best Practices

### Naming conventions

- Use **snake_case** for tables and columns (`order_items`, `created_at`).
- Use **plural** table names (`users`, `orders`) — collections.
- Use singular for column names (`user_id`, not `users_id`).
- Primary keys: `id`. Foreign keys: `<singular_table>_id` (`user_id`).

### Schema example

```sql
CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    full_name   VARCHAR(200) NOT NULL,
    role        VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer','admin','support')),
    is_active   BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role) WHERE role = 'admin';

CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total       NUMERIC(12,2) NOT NULL CHECK (total >= 0),
    status      VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','paid','shipped','cancelled','refunded')),
    shipping_address TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at);
CREATE INDEX idx_orders_user_status ON orders(user_id, status);
```

### Soft deletes

Instead of `DELETE`, mark rows as deleted:

```sql
ALTER TABLE users ADD COLUMN deleted_at TIMESTAMPTZ;

-- Query only active users
SELECT * FROM users WHERE deleted_at IS NULL;

-- "Delete" a user
UPDATE users SET deleted_at = NOW(), is_active = false WHERE id = 123;
```

> **Caveat:** Soft deletes complicate foreign keys and unique constraints (a "deleted" email still blocks reuse). Handle with partial unique indexes (`UNIQUE (email) WHERE deleted_at IS NULL`).

---

## 15. Query Performance and EXPLAIN

Use `EXPLAIN` to see the query plan and `EXPLAIN ANALYZE` to see actual execution time.

```sql
EXPLAIN ANALYZE
SELECT * FROM orders WHERE user_id = 42 AND status = 'pending';
```

```
                                                            QUERY PLAN
----------------------------------------------------------------------
 Index Scan using idx_orders_user_status on orders  (cost=0.29..8.30 rows=5 width=48)
   Index Cond: ((user_id = 42) AND (status = 'pending'::text))
```

### Key plan nodes

| Node | Meaning |
|------|---------|
| `Seq Scan` | Full table scan — bad on large tables |
| `Index Scan` | Uses index to find rows, then fetches heap |
| `Index Only Scan` | Gets all data from index (fastest) |
| `Bitmap Heap Scan` | Bitmap index scan for many rows |
| `Nested Loop` | Joins by looping (good for small sets) |
| `Hash Join` | Builds hash table (good for medium sets) |
| `Merge Join` | Sorted merge (good for large sorted sets) |

### Performance checklist

- [ ] Avoid `SELECT *`; fetch only needed columns.
- [ ] Ensure filtered/joined/sorted columns are indexed.
- [ ] Use `EXPLAIN ANALYZE` to confirm index usage (not sequential scan).
- [ ] Avoid functions on indexed columns in `WHERE` (`WHERE LOWER(email) = ...` defeats a normal index — use an expression index instead).
- [ ] Limit result sets (`LIMIT`).
- [ ] Avoid `OFFSET` for deep pagination; use cursor-based pagination.
- [ ] Watch for N+1 queries; eager-load related data.

---

## 16. Concurrency and Locking

### Row-level locks

| Lock | Acquired by | Blocks |
|------|-------------|--------|
| `ROW SHARE` | `SELECT FOR SHARE` | Exclusive locks |
| `ROW EXCLUSIVE` | `INSERT`, `UPDATE`, `DELETE` | Other row-exclusive, share, exclusive |
| `SHARE` | `SELECT FOR SHARE` (some DBs) | Row-exclusive, exclusive |
| `EXCLUSIVE` | `UPDATE`, `DELETE` | Most other locks |

### Explicit locking

```sql
-- Lock rows for update (prevents concurrent modification)
BEGIN;
SELECT * FROM orders WHERE id = 100 FOR UPDATE;
-- ... application logic ...
UPDATE orders SET status = 'paid' WHERE id = 100;
COMMIT;
```

### Deadlocks

Two transactions waiting for each other's locks. The database detects and aborts one.

```
Txn A: locks row 1, wants row 2
Txn B: locks row 2, wants row 1
       → DEADLOCK
```

**Prevention:** Access tables/rows in a consistent order across transactions; keep transactions short.

### Advisory locks (application-level)

```sql
SELECT pg_advisory_lock(12345);   -- PostgreSQL
-- ... do work ...
SELECT pg_advisory_unlock(12345);
```

---

## 17. Backup, Restore, and Replication

### Logical backup (SQL dump)

```bash
# PostgreSQL
pg_dump -U postgres -d mydb > backup.sql

# Restore
psql -U postgres -d mydb < backup.sql

# MySQL
mysqldump -u root -p mydb > backup.sql
mysql -u root -p mydb < backup.sql
```

### Physical backup

Copies database files directly. Faster for large databases but requires the database to be stopped or using snapshots (e.g., filesystem snapshots, `pg_basebackup` for PostgreSQL).

### Replication

| Type | Description | Use case |
|------|-------------|----------|
| **Primary-replica** | One writer (primary), one or more read-only replicas | Read scaling, HA |
| **Multi-primary** | Multiple writers | Write scaling (complex, conflict resolution) |
| **Synchronous** | Replica confirms before commit | Zero data loss, higher latency |
| **Asynchronous** | Replica lags primary | Lower latency, possible data loss on failover |

```bash
# PostgreSQL streaming replication (replica config)
primary_conninfo = 'host=primary.db port=5432 user=replicator password=secret'
recovery_target_timeline = 'latest'
```

### Backup strategy (3-2-1 rule)

- **3** copies of data
- **2** different media
- **1** copy offsite

Test restores regularly — a backup is only valid if you've proven you can restore from it.

---

## 18. NoSQL vs. Relational Databases

| Scenario | Relational (PostgreSQL) | NoSQL (MongoDB/Cassandra/Redis) |
|----------|------------------------|---------------------------------|
| Structured, fixed schema | ✅ Excellent | ❌ Poor fit |
| ACID transactions | ✅ Native | ⚠️ Limited/eventual |
| Complex joins | ✅ Strong | ❌ Weak/none |
| Rapidly changing schema | ⚠️ Migrations needed | ✅ Flexible |
| Horizontal write scaling | ⚠️ Sharding complex | ✅ Built-in |
| JSON/schemaless data | ✅ JSONB support | ✅ Native |
| Full-text search | ⚠️ Basic | ✅ Excellent (Elasticsearch) |
| Time series | ⚠️ Possible | ✅ Specialized options |

### Polyglot persistence

Use the right database for each workload:
- PostgreSQL: primary data, transactions
- Redis: caching, sessions, rate-limit counters
- Elasticsearch: full-text search, log analytics
- S3/object storage: files, images, backups

---

## 19. Practical Examples

### 19.1 Complete schema with seed data

```sql
-- Create tables
CREATE TABLE users (
    id          BIGSERIAL PRIMARY KEY,
    email       VARCHAR(255) NOT NULL UNIQUE,
    full_name   VARCHAR(200) NOT NULL,
    role        VARCHAR(20) NOT NULL DEFAULT 'customer'
        CHECK (role IN ('customer','admin')),
    is_active   BOOLEAN NOT NULL DEFAULT true,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE orders (
    id          BIGSERIAL PRIMARY KEY,
    user_id     BIGINT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    total       NUMERIC(12,2) NOT NULL CHECK (total >= 0),
    status      VARCHAR(20) NOT NULL DEFAULT 'pending'
        CHECK (status IN ('pending','paid','shipped','cancelled')),
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE order_items (
    id          BIGSERIAL PRIMARY KEY,
    order_id    BIGINT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    sku         VARCHAR(50) NOT NULL,
    quantity    INTEGER NOT NULL CHECK (quantity > 0),
    unit_price  NUMERIC(10,2) NOT NULL CHECK (unit_price >= 0)
);

-- Indexes
CREATE INDEX idx_orders_user_id ON orders(user_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_order_items_order_id ON order_items(order_id);

-- Seed users
INSERT INTO users (email, full_name, role) VALUES
    ('alice@example.com', 'Alice Smith', 'customer'),
    ('bob@example.com', 'Bob Jones', 'admin');

-- Seed orders
INSERT INTO orders (user_id, total, status) VALUES
    (1, 149.97, 'paid'),
    (1, 29.50, 'pending'),
    (2, 199.00, 'shipped');

-- Seed order items
INSERT INTO order_items (order_id, sku, quantity, unit_price) VALUES
    (1, 'WIDGET-01', 2, 49.99),
    (1, 'GADGET-02', 1, 49.99),
    (2, 'WIDGET-01', 1, 29.50),
    (3, 'GIZMO-03', 1, 199.00);
```

### 19.2 Common queries

```sql
-- Total revenue by status
SELECT status, COUNT(*) AS cnt, SUM(total) AS revenue
FROM orders
GROUP BY status;

-- Users with order count and total spent (LEFT JOIN)
SELECT u.id, u.email,
       COUNT(o.id) AS order_count,
       COALESCE(SUM(o.total), 0) AS total_spent
FROM users u
LEFT JOIN orders o ON o.user_id = u.id
GROUP BY u.id, u.email
ORDER BY total_spent DESC;

-- Pending orders older than 24 hours
SELECT id, user_id, total, created_at
FROM orders
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '24 hours';

-- Top 5 products by quantity sold
SELECT sku, SUM(quantity) AS total_qty
FROM order_items
GROUP BY sku
ORDER BY total_qty DESC
LIMIT 5;
```

### 19.3 Transaction with row locking (application logic)

```sql
BEGIN;

-- Lock the order so no other transaction modifies it
SELECT * FROM orders WHERE id = 100 AND status = 'pending' FOR UPDATE;

-- Check business rules, then update
UPDATE orders SET status = 'paid', updated_at = NOW() WHERE id = 100;

COMMIT;
```

### 19.4 EXPLAIN ANALYZE usage

```sql
-- Before adding an index (likely sequential scan)
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 42;

-- Create index
CREATE INDEX idx_orders_user_id ON orders(user_id);

-- After (should show Index Scan)
EXPLAIN ANALYZE SELECT * FROM orders WHERE user_id = 42;
```

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is a database?**
**A:** A database is an organized collection of structured data stored electronically, managed by a Database Management System (DBMS) that allows efficient access, updates, and querying.

---

**Q2. What is SQL?**
**A:** SQL (Structured Query Language) is the standard language for managing and querying relational databases. It includes DDL (schema), DML (data), DCL (access control), and TCL (transactions).

---

**Q3. What is a relational database?**
**A:** A relational database organizes data into tables (relations) of rows and columns, with relationships between tables defined by foreign keys. Examples: PostgreSQL, MySQL, SQL Server.

---

**Q4. What is a primary key?**
**A:** A primary key is a column (or set of columns) that uniquely identifies each row in a table. It implies `NOT NULL` and uniqueness, and there is only one per table.

---

**Q5. What is a foreign key?**
**A:** A foreign key is a column in one table that references the primary key of another table, enforcing referential integrity between the two tables.

---

**Q6. What does `SELECT *` do and why avoid it?**
**A:** `SELECT *` retrieves all columns. Avoid it because it fetches unnecessary data, breaks when columns are added, prevents index-only scans, and makes query intent unclear.

---

**Q7. What is the difference between `DELETE` and `TRUNCATE`?**
**A:** `DELETE` removes rows one at a time (can be rolled back, slower, respects triggers). `TRUNCATE` removes all rows quickly (usually cannot be rolled back, resets identity, no triggers).

---

**Q8. What is an index?**
**A:** An index is a data structure (typically a B-tree) that speeds up data retrieval on specific columns, at the cost of slower writes and extra storage.

---

**Q9. What is a JOIN?**
**A:** A JOIN combines rows from two or more tables based on a related column, such as a foreign key relationship.

---

**Q10. What is a transaction?**
**A:** A transaction groups multiple SQL statements into a single atomic unit: either all statements succeed (commit) or all are undone (rollback).

---

**Q11. What does ACID stand for?**
**A:** Atomicity, Consistency, Isolation, Durability — the four properties that guarantee reliable transaction processing.

---

**Q12. What is normalization?**
**A:** Normalization is the process of organizing tables to reduce data redundancy and improve integrity by splitting data into related tables (1NF, 2NF, 3NF, etc.).

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between `INNER JOIN` and `LEFT JOIN`?**
**A:** `INNER JOIN` returns only rows with matches in both tables. `LEFT JOIN` returns all rows from the left table and matched rows from the right (NULL where no match).

---

**Q14. What is the difference between `WHERE` and `HAVING`?**
**A:** `WHERE` filters individual rows before grouping. `HAVING` filters groups after `GROUP BY` aggregation.

---

**Q15. What are common SQL data types for money and timestamps?**
**A:** Use `NUMERIC(12,2)` (or cents as `BIGINT`) for money to avoid floating-point rounding errors. Use `TIMESTAMPTZ` for timestamps with time zone, stored in UTC.

---

**Q16. What is a composite index and why does column order matter?**
**A:** A composite index indexes multiple columns. Column order matters because the index can efficiently serve queries filtering on a leftmost prefix of the columns; querying only the second column usually cannot use the index.

---

**Q17. What is a CTE and when should you use it?**
**A:** A Common Table Expression (`WITH`) names a temporary result set for reuse within a query. Use it to improve readability and break complex queries into named steps.

---

**Q18. What is a window function and how does it differ from GROUP BY?**
**A:** A window function (`SUM() OVER (...)`, `ROW_NUMBER()`) computes values across a set of rows related to the current row without collapsing rows. `GROUP BY` collapses rows into summary groups.

---

**Q19. What are the SQL isolation levels?**
**A:** `READ UNCOMMITTED`, `READ COMMITTED`, `REPEATABLE READ`, `SERIALIZABLE` — progressively stricter guarantees against dirty reads, non-repeatable reads, and phantom reads, at increasing performance cost.

---

**Q20. What is a dirty read?**
**A:** A dirty read occurs when a transaction reads uncommitted data from another transaction that might later be rolled back, causing the reader to see data that never officially existed.

---

**Q21. What is a partial index?**
**A:** A partial index indexes only rows that match a `WHERE` condition (e.g., `WHERE status = 'pending'`). It is smaller and faster to maintain than a full index.

---

**Q22. What is a soft delete and when is it useful?**
**A:** A soft delete marks a row as deleted (e.g., `deleted_at` timestamp) instead of physically removing it. Useful for audit trails and recovery, but complicates unique constraints and foreign keys.

---

**Q23. What is `EXPLAIN ANALYZE` used for?**
**A:** `EXPLAIN ANALYZE` shows the database's query execution plan and actual runtime, revealing whether indexes are used, whether sequential scans occur, and where time is spent.

---

**Q24. What is referential integrity?**
**A:** Referential integrity ensures that foreign key values reference valid primary key values in the parent table, enforced by foreign key constraints and referential actions (`CASCADE`, `SET NULL`, etc.).

---

**Q25. What is a deadlock and how do you prevent it?**
**A:** A deadlock occurs when two transactions each hold a lock the other needs. Prevent by accessing tables/rows in a consistent order, keeping transactions short, and retrying on deadlock errors.

---

**Q26. What is a stored procedure?**
**A:** A stored procedure is precompiled SQL code stored in the database, callable by applications. It encapsulates logic but can be harder to version and test than application code.

---

**Q27. What is a trigger?**
**A:** A trigger is database code that automatically executes in response to events (INSERT, UPDATE, DELETE) on a table. Useful for auditing and maintaining denormalized data, but can obscure behavior.

---

**Q28. What is a view?**
**A:** A view is a stored, named query that behaves like a virtual table. It simplifies complex queries and can restrict column access, but does not store data itself (unless materialized).

---

**Q29. What is a materialized view?**
**A:** A materialized view stores the query result physically and must be refreshed manually or on a schedule. It trades freshness for read performance on expensive aggregations.

---

**Q30. What is connection pooling and why use it?**
**A:** Connection pooling reuses database connections instead of opening a new one per request, reducing connection overhead and preventing database connection exhaustion under load.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How does a B-tree index work?**
**A:** A B-tree is a balanced tree structure that stores sorted keys with pointers to rows. It supports equality, range, and prefix searches in O(log n) time. Leaf nodes are linked for ordered scans.

---

**Q32. What is the difference between `READ COMMITTED` and `REPEATABLE READ`?**
**A:** `READ COMMITTED` (PostgreSQL default) sees only committed data at statement start; each statement sees a fresh snapshot. `REPEATABLE READ` sees a snapshot taken at transaction start, so repeated reads within the transaction return the same data.

---

**Q33. What is MVCC and why does it matter?**
**A:** MVCC (Multi-Version Concurrency Control) lets readers and writers operate without blocking each other by keeping multiple versions of rows. Old versions are cleaned up by `VACUUM`. It enables high concurrency but causes table bloat if not maintained.

---

**Q34. What is `VACUUM` in PostgreSQL and why run it?**
**A:** `VACUUM` reclaims space from dead (updated/deleted) row versions and updates visibility maps. Without it, tables and indexes bloat, queries slow down, and wraparound can eventually shut down writes.

---

**Q35. What is connection exhaustion and how does pooling help?**
**A:** Connection exhaustion occurs when all database connections are in use and new requests must wait or fail. A connection pool (e.g., PgBouncer) reuses a fixed set of connections, queueing excess requests instead of failing.

---

**Q36. How do you handle N+1 query problems?**
**A:** The N+1 problem happens when code runs one query to fetch parents, then N queries to fetch each parent's children. Fix by eager-loading with a `JOIN`, batch fetch (`WHERE id IN (...)`), or an ORM `select_related`/`include`.

---

**Q37. What is sharding and when is it needed?**
**A:** Sharding horizontally partitions data across multiple database instances by a shard key (e.g., `user_id`). It is needed when a single node cannot handle write volume or storage, at the cost of operational complexity.

---

**Q38. What is read replica lag and how do you handle it?**
**A:** Read replica lag is the delay between a write on the primary and its appearance on replicas. Handle by reading fresh data from the primary, or by accepting eventual consistency for read-only views.

---

**Q39. What is logical replication vs. physical replication?**
**A:** Physical replication copies database blocks byte-for-byte (entire cluster). Logical replication replicates individual tables or changes at the row level, allowing selective replication and cross-version sync.

---

**Q40. How do you choose between `NUMERIC` and `FLOAT`?**
**A:** Use `NUMERIC` (exact decimal) for money and financial calculations. Use `FLOAT`/`REAL` only for approximate scientific data where rounding tolerance is acceptable.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. A report query that used to run in 200ms now takes 30 seconds. How do you investigate?**
**A:**
1. Run `EXPLAIN ANALYZE` on the query to see the current plan and where time is spent.
2. Check whether a sequential scan replaced an index scan (missing or stale index).
3. Check table size and row estimates (`pg_stat_user_tables`); outdated statistics can cause bad plans — run `ANALYZE`.
4. Check for lock contention (`pg_locks`, `pg_stat_activity`) — the query may be blocked by another transaction.
5. Check recent data growth — the table may now be much larger, making the old plan inefficient.
6. Add or adjust indexes, rewrite the query, or restructure pagination, then re-test with `EXPLAIN ANALYZE`.

---

**Q42. You need to delete 10 million rows from a large table without taking the site down. How do you do it?**
**A:**
1. Do not run a single `DELETE` — it will hold locks, generate massive WAL/undo, and block the table.
2. Delete in small batches (e.g., 5,000–10,000 rows per transaction) using a loop with `WHERE id > last_id ORDER BY id LIMIT 5000`.
3. Add a short `SLEEP` between batches to let replication catch up and reduce I/O pressure.
4. Use `DELETE ... RETURNING id` to track progress.
5. After deletion, run `VACUUM FULL` (if downtime allows) or regular `VACUUM ANALYZE` to reclaim space and update statistics.
6. Consider archiving rows to an archive table before deleting, for audit compliance.

---

**Q43. Two concurrent transactions are deadlocking on the `orders` table. How do you fix it?**
**A:**
1. Capture deadlock details from the database log (`deadlock_detected` in PostgreSQL).
2. Identify the two statements and the order in which they lock rows/tables.
3. Refactor application code so all transactions access tables/rows in a consistent order (e.g., always lock `users` before `orders`).
4. Keep transactions short to reduce lock hold time.
5. Implement retry logic in the application for serialization/deadlock errors (SQLSTATE `40001` / `40P01`).

---

**Q44. Your `users` table has a unique constraint on `email`, but you need soft deletes. A deleted user's email still blocks new signups. How do you solve this?**
**A:**
1. Add a `deleted_at TIMESTAMPTZ` column.
2. Change the unique constraint to a partial unique index: `CREATE UNIQUE INDEX idx_users_email_active ON users(email) WHERE deleted_at IS NULL;`
3. This allows multiple "deleted" rows with the same email but prevents duplicates among active users.
4. Update queries to filter `WHERE deleted_at IS NULL` for active users.
5. Consider adding a background job to permanently purge or anonymize deleted users after a retention period.

---

**Q45. A new column needs to be added to a 500-million-row production table. How do you do it safely?**
**A:**
1. Adding a column with a `DEFAULT` can rewrite the whole table in some databases (locking it for minutes/hours). Check your database version behavior.
2. Preferred approach: add the column without a default (nullable), then backfill in batches via `UPDATE ... WHERE new_col IS NULL` in small chunks.
3. Once backfilled, set the column `NOT NULL` and add the desired default.
4. Perform all changes during low-traffic windows if locking is unavoidable.
5. Use online schema change tools (e.g., `pg-online-schema-change`, `gh-ost`, `pt-online-schema-change`) where available to avoid table locks.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **ACID** | Atomicity, Consistency, Isolation, Durability — transaction reliability properties. |
| **DDL** | Data Definition Language — `CREATE`, `ALTER`, `DROP`. |
| **DML** | Data Manipulation Language — `INSERT`, `UPDATE`, `DELETE`, `SELECT`. |
| **FK** | Foreign Key — column referencing another table's primary key. |
| **Index** | Data structure speeding up lookups on specific columns. |
| **JOIN** | Combining rows from multiple tables on related columns. |
| **MVCC** | Multi-Version Concurrency Control — concurrency via row versions. |
| **Normalization** | Organizing tables to reduce redundancy and improve integrity. |
| **PK** | Primary Key — unique row identifier. |
| **Query Plan** | Database's chosen strategy for executing a query (seen via EXPLAIN). |
| **CTE** | Common Table Expression — named subquery via `WITH`. |
| **Window Function** | Aggregate across related rows without collapsing (`OVER`). |
| **Isolation Level** | Degree of transaction isolation (Read Committed, Serializable, etc.). |
| **VACUUM** | PostgreSQL maintenance to reclaim dead row space. |
| **Soft Delete** | Marking rows as deleted instead of removing them. |

---

## 22. Further Reading

- *SQL Performance Explained* — Markus Winand
- *The Art of SQL* — Stéphane Faroult
- *Designing Data-Intensive Applications* — Martin Kleppmann
- [PostgreSQL Documentation](https://www.postgresql.org/docs/)
- [Use The Index, Luke](https://use-the-index-luke.com/)
- [SQL Style Guide](https://www.sqlstyle.guide/)
- [CockroachDB — SQL Best Practices](https://www.cockroachlabs.com/docs/stable/sql-best-practices.html)
- [MySQL Documentation](https://dev.mysql.com/doc/)
- [Database Answers — Normalization](https://databaseanswers.org/data_models/)

---

### ✅ Summary

> **Databases & SQL** are the persistence layer of most backend systems. The relational model organizes data into normalized tables with ACID transactions, queried with declarative SQL. Key skills: write correct `SELECT`/`JOIN`/`GROUP BY` queries, design schemas with proper constraints and data types, index strategically (column order matters), understand transactions and isolation levels, use `EXPLAIN ANALYZE` for performance, and plan backups/replication. Normalize by default (3NF), denormalize selectively for reads, and choose NoSQL only when the workload fits (flexible schema, high write scale, search). NoSQL complements — rarely replaces — a solid relational core.

*End of document.*
