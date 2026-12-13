---
title: Message Queues & Event-Driven Architecture
topic: message-queues
role: backend
license_note: Original engineering handbook material.
---

# Message Queues & Event-Driven Architecture — A Complete Guide

> **Author's note:** This document is a self-contained reference on message queues and event-driven architecture for backend engineers. It covers asynchronous messaging, point-to-point and publish-subscribe patterns, Kafka, RabbitMQ, SQS, event sourcing, CQRS, idempotency, ordering, exactly-once semantics, dead-letter queues, schema management, testing, and operational patterns. It assumes familiarity with REST APIs and databases but goes deep enough to be useful for designing, implementing, and operating event-driven systems in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to Asynchronous Messaging](#1-introduction-to-asynchronous-messaging)
2. [Synchronous vs. Asynchronous Communication](#2-synchronous-vs-asynchronous-communication)
3. [Messaging Patterns](#3-messaging-patterns)
4. [Message Broker Architecture](#4-message-broker-architecture)
5. [Apache Kafka](#5-apache-kafka)
6. [RabbitMQ](#6-rabbitmq)
7. [Managed Queue Services (SQS, etc.)](#7-managed-queue-services-sqs-etc)
8. [Event-Driven Architecture (EDA)](#8-event-driven-architecture-eda)
9. [Events vs. Commands](#9-events-vs-commands)
10. [Idempotency and Exactly-Once Processing](#10-idempotency-and-exactly-once-processing)
11. [Ordering Guarantees](#11-ordering-guarantees)
12. [Dead-Letter Queues and Retries](#12-dead-letter-queues-and-retries)
13. [Event Schemas and Evolution](#13-event-schemas-and-evolution)
14. [Event Sourcing](#14-event-sourcing)
15. [CQRS (Command Query Responsibility Segregation)](#15-cqrs-command-query-responsibility-segregation)
16. [The Outbox Pattern](#16-the-outbox-pattern)
17. [Testing Event-Driven Systems](#17-testing-event-driven-systems)
18. [Operational Patterns and Observability](#18-operational-patterns-and-observability)
19. [Practical Examples](#19-practical-examples)
20. [Questions & Answers](#20-questions--answers)
21. [Glossary](#21-glossary)
22. [Further Reading](#22-further-reading)

---

## 1. Introduction to Asynchronous Messaging

**Asynchronous messaging** lets services communicate without waiting for an immediate response. A sender publishes a message to a broker (queue or topic), and one or more consumers process it later.

### Why async messaging

| Benefit | Description |
|---------|-------------|
| **Decoupling** | Sender and receiver don't need to be up at the same time |
| **Load leveling** | Broker buffers traffic spikes; consumers process at their own pace |
| **Resilience** | If a consumer is down, messages wait in the queue |
| **Fan-out** | One message can be consumed by multiple services |
| **Background work** | Heavy tasks (emails, reports) happen outside the request path |

### When NOT to use messaging

- You need an immediate answer in the same request (use REST/gRPC).
- The operation is simple and low-volume (direct DB/HTTP is simpler).
- Strong consistency is required across services in one transaction (messaging is eventually consistent).
- You don't have operational capacity to run a broker.

> **Principle:** Use messaging for background work, cross-service communication, and traffic smoothing. Use synchronous calls for request-response flows where the caller needs the result immediately.

---

## 2. Synchronous vs. Asynchronous Communication

| Aspect | Synchronous (REST/gRPC) | Asynchronous (Messaging) |
|--------|------------------------|--------------------------|
| Coupling | Caller waits for receiver | Sender forgets after publishing |
| Availability | Both must be up | Receiver can be down; messages buffer |
| Latency | Low for simple calls | Higher end-to-end (queueing delay) |
| Consistency | Easier (same transaction) | Eventually consistent |
| Debugging | Straightforward trace | Harder; distributed trace needed |
| Backpressure | Caller blocks or fails | Broker buffers (can hide overload) |

### Example: user registration

```
Synchronous:
Client ──register──► API ──create user──► DB
                        │
                        ├──send email──► Email service (blocks)
                        └──create wallet──► Wallet service (blocks)
                        │
                        ◄──201 Created── Client

Asynchronous:
Client ──register──► API ──create user──► DB
                        │
                        └──publish "UserRegistered"──► Broker
                                                      │
                          ◄──202 Accepted── Client   (response fast)

Broker ──"UserRegistered"──► Email service
Broker ──"UserRegistered"──► Wallet service
```

---

## 3. Messaging Patterns

### Point-to-point (queue)

A message is consumed by exactly one consumer. Used for task distribution and load leveling.

```
Producer ──► [Queue] ──► Consumer A
                         (only one gets each message)
```

### Publish-subscribe (topic)

A message published to a topic is delivered to all subscribers. Used for event broadcasting.

```
Producer ──► [Topic] ──► Consumer A (email)
                         ──► Consumer B (analytics)
                         ──► Consumer C (wallet)
```

### Request-reply

A sender sends a request and waits for a reply on a temporary reply queue. Use sparingly; it mixes async with sync semantics.

### Competing consumers

Multiple consumers read from the same queue to scale processing horizontally.

```
[Queue] ──► Consumer 1
            ──► Consumer 2
            ──► Consumer 3   (each message processed once)
```

---

## 4. Message Broker Architecture

A message broker is the middleware that receives, stores, and routes messages.

### Core components

| Component | Role |
|-----------|------|
| **Producer** | Application that publishes messages |
| **Consumer** | Application that receives and processes messages |
| **Queue** | FIFO buffer holding messages until consumed |
| **Topic / Exchange** | Routing entity that fans messages to queues |
| **Message** | Payload + headers + metadata |
| **Broker** | The server (Kafka, RabbitMQ, SQS) |
| **Offset / Ack** | Consumer's position / confirmation of processing |

### Message lifecycle

```
Publish ──► Broker stores message ──► Consumer receives ──► Consumer processes ──► Consumer ACKs ──► Broker removes
```

If the consumer crashes before ACK, the broker redelivers the message to another consumer (or the same one after a timeout) — leading to **at-least-once** delivery by default.

---

## 5. Apache Kafka

Kafka is a distributed, partitioned, replicated commit log designed for high-throughput event streaming.

### Kafka concepts

| Concept | Meaning |
|---------|---------|
| **Topic** | A category/feed name to which records are published |
| **Partition** | Ordered, immutable sequence of records within a topic |
| **Offset** | Monotonically increasing position within a partition |
| **Producer** | Publishes records to topics |
| **Consumer** | Subscribes to topics and processes records |
| **Consumer Group** | Set of consumers that share consumption; each partition goes to one member |
| **Broker** | A Kafka server |
| **Cluster** | Multiple brokers; ZooKRaft (KRaft) or ZooKeeper for metadata |
| **Replica** | Copies of partitions for fault tolerance |

### Ordering in Kafka

Ordering is guaranteed **within a partition**, not across a topic. To keep related events together, use a **partition key** (e.g., `user_id`) so all events for one user go to the same partition.

```
Topic: orders
Partition 0: [order-1, order-3, order-5]   ← user_id hash → 0
Partition 1: [order-2, order-4]            ← user_id hash → 1
Consumer group: each partition assigned to one consumer
```

### Kafka semantics

| Semantic | Meaning |
|----------|---------|
| **At-least-once** | Message delivered ≥ 1 time (default; may duplicate on retry) |
| **At-most-once** | Message delivered 0 or 1 time (may lose; disable retries) |
| **Exactly-once** | Message processed exactly once (requires idempotent consumers + transactions) |

Kafka supports **exactly-once semantics (EOS)** with idempotent producers and transactional consumers, but it's complex and has performance cost.

### Kafka CLI example

```bash
# Create a topic
bin/kafka-topics.sh --create --topic user-events --partitions 3 --replication-factor 1 --bootstrap-server localhost:9092

# Produce messages
bin/kafka-console-producer.sh --topic user-events --bootstrap-server localhost:9092
> {"user_id":1,"action":"signup"}
> {"user_id":1,"action":"purchase"}

# Consume from the beginning
bin/kafka-console-consumer.sh --topic user-events --from-beginning --bootstrap-server localhost:9092

# List consumer groups
bin/kafka-consumer-groups.sh --bootstrap-server localhost:9092 --list
```

---

## 6. RabbitMQ

RabbitMQ is a general-purpose message broker implementing AMQP. It supports flexible routing and a wide range of protocols.

### RabbitMQ concepts

| Concept | Meaning |
|---------|---------|
| **Exchange** | Receives messages from producers and routes them to queues |
| **Queue** | Buffers messages until consumers process them |
| **Binding** | Rule connecting an exchange to a queue |
| **Routing key** | Attribute on a message used by exchanges for routing |
| **Consumer** | Subscribes to a queue |
| **Ack** | Consumer tells RabbitMQ it finished processing |

### Exchange types

| Type | Routing behavior |
|------|------------------|
| **Direct** | Routes to queues with matching binding key |
| **Fanout** | Broadcasts to all bound queues (ignores routing key) |
| **Topic** | Wildcard pattern matching on routing key (`*.orders.*`) |
| **Headers** | Routes based on message headers, not routing key |

### RabbitMQ example (Python/pika)

```python
import pika

connection = pika.BlockingConnection(pika.ConnectionParameters('localhost'))
channel = connection.channel()

# Declare a durable queue
channel.queue_declare(queue='email_tasks', durable=True)

# Publish a persistent message
channel.basic_publish(
    exchange='',
    routing_key='email_tasks',
    body=b'{"user_id":42,"type":"welcome"}',
    properties=pika.BasicProperties(delivery_mode=2)  # persistent
)

# Consume with manual acknowledgment
def callback(ch, method, properties, body):
    process_email(body)
    ch.basic_ack(delivery_tag=method.delivery_tag)  # ack after success

channel.basic_consume(queue='email_tasks', on_message_callback=callback)
channel.start_consuming()
```

### RabbitMQ vs. Kafka

| | RabbitMQ | Kafka |
|---|----------|-------|
| Model | Smart broker / dumb consumer (broker tracks state) | Dumb broker / smart consumer (consumer tracks offset) |
| Strength | Complex routing, request-reply, task queues | High throughput, event streaming, replay |
| Delivery | At-least-once with acks | At-least-once; exactly-once with EOS |
| Ordering | Per-queue (FIFO) | Per-partition |
| Message retention | Deleted after ack | Retained by time/size (replayable) |
| Best for | Task distribution, RPC, flexible routing | Event sourcing, analytics pipelines, high-volume events |

---

## 7. Managed Queue Services (SQS, etc.)

Managed queues remove operational burden (patching, scaling, HA).

### Amazon SQS

| Type | Behavior |
|------|----------|
| **Standard** | High throughput, at-least-once, best-effort ordering |
| **FIFO** | Exactly-once processing, strict ordering, lower throughput |

```bash
# Send a message
aws sqs send-message --queue-url https://sqs.us-east-1.amazonaws.com/123456789012/my-queue \
  --message-body '{"order_id":101}'

# Receive and delete
aws sqs receive-message --queue-url ... --max-number-of-messages 10
aws sqs delete-message --queue-url ... --receipt-handle <handle>
```

### SQS visibility timeout

After a consumer receives a message, it's hidden from other consumers for the **visibility timeout**. If the consumer doesn't delete the message within that time, it reappears (redelivery). Set the timeout longer than your worst-case processing time.

### Other managed services

- **Google Cloud Pub/Sub:** Pull/subscribe model, global, at-least-once.
- **Azure Service Bus:** Queues and topics, sessions, transactions.
- **NATS:** Lightweight, high-performance, pub/sub and request-reply.

> **Recommendation:** Start with managed services (SQS, Pub/Sub) unless you need Kafka's replay or RabbitMQ's routing. Managed services reduce operational toil significantly.

---

## 8. Event-Driven Architecture (EDA)

**EDA** is an architectural style where services produce and consume events — notifications that something happened — and react autonomously.

### Core elements

| Element | Meaning |
|---------|---------|
| **Event** | An immutable fact: "Order #123 was placed at 10:15" |
| **Producer** | Service that emits events |
| **Consumer** | Service that reacts to events |
| **Broker** | Durable intermediate storage (Kafka, RabbitMQ, SQS) |
| **Event schema** | Contract defining event structure |

### Example EDA: e-commerce

```
Order Service ──"OrderPlaced"──► Broker ──► Payment Service
                                          │
                                          ├──► Inventory Service
                                          ├──► Email Service
                                          └──► Analytics Service
```

Each consumer is independent: if Email Service is down, orders still proceed, and emails are sent when it recovers (messages retained in broker).

### Benefits

- Loose coupling: services don't know about each other.
- Independent scaling: scale consumers independently.
- Replayability: new consumers can read historical events (Kafka).
- Extensibility: add new consumers without changing producers.

### Drawbacks

- Eventual consistency: not immediate.
- Harder debugging: need distributed tracing.
- Schema drift: producers and consumers must agree on event format.
- Operational complexity: brokers to run and monitor.

---

## 9. Events vs. Commands

| | Event | Command |
|---|-------|---------|
| Meaning | "Something happened" | "Do something" |
| Tense | Past tense: `OrderPlaced`, `PaymentCompleted` | Imperative: `PlaceOrder`, `CompletePayment` |
| Ownership | Producer owns; multiple consumers can react | One logical owner processes it |
| Audience | Broadcast (pub/sub) | Point-to-point (queue) |
| Example | `UserSignedUp` | `SendWelcomeEmail` |

### Naming convention

- **Events:** Past tense (`OrderPlaced`, `UserRegistered`, `InventoryReserved`).
- **Commands:** Imperative verb (`ProcessPayment`, `ShipOrder`, `CancelOrder`).

> **Best practice:** Keep events and commands separate. Events describe facts; commands request actions. Mixing them confuses ownership and coupling.

---

## 10. Idempotency and Exactly-Once Processing

Messaging systems default to **at-least-once** delivery: retries after crashes can cause duplicate processing. Consumers must be **idempotent** — processing the same message twice produces the same result as once.

### Idempotency strategies

| Strategy | How it works |
|----------|--------------|
| **Deduplication table** | Store processed message IDs; skip if seen |
| **Idempotent operations** | Use `UPDATE ... SET status='paid' WHERE status='pending'` (conditional) |
| **Unique constraints** | DB unique key prevents duplicate inserts |
| **Versioning** | Only apply if version matches |

### Deduplication example

```python
def handle_order_placed(message):
    msg_id = message.message_id  # from message header

    # Check if already processed
    if db.processed_messages.find_by_id(msg_id):
        return  # duplicate — skip

    # Process
    db.orders.create(...)

    # Record processing (same transaction as business logic)
    db.processed_messages.insert(msg_id)
```

### Exactly-once processing

Achieving exactly-once requires:
1. **Idempotent consumer** (handles duplicates safely).
2. **Deduplication** (detect and skip duplicates).
3. **Atomic commit** of business result + deduplication record (same DB transaction).
4. **Ack only after commit** (so crashes before commit → redelivery → dedup skips).

> **Reality:** True exactly-once is expensive. Most systems aim for **at-least-once + idempotent consumers**, which is effectively exactly-once from the user's perspective.

---

## 11. Ordering Guarantees

| System | Ordering guarantee |
|--------|-------------------|
| SQS Standard | Best-effort (not strict) |
| SQS FIFO | Strict within a message group |
| RabbitMQ queue | FIFO within a queue |
| Kafka partition | Strict within a partition |
| Kafka topic | Not across partitions |

### Achieving ordering

- **Kafka:** Use a partition key so all events for an entity (e.g., `order_id`) go to one partition; one consumer per partition in a group processes them in order.
- **RabbitMQ:** Single queue, single consumer (or use consumer groups with careful routing).
- **SQS FIFO:** Message group ID preserves ordering within a group.

### When ordering matters

- Financial transactions for the same account.
- State machine transitions (`OrderPlaced` before `OrderShipped`).
- Event sourcing (event order = state).

> **Trade-off:** Strict ordering reduces parallelism. If you don't need strict ordering, use more partitions/consumers for higher throughput.

---

## 12. Dead-Letter Queues and Retries

### Dead-letter queue (DLQ)

A DLQ holds messages that failed processing after N retries, preventing them from blocking the main queue.

```
Main Queue ──► Consumer (fail N times) ──► Dead Letter Queue
                                                      │
                                                      ◄── Operator inspects & replays
```

### Retry strategy

| Approach | Description |
|----------|-------------|
| **Immediate retry** | Retry right away (good for transient glitches) |
| **Exponential backoff** | Wait 1s, 2s, 4s, 8s... (good for overloaded downstream) |
| **Fixed delay** | Retry every N seconds |
| **DLQ after N failures** | Move to DLQ for manual inspection |

### Example: SQS redrive policy

```json
{
  "maxReceiveCount": 5,
  "deadLetterTargetArn": "arn:aws:sqs:...:my-queue-dlq"
}
```

After 5 failed receives, the message moves to the DLQ.

### DLQ operations

- Monitor DLQ depth (alert if > 0).
- Inspect failed messages (payload, error, count).
- Fix the bug, then **replay** DLQ messages back to the main queue.
- Never leave messages in DLQ indefinitely.

> **Caveat:** Messages in a DLQ often indicate real bugs (schema mismatches, downstream outages, bad data). Investigate rather than blindly replaying.

---

## 13. Event Schemas and Evolution

Events are contracts between producers and consumers. Schema changes must be backward-compatible.

### Schema formats

| Format | Description |
|--------|-------------|
| **JSON** | Human-readable, no schema enforcement |
| **Avro** | Binary, compact, schema in registry, strong evolution |
| **Protobuf** | Binary, strongly typed, code generation |
| **JSON Schema** | JSON-based schema validation |

### Schema Registry (Confluent/Kafka)

A central store for Avro/JSON Schema versions. Producers register schemas; consumers fetch them for validation and deserialization.

### Evolution rules

| Change | Backward compatible? |
|--------|---------------------|
| Add optional field | ✅ Yes |
| Remove field | ❌ No (old consumers break) |
| Rename field | ❌ No |
| Change field type | ❌ No (usually) |
| Add field with default | ✅ Yes |

> **Best practice:** Additive-only changes. Never rename or remove fields; deprecate by adding a new field and marking the old one unused. Use a Schema Registry to enforce compatibility at publish time.

---

## 14. Event Sourcing

**Event sourcing** stores state as an immutable sequence of events rather than (or in addition to) current state. To get current state, replay all events.

### Comparison

| | CRUD (state) | Event sourcing |
|---|--------------|----------------|
| Storage | Current state only | All events (append-only log) |
| Query current state | Read directly | Replay events (or use snapshot) |
| History | Lost unless audited | Full audit trail built-in |
| Replay | No | Yes — rebuild state, fix bugs |
| Complexity | Low | High |

### Example: order events

```
Event stream for Order #101:
1. OrderPlaced        {order_id:101, items:[...], total:99.99}
2. PaymentReceived    {order_id:101, amount:99.99}
3. OrderShipped       {order_id:101, tracking:"1Z999"}
```

Current state = replay all events in order.

### Snapshots

Replaying thousands of events is slow. Periodically store a **snapshot** (current state) and replay only events after the snapshot.

> **Caveat:** Event sourcing is powerful for audit and complex domains but adds significant operational and modeling complexity. Use it when you genuinely need full history or replay (financial ledgers, collaboration tools), not for every CRUD app.

---

## 15. CQRS (Command Query Responsibility Segregation)

**CQRS** separates read and write models into different models/data stores.

```
Commands (write) ──► Write model (DB) ──► Events ──► Read model(s) (cache, search, projections)
                                              │
                                              ▼
                                        Queries (read)
```

### Why CQRS

- Writes need validation, business rules, consistency.
- Reads need different shapes (denormalized, aggregated).
- Different scaling needs (read-heavy vs write-heavy).

### Example

```
Write model: PostgreSQL (orders table, normalized)
Read model: Elasticsearch (order search index), Redis (order summary cache)
Projection: consumes "OrderPlaced" events and updates both read stores
```

### CQRS + Event sourcing

Often combined: write model stores events, read models are projections built from events. But CQRS can exist without event sourcing (separate read/write databases synced via replication or CDC).

> **Guideline:** Don't adopt CQRS unless read and write workloads genuinely differ. It doubles your code and operational surface.

---

## 16. The Outbox Pattern

**Problem:** You need to atomically update the database and publish an event, but two-phase commit across DB and message broker is impractical.

**Solution:** The outbox table.

```
1. In one DB transaction:
   - Update business table (orders)
   - Insert event into outbox table

2. Separate process (CDC or polling):
   - Reads outbox table
   - Publishes events to broker
   - Marks outbox rows as published / deletes them
```

### Outbox schema example

```sql
CREATE TABLE outbox (
    id          BIGSERIAL PRIMARY KEY,
    aggregate_type VARCHAR(50) NOT NULL,
    aggregate_id  BIGINT NOT NULL,
    event_type    VARCHAR(100) NOT NULL,
    payload       JSONB NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    published_at  TIMESTAMPTZ
);
```

### Benefits

- Atomicity: DB update + event insert succeed or fail together.
- Reliability: events are not lost if the broker is temporarily down (polling retries).
- No distributed transactions.

> **Alternative:** Use Change Data Capture (Debezium) to stream DB changes to the broker without an outbox table.

---

## 17. Testing Event-Driven Systems

### Test levels

| Level | Focus | Tools |
|-------|-------|-------|
| **Unit** | Consumer logic with mocked broker | pytest, Jest, Go test |
| **Integration** | Producer + consumer + real/test broker | Testcontainers, LocalStack, embedded Kafka |
| **Contract** | Event schema compatibility | Schemathesis, Pact |
| **E2E** | Full flow across services | Cypress, Playwright, custom orchestration |

### Testing patterns

- **Testcontainers:** Spin up real Kafka/RabbitMQ in Docker for integration tests.
- **In-memory broker:** Fast unit tests (Redis streams, in-memory RabbitMQ).
- **Schema validation:** Validate events against the schema before publishing.
- **Consumer contract tests:** Ensure consumer can handle all producer schema versions.

### Example: integration test with Testcontainers (pseudo-code)

```python
# Spin up Kafka in Docker
with KafkaContainer() as kafka:
    producer = KafkaProducer(bootstrap_servers=kafka.bootstrap_servers)
    producer.send('orders', json.dumps(order).encode())

    consumer = KafkaConsumer('orders', bootstrap_servers=kafka.bootstrap_servers)
    msg = next(consumer)
    assert msg.value == expected
```

---

## 18. Operational Patterns and Observability

### Key metrics

| Metric | Meaning | Alert when |
|--------|---------|------------|
| **Queue depth** | Messages waiting to be consumed | Growing for > N minutes |
| **Consumer lag** | How far behind consumers are (Kafka offset lag) | Increasing lag |
| **Message rate** | Messages in/out per second | Sudden drop or spike |
| **Error rate** | Failed processing attempts | Spike |
| **DLQ depth** | Messages in dead-letter queue | > 0 |
| **Processing time** | Time from receive to ACK | p99 rising |

### Distributed tracing

Trace a request/cascade across services using a trace ID propagated in message headers.

```
Trace-ID: abc-123
Service A ──publish event (with trace-id)──► Broker ──► Service B (uses same trace-id)
```

Tools: Jaeger, Tempo, OpenTelemetry.

### Poison pill handling

A message that always fails (bad data, bug) causes repeated retries and blocks the queue.

**Handling:**
- Move to DLQ after N retries.
- Log and alert on poison pills.
- Skip and continue (don't let one bad message stall the queue).

### Backpressure

If consumers are slower than producers, the queue grows.

- Scale consumers horizontally.
- Add rate limiting to producers.
- Monitor queue depth and autoscale.

---

## 19. Practical Examples

### 19.1 Kafka producer/consumer (Python)

```python
from kafka import KafkaProducer, KafkaConsumer
import json

producer = KafkaProducer(
    bootstrap_servers=['localhost:9092'],
    value_serializer=lambda v: json.dumps(v).encode('utf-8'),
    acks='all',               # wait for all replicas
    retries=3
)

# Publish
producer.send('user-events', key=b'123', value={'user_id':123,'action':'signup'})
producer.flush()

consumer = KafkaConsumer(
    'user-events',
    bootstrap_servers=['localhost:9092'],
    group_id='email-service',
    auto_offset_reset='earliest',
    enable_auto_commit=False,   # manual commit for reliability
    value_deserializer=lambda v: json.loads(v.decode('utf-8'))
)

for msg in consumer:
    try:
        process_event(msg.value)
        consumer.commit()  # commit after success
    except Exception as e:
        log_error(e)
        # do NOT commit → message will be redelivered
```

### 19.2 RabbitMQ fanout (broadcast)

```python
# Producer publishes to fanout exchange
channel.exchange_declare(exchange='events', exchange_type='fanout')
channel.basic_publish(exchange='events', routing_key='', body=json.dumps(event))

# Each consumer binds its own queue to 'events'
channel.queue_declare(queue='email_queue')
channel.queue_bind(exchange='events', queue='email_queue')
```

### 19.3 SQS consumer with DLQ (Python/boto3)

```python
import boto3

sqs = boto3.client('sqs', region_name='us-east-1')
queue_url = 'https://sqs.us-east-1.amazonaws.com/123456789012/orders'

while True:
    resp = sqs.receive_message(
        QueueUrl=queue_url,
        MaxNumberOfMessages=10,
        WaitTimeSeconds=20,       # long polling
        VisibilityTimeout=30      # longer than max processing time
    )
    for msg in resp.get('Messages', []):
        try:
            process(msg['Body'])
            sqs.delete_message(QueueUrl=queue_url, ReceiptHandle=msg['ReceiptHandle'])
        except Exception:
            # Don't delete → will go to DLQ after maxReceiveCount
            log_error(msg)
```

### 19.4 Outbox pattern (SQL)

```sql
-- One transaction
BEGIN;
UPDATE orders SET status='paid' WHERE id=101;
INSERT INTO outbox (aggregate_type, aggregate_id, event_type, payload)
VALUES ('Order', 101, 'OrderPaid', '{"order_id":101,"amount":99.99}');
COMMIT;

-- Separate relay process publishes outbox rows to Kafka, then updates published_at
```

---

## 20. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is a message queue?**
**A:** A message queue is a buffer that holds messages sent by producers until consumers are ready to process them, enabling asynchronous, decoupled communication.

---

**Q2. What is the difference between synchronous and asynchronous communication?**
**A:** Synchronous: the caller waits for a response before continuing. Asynchronous: the sender publishes a message and continues immediately; the receiver processes it later.

---

**Q3. What is a producer and a consumer?**
**A:** A producer publishes messages to a broker. A consumer receives and processes messages from the broker.

---

**Q4. What is a topic vs. a queue?**
**A:** A queue delivers each message to exactly one consumer (point-to-point). A topic delivers each message to all subscribers (publish-subscribe).

---

**Q5. What is at-least-once delivery?**
**A:** A guarantee that a message will be delivered at least once, but duplicates are possible if the consumer crashes before acknowledging.

---

**Q6. What is message acknowledgment (ACK)?**
**A:** An ACK is the consumer telling the broker it has finished processing a message, so the broker can remove it from the queue.

---

**Q7. What is a dead-letter queue (DLQ)?**
**A:** A DLQ holds messages that failed processing after a configured number of retries, so they don't block the main queue and can be inspected later.

---

**Q8. What is an event in event-driven architecture?**
**A:** An event is an immutable fact that something happened (e.g., `OrderPlaced`), emitted by a producer and consumed by interested services.

---

**Q9. What is Kafka?**
**A:** Kafka is a distributed, partitioned, replicated commit log used for high-throughput event streaming and event-driven architectures.

---

**Q10. What is a consumer group?**
**A:** A consumer group is a set of consumers that jointly consume a topic; each partition is assigned to one member, enabling parallel processing.

---

**Q11. What is RabbitMQ?**
**A:** RabbitMQ is a general-purpose message broker supporting AMQP with exchanges, queues, bindings, and flexible routing patterns.

---

**Q12. What is Amazon SQS?**
**A:** SQS is a fully managed message queue service (Standard and FIFO) that decouples and scales distributed components without managing brokers.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. What is the difference between Kafka and RabbitMQ?**
**A:** Kafka is a distributed log optimized for high-throughput streaming and replay; consumers track their own offset. RabbitMQ is a smart broker with rich routing (exchanges, bindings) and tracks delivery state; better for task queues and complex routing.

---

**Q14. What is exactly-once processing?**
**A:** A guarantee that a message is processed precisely one time, even with retries. Requires idempotent consumers, deduplication, and atomic commit of results.

---

**Q15. How does Kafka guarantee ordering?**
**A:** Ordering is guaranteed within a partition. Use a partition key (e.g., `user_id`) so related events go to the same partition, and consume with one consumer per partition in a group.

---

**Q16. What is a poison pill message?**
**A:** A message that repeatedly fails processing (e.g., malformed data). It should be moved to a DLQ after N retries so it doesn't block the queue.

---

**Q17. What is the visibility timeout in SQS?**
**A:** The period after a consumer receives a message during which it's hidden from other consumers. If not deleted within this time, the message becomes visible again for redelivery.

---

**Q18. What is idempotency in messaging?**
**A:** Processing the same message multiple times produces the same result as processing it once. Required because at-least-once delivery can cause duplicates.

---

**Q19. What is a schema registry?**
**A:** A central store for event schemas (e.g., Avro) that producers register and consumers fetch, enforcing compatibility and enabling evolution.

---

**Q20. What is event sourcing?**
**A:** Storing application state as an immutable sequence of events. Current state is derived by replaying events; provides full audit history and replay capability.

---

**Q21. What is CQRS?**
**A:** Command Query Responsibility Segregation — separating write (command) and read (query) models, often with different data stores optimized for each.

---

**Q22. What is the outbox pattern?**
**A:** A reliability pattern where database changes and events are saved in the same local transaction (business table + outbox table), then a relay publishes outbox events to the broker.

---

**Q23. What is a poison pill and how do you handle it?**
**A:** A message that always fails. Handle by retrying N times then moving to a DLQ, alerting, and not letting it stall other messages.

---

**Q24. What is backpressure in messaging?**
**A:** Backpressure occurs when producers publish faster than consumers can process, causing queue depth to grow. Mitigate by scaling consumers, rate-limiting producers, or shedding load.

---

**Q25. What is a message header?**
**A:** Metadata attached to a message (e.g., message ID, timestamp, content type, trace ID, correlation ID) separate from the payload.

---

**Q26. What is long polling in SQS?**
**A:** WaitTimeSeconds > 0 makes SQS wait until a message is available or the timeout elapses, reducing empty responses and API costs.

---

**Q27. What is event schema evolution?**
**A:** Changing event structure over time in a backward-compatible way (additive-only changes) so old and new consumers can coexist.

---

**Q28. What is a correlation ID?**
**A:** An identifier passed through a chain of related messages/services to trace a single logical operation across distributed systems.

---

**Q29. What is a replay in Kafka?**
**A:** Consuming a topic from a previous offset (or from the beginning) to reprocess historical events — useful for new consumers, bug fixes, or rebuilding read models.

---

**Q30. What is fan-out in messaging?**
**A:** Delivering one message to multiple consumers/queues (e.g., a fanout exchange in RabbitMQ or multiple subscribers to a topic).

---

### 🔴 Advanced Level (≥ 10)

**Q31. What is the difference between at-least-once, at-most-once, and exactly-once?**
**A:** At-least-once: ≥ 1 delivery (duplicates possible). At-most-once: 0 or 1 delivery (loss possible). Exactly-once: exactly 1 processing (hardest; needs idempotency + transactions).

---

**Q32. How do you achieve exactly-once semantics in Kafka?**
**A:** Use idempotent producers (`enable.idempotence=true`), transactional consumers, and consumers that commit offsets and results atomically. Kafka's EOS makes this possible but complex.

---

**Q33. What is the dual-write problem and how does the outbox pattern solve it?**
**A:** Dual-write = updating DB and publishing to a broker separately; failure between them causes inconsistency. Outbox solves it by saving the event in the same DB transaction as the business change, then a relay publishes it.

---

**Q34. What is CDC and how is it used in event-driven systems?**
**A:** Change Data Capture (e.g., Debezium) streams database changes (insert/update/delete) to a message broker as events, enabling an outbox-like pattern without application code changes.

---

**Q35. How do you handle ordering across partitions in Kafka?**
**A:** You generally can't guarantee cross-partition order. Design so related events share a partition key (e.g., `order_id`), or use a single partition (sacrificing throughput) when strict global order is required.

---

**Q36. What is consumer lag and why monitor it?**
**A:** Consumer lag is the difference between the latest offset in a partition and the consumer's committed offset. Growing lag means consumers can't keep up; scale consumers or reduce processing time.

---

**Q37. How do you version event schemas without breaking consumers?**
**A:** Make additive-only changes (new optional fields). Never remove or rename fields. Use a Schema Registry to enforce backward compatibility at publish time. Consumers ignore unknown fields.

---

**Q38. What is a snapshot in event sourcing?**
**A:** A stored representation of current state at a point in time, so replays start from the snapshot plus subsequent events instead of from the beginning.

---

**Q39. How do you test consumers without a real broker?**
**A:** Use in-memory brokers or mocks for unit tests; use Testcontainers (real Kafka/RabbitMQ in Docker) for integration tests; validate schemas in contract tests.

---

**Q40. What is the difference between a command and an event?**
**A:** A command requests an action (`PlaceOrder`, imperative). An event reports a fact (`OrderPlaced`, past tense). Commands go to one owner; events can have many consumers.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. An order service publishes `OrderPlaced`, but the email service is down for 2 hours. What happens and what do you do?**
**A:**
1. Messages remain in the broker (Kafka retains them; RabbitMQ/SQS hold them).
2. The order service is unaffected — it publishes and continues (decoupling).
3. When email service recovers, it resumes consuming from where it left off (Kafka offset / SQS visibility / RabbitMQ unacked).
4. If the outage exceeds retention (Kafka log retention) or message TTL (SQS), messages may be lost — check retention settings and alert before that happens.
5. No action needed for normal broker retention; order emails are sent with a delay.

---

**Q42. A consumer processes the same message twice and creates duplicate records. How do you fix it?**
**A:**
1. Add a deduplication table storing processed `message_id`s.
2. Check the table at the start of handling; skip if already processed.
3. Insert the `message_id` in the same transaction as the business change (atomicity).
4. Only ACK/commit after the transaction commits.
5. Deploy and verify duplicates stop; backfill dedup table for recently processed IDs if needed.

---

**Q43. You need to send a welcome email after user signup, but the email service is slow. How do you avoid blocking the signup response?**
**A:**
1. In the signup handler, create the user in the DB and publish `UserSignedUp` to the broker.
2. Return `202 Accepted` to the client immediately.
3. The email service consumes `UserSignedUp` asynchronously and sends the email.
4. If the email service is down, the message waits in the broker and is sent later.
5. Optionally show the user "We've sent a confirmation email" rather than making them wait.

---

**Q44. Your Kafka consumer group is falling behind (lag growing). How do you fix it?**
**A:**
1. Confirm lag with `kafka-consumer-groups --describe`.
2. Check consumer processing time (p99) — is a downstream call slow?
3. Add more consumer instances (up to the number of partitions; extra instances sit idle).
4. Increase partition count if you need more parallelism (requires rebalancing; plan carefully).
5. Optimize the consumer logic (batch processing, async I/O).
6. If lag is historical (new consumer), let it catch up or reset offset to latest if old data is irrelevant.

---

**Q45. You need to migrate from RabbitMQ to Kafka. How do you approach it?**
**A:**
1. Map RabbitMQ exchanges/queues to Kafka topics (fanout → topic with multiple consumer groups; direct → keyed topic).
2. Run both brokers in parallel (dual-write during transition).
3. Migrate consumers one service at a time; keep producers on RabbitMQ until all consumers moved, then move producers.
4. Use a schema registry for Kafka events (RabbitMQ often lacks schemas).
5. Test ordering guarantees differ (RabbitMQ FIFO queue → Kafka partitioned topic; adjust partition keys).
6. Decommission RabbitMQ after verifying end-to-end flows and monitoring for message loss.

---

## 21. Glossary

| Term | Meaning |
|------|---------|
| **Producer** | Application that publishes messages |
| **Consumer** | Application that receives and processes messages |
| **Broker** | Middleware that stores and routes messages (Kafka, RabbitMQ, SQS) |
| **Queue** | FIFO buffer; each message consumed once |
| **Topic** | Pub-sub channel; each message delivered to all subscribers |
| **Message** | Payload plus headers/metadata |
| **ACK** | Consumer confirmation that processing is complete |
| **Offset** | Consumer's position in a partitioned log (Kafka) |
| **Consumer group** | Set of consumers sharing topic consumption |
| **At-least-once** | Delivery guarantee allowing duplicates |
| **Exactly-once** | Processing exactly one time (idempotency + transactions) |
| **DLQ** | Dead-letter queue for repeatedly failed messages |
| **Event** | Immutable fact that something happened |
| **Command** | Request to perform an action |
| **EDA** | Event-Driven Architecture |
| **Event sourcing** | Storing state as an append-only event log |
| **CQRS** | Separating read and write models |
| **Outbox pattern** | Atomic DB + event storage for reliable publishing |
| **CDC** | Change Data Capture — streaming DB changes as events |
| **Backpressure** | Producer faster than consumer; queue grows |
| **Poison pill** | Message that always fails processing |

---

## 22. Further Reading

- *Designing Event-Driven Systems* — Ben Stopford
- *Enterprise Integration Patterns* — Gregor Hohpe & Bobby Woolf
- *Designing Data-Intensive Applications* — Martin Kleppmann (chapters on streams, batch, and event sourcing)
- [Apache Kafka Documentation](https://kafka.apache.org/documentation/)
- [RabbitMQ Tutorials](https://www.rabbitmq.com/getstarted.html)
- [AWS SQS Developer Guide](https://docs.aws.amazon.com/AWSSimpleQueueService/latest/SQSDeveloperGuide/)
- [Martin Fowler — Event Sourcing](https://martinfowler.com/eaaDev/EventSourcing.html)
- [Martin Fowler — CQRS](https://martinfowler.com/bliki/CQRS.html)
- [Confluent — Schema Registry](https://docs.confluent.io/platform/current/schema-registry/)

---

### ✅ Summary

> **Message queues** decouple services by buffering messages between producers and consumers, enabling asynchronous communication, load leveling, and resilience. Use queues for point-to-point tasks and topics for fan-out events. Kafka suits high-throughput streaming and replay; RabbitMQ fits rich routing; managed services (SQS, Pub/Sub) reduce operations. Event-driven architectures rely on events (facts) and commands (actions), with idempotent consumers to handle at-least-once delivery. Use dead-letter queues, schema registries, the outbox pattern, and distributed tracing to operate reliably. Prefer eventual consistency; seek strict ordering only where business logic demands it.

*End of document.*
