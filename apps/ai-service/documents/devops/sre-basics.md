---
title: Site Reliability Engineering (SRE) Basics
topic: sre-basics
role: devops
license_note: Original engineering handbook material.
---

# Site Reliability Engineering (SRE) Basics — A Complete Guide

> **Author's note:** This document is a self-contained reference on Site Reliability Engineering (SRE) for DevOps engineers, platform engineers, and engineering managers. It covers SRE origins and principles, SLIs/SLOs/error budgets, toil reduction, incident response, blameless postmortems, change management, canary releases, capacity planning, on-call practices, alerting, reliability vs velocity trade-offs, and building SRE teams. It assumes familiarity with software engineering, operations, and basic cloud concepts but goes deep enough to be useful for implementing SRE practices in production. A large Q&A section follows the body.

---

## Table of Contents

1. [Introduction to SRE](#1-introduction-to-sre)
2. [SRE vs DevOps](#2-sre-vs-devops)
3. [SRE Principles](#3-sre-principles)
4. [SLIs, SLOs, and Error Budgets](#4-slis-slos-and-error-budgets)
5. [Error Budget Policy](#5-error-budget-policy)
6. [Toil Reduction](#6-toil-reduction)
7. [Change Management](#7-change-management)
8. [Canary Releases](#8-canary-releases)
9. [Capacity Planning](#9-capacity-planning)
10. [Monitoring and Alerting](#10-monitoring-and-alerting)
11. [Incident Response](#11-incident-response)
12. [Blameless Postmortems](#12-blameless-postmortems)
13. [On-Call Practices](#13-on-call-practices)
14. [Reliability vs Velocity](#14-reliability-vs-velocity)
15. [SRE Team Structure](#15-sre-team-structure)
16. [Implementing SRE](#16-implementing-sre)
17. [Practical Examples](#17-practical-examples)
18. [Questions & Answers](#18-questions--answers)
19. [Glossary](#19-glossary)
20. [Further Reading](#20-further-reading)

---

## 1. Introduction to SRE

**Site Reliability Engineering (SRE)** is a discipline that applies software engineering practices to operations and infrastructure problems. Originated at Google in 2003, SRE aims to balance reliability, performance, and cost while enabling rapid feature delivery.

### Core idea

SRE treats operations as a software problem. Instead of manual ticket-driven operations, SRE teams write code to automate operational tasks, define reliability targets (SLIs/SLOs), and use error budgets to balance feature velocity with system reliability.

```
Traditional ops:                  SRE:
Manual ticket-driven work         Code-driven automation
"I broke production"              Error budget decides launch readiness
Firefighting                      Blameless postmortems, toil reduction
Ad-hoc monitoring                 SLIs/SLOs, alerting on symptoms
Admins who write scripts          Software engineers who run production
```

### What SRE is NOT

- Not just DevOps with a different title.
- Not only about being on-call.
- Not about achieving 100% reliability (that's impossible and expensive).
- Not a separate team that owns all infrastructure while devs throw code over the wall.

---

## 2. SRE vs DevOps

| Aspect | DevOps | SRE |
|--------|--------|-----|
| **Origin** | Cultural movement (2009+) | Engineering discipline (Google, 2003) |
| **Focus** | Culture, collaboration, CI/CD | Reliability, SLIs/SLOs, error budgets |
| **Primary tool** | CI/CD pipelines, IaC | SLIs, SLOs, error budgets, automation |
| **Philosophy** | "Dev and Ops work together" | "Ops is a software problem" |
| **Success metric** | Deployment frequency, lead time | Availability, latency, error budget |
| **Relationship** | DevOps is the culture; SRE is one implementation | SRE is one way to implement DevOps |

### Relationship

DevOps describes *what* to achieve (collaboration, automation, rapid delivery). SRE describes *how* to achieve it with concrete practices (SLIs, SLOs, error budgets, toil budgets). Many SRE teams practice DevOps; many DevOps teams adopt SRE practices.

---

## 3. SRE Principles

Google's SRE book outlines key principles:

| Principle | Description |
|-----------|-------------|
| **Accept failure** | Systems will fail; design for it. 100% reliability is impossible and expensive. |
| **Embrace risk** | Balance reliability with innovation velocity using error budgets. |
| **Automate toil** | Reduce repetitive manual work through automation. |
| **Monitor everything** | Instrument systems; alert on symptoms, not causes. |
| **Simplicity** | Simple systems are more reliable than complex ones. |
| **Release engineering** | Treat releases as a first-class concern with testing, rollout, rollback. |
| **Capacity planning** | Forecast capacity needs before they become emergencies. |

### The 50% rule

Google's SRE teams spend at least 50% of their time on engineering work (building tools, improving systems) and no more than 50% on operational work (tickets, pages, manual tasks). If operational work exceeds 50%, the team is overloaded and must reduce load or add headcount.

---

## 4. SLIs, SLOs, and Error Budgets

### SLI (Service Level Indicator)

A quantitative measure of service level.

```
SLI = (good events) / (valid events) × 100%
```

Examples:
- Request availability: successful requests / total requests
- Latency: % of requests under 200ms
- Freshness: data no older than N minutes

### SLO (Service Level Objective)

A target value for an SLI over a time window.

| SLI | SLO example | Window |
|-----|-------------|--------|
| Availability | 99.9% of requests succeed | 30 days |
| Latency | 95% of requests < 200ms | 30 days |
| Freshness | 99% of dashboard data < 5 min old | 7 days |

### Error budget

```
Error budget = 100% − SLO
```

| SLO | Error budget | Meaning |
|-----|-------------|---------|
| 99.9% | 0.1% | ~43 minutes downtime per 30 days |
| 99.99% | 0.01% | ~4.3 minutes per 30 days |
| 99.999% | 0.001% | ~26 seconds per 30 days |

---

## 5. Error Budget Policy

The error budget is the primary tool for balancing reliability and feature velocity.

| State | Action |
|-------|--------|
| **Budget remaining** | Ship features freely; deploy as usual |
| **Budget approaching threshold** | Slow rollouts, extra testing, canary deployments |
| **Budget exhausted** | Freeze features; all engineering effort goes to reliability |

### Error budget burn rate

| Burn rate | Time to exhaust budget | Action |
|-----------|----------------------|--------|
| 14.4× | 1 hour | Page immediately |
| 1.44× | 1 day | Page during business hours |
| 0.144× | 10 days | Ticket |

### Example (30-day window, 99.9% SLO)

- Budget = 0.1% bad events = 43.2 minutes of errors.
- If error rate burns 14.4× normal, budget exhausts in 1 hour → page on-call immediately.
- Alert on burn rate, not just raw error rate. A 5% error rate for 1 minute may be fine; 0.5% for 10 hours may exhaust the budget.

---

## 6. Toil Reduction

**Toil** is manual, repetitive, automatable work that lacks enduring value and scales linearly with service growth.

### Toil vs engineering work

| Toil (reduce/eliminate) | Engineering work (invest in) |
|-------------------------|------------------------------|
| Manual restarts | Auto-healing systems |
| Manual deployments | CI/CD pipelines |
| Manual ticket handling | Self-service tools |
| Repetitive manual checks | Automated monitoring |
| Manual data entry | Automation |
| Context switching | Focused project time |

### The 50% rule

SREs should spend no more than 50% of their time on operational work (tickets, pages, manual tasks). At least 50% should be engineering work (building tools, improving systems).

### Reducing toil

| Step | Action |
|------|--------|
| **Identify** | Track time spent on operational work |
| **Automate** | Replace manual steps with scripts/tools |
| **Self-service** | Let developers do their own deployments, database resets |
| **Eliminate** | Stop doing work that doesn't add value |

### Toil calculation example

| Activity | Time/week | Automatable? | Action |
|----------|-----------|--------------|--------|
| Manual deployments | 6 hours | Yes | Build CI/CD pipeline |
| Responding to pages | 4 hours | Partially | Improve alerts, add auto-remediation |
| Answering support tickets | 5 hours | Yes | Build self-service portal |
| **Total toil** | **15 hours** | | **Target: reduce to < 5 hours** |

---

## 7. Change Management

### The risk of change

Most production incidents are caused by changes (code deploys, config changes, infrastructure changes). SRE treats changes as first-class risk.

### Change management practices

| Practice | Description |
|----------|-------------|
| **Gradual rollout** | Deploy to small subset first, then expand |
| **Canary deployments** | Route small % of traffic to new version |
| **Blue-green deployments** | Two identical environments; switch traffic |
| **Feature flags** | Deploy code dark, enable at runtime |
| **Automated rollback** | Roll back automatically on health check failure |
| **Pre-deploy testing** | Staging, integration, contract tests |
| **Post-deploy verification** | Smoke tests, synthetic checks |

### Change risk assessment

| Risk factor | Low risk | High risk |
|-------------|----------|-----------|
| Blast radius | Single service, non-critical | Entire service, customer-facing |
| Rollback ease | One command, seconds | Complex, manual, hours |
| Testing coverage | High automated coverage | Manual testing only |
| Previous history | No prior incidents | Multiple prior incidents |

### Change approval

| Risk level | Approval needed |
|------------|-----------------|
| Low | Self-serve, automated |
| Medium | Peer review + on-call awareness |
| High | Change review board, incident commander awareness |

---

## 8. Canary Releases

A **canary release** rolls out a new version to a small subset of users/servers first, then gradually increases traffic if healthy.

### Canary flow

```
1. Deploy new version to 1% of traffic
2. Monitor error rate, latency for 10-30 minutes
3. If healthy: increase to 10%, then 50%, then 100%
4. If unhealthy: rollback immediately, investigate
```

### Canary evaluation criteria

| Metric | Threshold | Action |
|--------|-----------|--------|
| Error rate | > baseline × 2 | Rollback |
| Latency p95 | > baseline × 1.5 | Pause rollout |
| CPU/memory | > 80% | Pause rollout |
| Business metric (conversion) | Drop > 5% | Rollback |

### Canary implementation

```yaml
# Kubernetes Argo Rollouts canary example
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: my-app
spec:
  replicas: 5
  strategy:
    canary:
      steps:
        - setWeight: 20        # 20% to new version
        - pause: {duration: 5m}  # Wait 5 minutes
        - setWeight: 50        # 50% to new version
        - pause: {duration: 10m}
        - setWeight: 100       # 100% to new version
```

---

## 9. Capacity Planning

### Why capacity planning

Prevent outages caused by resource exhaustion (CPU, memory, disk, connections, bandwidth).

### Capacity planning process

1. **Measure current usage** (CPU, memory, disk, network, connections).
2. **Forecast growth** based on historical trends and business plans.
3. **Model failure scenarios** (AZ loss, region loss, traffic spikes).
4. **Provision headroom** (typically 30-50% overhead).
5. **Review regularly** (monthly/quarterly).

### Little's Law

```
L = λ × W
```

Where:
- L = average number of items in the system
- λ = average arrival rate
- W = average time an item spends in the system

Useful for capacity planning of queues, connection pools, and batch processing.

### Capacity planning example

| Metric | Current | Growth rate | 12-month projection | Headroom (50%) | Required capacity |
|--------|---------|-------------|---------------------|----------------|-------------------|
| CPU | 40 cores | 20%/yr | 48 cores | +50% | 72 cores |
| Memory | 128 GB | 15%/yr | 147 GB | +50% | 221 GB |
| Disk | 2 TB | 30%/yr | 2.6 TB | +50% | 3.9 TB |
| Connections | 5,000 | 25%/yr | 6,250 | +50% | 9,375 |

---

## 10. Monitoring and Alerting

### Monitoring pillars

| Pillar | Purpose |
|--------|---------|
| **Metrics** | Numeric aggregates over time |
| **Logs** | Discrete events |
| **Traces** | Causal request paths |
| **Synthetic probes** | External uptime checks |

### RED method (services)

| Metric | Meaning |
|--------|---------|
| **Rate** | Requests per second |
| **Errors** | Failed requests per second |
| **Duration** | Request latency percentiles |

### USE method (infrastructure)

| Metric | Meaning |
|--------|---------|
| **Utilization** | % of resource used (CPU, memory) |
| **Saturation** | Degree resources have extra work queued |
| **Errors** | Count of errors (timeouts, retries, OOM) |

### Alerting principles

- Alert on **symptoms**, not causes.
- Include **runbooks** with every alert.
- Set appropriate **for durations** to avoid flapping.
- Page only for **actionable** issues.
- Test alerts regularly.

### Example alert (Prometheus)

```yaml
groups:
  - name: api
    rules:
      - alert: HighErrorRate
        expr: rate(http_requests_total{status=~"5.."}[5m]) / rate(http_requests_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: "High API error rate"
          runbook: "https://wiki.example.com/runbooks/high-error-rate"
```

---

## 11. Incident Response

### Incident lifecycle

```
Detection → Triage → Mitigation → Resolution → Postmortem
```

### Incident severity

| Severity | Definition | Response |
|----------|-----------|----------|
| **SEV-1** | Customer-facing outage, data loss | Page immediately, all hands |
| **SEV-2** | Degraded service, partial outage | Page on-call, fix within hours |
| **SEV-3** | Minor issue, workaround available | Ticket, fix during business hours |

### Incident roles

| Role | Responsibility |
|------|----------------|
| **Incident Commander** | Overall coordination, decision-making |
| **Scribe** | Documents timeline, decisions, actions |
| **Communications** | Updates stakeholders, customers |
| **Investigator** | Debugs root cause |
| **Mitigator** | Implements fixes, rollbacks |

### Incident communication

- Acknowledge quickly (within 5-10 minutes).
- Provide regular updates (every 15-30 minutes).
- Be transparent about what is known and unknown.
- Post-incident: send summary to affected users.

---

## 12. Blameless Postmortems

### Purpose

Learn from incidents without blaming individuals. Focus on process and system improvements.

### Postmortem structure

| Section | Content |
|---------|---------|
| **Summary** | What happened, when, impact |
| **Timeline** | Chronological events |
| **Root cause** | Why did it happen? |
| **Impact** | Users affected, duration, revenue |
| **Action items** | Fixes, monitoring improvements |
| **Lessons learned** | What went well, what didn't |

### Blameless culture

| Blame culture | Blameless culture |
|---------------|-------------------|
| "Who broke it?" | "How did the system allow this?" |
| Punish mistakes | Fix systemic issues |
| Hide mistakes | Share learnings widely |
| Individual accountability | Systemic improvement |

### Example postmortem action items

```
- [ ] Add connection pooling to checkout service (backend team, due: 2024-01-20)
- [ ] Add alert for DB connection pool usage > 80% (platform team, due: 2024-01-18)
- [ ] Add pre-deploy checklist for connection pool sizing (platform team, due: 2024-01-25)
```

---

## 13. On-Call Practices

### On-call rotation

| Pattern | Description |
|---------|-------------|
| **Primary/secondary** | Primary responds first; secondary backs up |
| **Follow-the-sun** | Handoff between geographic teams |
| **Weekly rotation** | Same person for a full week |
| **Daily rotation** | New person each day |

### On-call best practices

| Practice | Description |
|----------|-------------|
| **Limited on-call time** | Max 1 week per month per person |
| **Comp time** | Time off after on-call week |
| **Escalation policy** | Secondary paged if primary doesn't respond in 15 min |
| **Runbooks** | Documented procedures for common alerts |
| **Post-incident decompression** | Time off after major incidents |
| **No pages for non-urgent** | Use tickets for non-urgent issues |

### On-call load rule

If an on-call engineer receives more than ~2 pages per week on average, the on-call load is too high. Investigate alert tuning, automation, or system reliability.

---

## 14. Reliability vs Velocity

### The tension

- **Velocity:** Ship features quickly, experiment, move fast.
- **Reliability:** Keep systems stable, available, performant.

### Error budget as the decision mechanism

| Error budget state | Decision |
|--------------------|----------|
| Plenty remaining | Ship features freely; accept some risk |
| Approaching threshold | Slow rollouts, extra testing, canary |
| Exhausted | Freeze features; 100% focus on reliability |

### Example decision

| Scenario | Error budget | Decision |
|----------|-------------|----------|
| New feature launch, budget 80% remaining | 80% | Ship with canary, monitor closely |
| Same launch, budget 20% remaining | 20% | Delay, fix reliability issues first |
| Critical bug fix, budget 10% remaining | 10% | Ship immediately (fixes reliability) |

---

## 15. SRE Team Structure

### Team models

| Model | Description |
|-------|-------------|
| **Dedicated SRE team** | Separate team owns reliability, consults with product teams |
| **Embedded SREs** | SREs embedded within product teams |
| **SRE as a platform** | SRE team builds platform/tools used by product teams |
| **Rotating SRE** | Product team members rotate on-call and SRE duties |

### Recommended: Embedded + Platform

- **Embedded SREs** work with product teams on day-to-day reliability.
- **Platform SRE team** builds shared tooling (monitoring, deployment, incident response).

### SRE team responsibilities

| Responsibility | Description |
|----------------|-------------|
| **Reliability** | Define and track SLIs/SLOs, error budgets |
| **Incident response** | Lead incident response, postmortems |
| **Tooling** | Build monitoring, deployment, automation tools |
| **Consulting** | Advise product teams on reliability best practices |
| **On-call** | Primary or secondary on-call rotation |

---

## 16. Implementing SRE

### Adoption roadmap

| Phase | Focus | Activities |
|-------|-------|------------|
| **Phase 1: Observe** | Measure | Implement SLIs, SLOs, error budgets; basic monitoring |
| **Phase 2: Stabilize** | Reduce incidents | Incident response, postmortems, alert tuning |
| **Phase 3: Automate** | Reduce toil | CI/CD, auto-remediation, self-service |
| **Phase 4: Optimize** | Improve reliability | Chaos engineering, capacity planning, cost optimization |

### Getting started checklist

- [ ] Define SLIs for critical services
- [ ] Set SLOs and error budgets
- [ ] Implement alerting on symptoms
- [ ] Establish on-call rotation
- [ ] Run first blameless postmortem
- [ ] Identify top 3 toil items and automate one
- [ ] Create runbooks for top 5 alerts
- [ ] Establish change management process

---

## 17. Practical Examples

### 19.1 SLO and error budget dashboard (PromQL)

```promql
# Availability SLI over last 30 days
sum(rate(http_requests_total{status=~"2.."}[30d])) / sum(rate(http_requests_total[30d])) * 100

# Error budget consumed
100 - sum(rate(http_requests_total{status=~"2.."}[30d])) / sum(rate(http_requests_total[30d])) * 100
```

### 19.2 Error budget alert (Prometheus)

```yaml
groups:
  - name: error-budget
    rules:
      - alert: ErrorBudgetBurnRateHigh
        expr: 
          # Simplified: error rate over last hour vs budget
          rate(http_requests_total{status=~"5.."}[1h]) / rate(http_requests_total[1h]) > 0.00144
        for: 1h
        labels:
          severity: critical
        annotations:
          summary: "Error budget burning at 14.4x rate"
          runbook: "https://wiki.example.com/runbooks/error-budget"
```

### 19.3 Canary deployment (Argo Rollouts)

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: payments-service
spec:
  replicas: 5
  strategy:
    canary:
      steps:
        - setWeight: 10
        - pause: {duration: 10m}
        - setWeight: 25
        - pause: {duration: 15m}
        - setWeight: 50
        - pause: {duration: 30m}
        - setWeight: 100
  template:
    spec:
      containers:
        - name: payments
          image: payments:v2.1.0
```

### 19.4 SRE dashboard (Grafana panels)

```
Panel 1: Service availability (SLI vs SLO line)
Panel 2: Error budget remaining (gauge)
Panel 3: Error budget burn rate (graph)
Panel 4: RED metrics (Rate, Errors, Duration)
Panel 5: Recent deployments (annotations)
Panel 6: Open incidents count
```

### 19.5 Toil tracking spreadsheet

| Task | Frequency | Time/instance | Time/month | Automatable? | Priority |
|------|-----------|---------------|------------|--------------|----------|
| Manual deployment | 20/week | 30 min | 10 hours | Yes | High |
| Database restart | 2/week | 45 min | 1.5 hours | Yes | Medium |
| Log rotation check | 1/week | 30 min | 0.5 hours | Yes | Low |
| User access requests | 10/week | 15 min | 2.5 hours | Yes | High |
| **Total** | | | **14.5 hours** | | |

---

## 18. Questions & Answers

### 🟢 Beginner Level (≥ 10)

**Q1. What is SRE?**
**A:** Site Reliability Engineering (SRE) is a discipline that applies software engineering practices to operations and infrastructure, focusing on reliability, automation, and balancing feature velocity with system stability.

---

**Q2. Who created SRE?**
**A:** SRE was originated by Ben Treynor Sloss at Google in 2003.

---

**Q3. What is the difference between SRE and DevOps?**
**A:** DevOps is a cultural movement emphasizing collaboration between development and operations. SRE is a concrete implementation of DevOps principles with specific practices like SLIs, SLOs, error budgets, and toil reduction.

---

**Q4. What is an SLI?**
**A:** A Service Level Indicator is a quantitative measure of service level, such as availability (% successful requests) or latency (% under 200ms).

---

**Q5. What is an SLO?**
**A:** A Service Level Objective is a target value for an SLI over a time window (e.g., 99.9% availability over 30 days).

---

**Q6. What is an error budget?**
**A:** The allowable amount of failure (100% − SLO). If SLO is 99.9%, the error budget is 0.1% bad events over the window.

---

**Q7. What is toil?**
**A:** Toil is manual, repetitive, automatable work that lacks enduring value and scales linearly with service growth.

---

**Q8. What is the 50% rule in SRE?**
**A:** SREs should spend no more than 50% of their time on operational work and at least 50% on engineering work (building tools, improving systems).

---

**Q9. What is a blameless postmortem?**
**A:** A postmortem that focuses on process and system improvements rather than blaming individuals for incidents.

---

**Q10. What is a canary release?**
**A:** A canary release rolls out a new version to a small subset of traffic first, then gradually increases if healthy, reducing blast radius of bad deploys.

---

**Q11. What is capacity planning?**
**A:** Capacity planning is forecasting resource needs (CPU, memory, storage, network) based on current usage and growth trends to prevent outages.

---

**Q12. What is Little's Law?**
**A:** Little's Law states L = λ × W, where L is average number of items in a system, λ is arrival rate, and W is average time in system. Used for capacity planning of queues and connection pools.

---

### 🟡 Intermediate Level (≥ 15)

**Q13. How do error budgets balance reliability and velocity?**
**A:** When error budget remains, teams can ship features freely. When budget is exhausted, feature work stops and all effort goes to reliability until the budget recovers.

---

**Q14. What is the difference between an SLA and an SLO?**
**A:** An SLA is a contractual commitment to customers (often with penalties). An SLO is an internal target. SLAs are external promises; SLOs are internal goals.

---

**Q15. What is a burn rate alert?**
**A:** An alert based on how fast the error budget is being consumed (e.g., 14.4× normal burn = page immediately).

---

**Q16. What is toil reduction?**
**A:** Toil reduction is the practice of automating or eliminating repetitive manual operational work so engineers can focus on engineering improvements.

---

**Q17. What is change management in SRE?**
**A:** Change management is the practice of controlling how changes (deploys, config changes) are made to production to minimize risk, using practices like canary releases, feature flags, and automated rollback.

---

**Q18. What is a canary release?**
**A:** A canary release deploys a new version to a small subset of users first, monitors health, then gradually expands if healthy.

---

**Q19. What is capacity planning?**
**A:** Capacity planning forecasts resource needs based on current usage and growth to prevent resource exhaustion outages.

---

**Q20. What is incident response?**
**A:** Incident response is the process of detecting, diagnosing, mitigating, and resolving production incidents, followed by postmortem analysis.

---

**Q21. What is an incident commander?**
**A:** The incident commander leads the incident response, makes decisions, and coordinates responders during an incident.

---

**Q22. What is a blameless postmortem?**
**A:** A postmortem that focuses on systemic causes and process improvements rather than blaming individuals.

---

**Q23. What is on-call rotation?**
**A:** On-call rotation is the schedule by which engineers take turns being available to respond to incidents outside business hours.

---

**Q24. What is alert fatigue?**
**A:** Alert fatigue occurs when too many alerts cause engineers to ignore them, increasing the risk of missing real issues.

---

**Q25. What is monitoring vs observability?**
**A:** Monitoring asks "Is the system up?" Observability asks "Why is it behaving this way?" Observability includes monitoring plus the ability to investigate novel issues.

---

**Q26. What are the three pillars of observability?**
**A:** Logs, metrics, and traces.

---

**Q27. What is an error budget policy?**
**A:** A policy that defines what actions to take based on error budget state (ship features freely, slow rollouts, or freeze features).

---

**Q28. What is synthetic monitoring?**
**A:** Synthetic monitoring uses automated scripts to probe services from external locations to verify availability and performance.

---

**Q29. What is real user monitoring (RUM)?**
**A:** RUM collects performance and error data from actual users' browsers and devices in production.

---

**Q30. What is SRE on-call load?**
**A:** On-call load is the amount of alerting and incident response work an on-call engineer handles; if it exceeds ~2 pages/week, the load is too high.

---

### 🔴 Advanced Level (≥ 10)

**Q31. How do you set SLOs for a new service with no historical data?**
**A:** Start with industry benchmarks and business requirements, set conservative SLOs, measure for 4-8 weeks, then adjust based on actual performance and user feedback.

---

**Q32. What is the relationship between SLOs and SLAs?**
**A:** SLOs are internal targets; SLAs are external contractual commitments. SLOs should be stricter than SLAs to provide buffer before contractual penalties apply.

---

**Q33. How do you handle alert fatigue in SRE teams?**
**A:** Alert on symptoms not causes, tune thresholds, group related alerts, retire noisy alerts, page only for actionable issues, and regularly review alert effectiveness.

---

**Q34. What is the relationship between error budget and feature freeze?**
**A:** When error budget is exhausted, feature work stops and all engineering effort focuses on reliability until the budget recovers (next window or after fixes).

---

**Q35. What is chaos engineering?**
**A:** Chaos engineering is the practice of intentionally injecting failures into systems to verify resilience and identify weaknesses before they cause production incidents.

---

**Q36. How do you implement canary releases in Kubernetes?**
**A:** Use tools like Argo Rollouts, Flagger, or native Kubernetes deployments with weighted traffic splitting to route small % of traffic to new versions and monitor health before full rollout.

---

**Q37. What is a service level commitment (SLC)?**
**A:** An SLC is similar to an SLA but used internally between teams rather than with external customers.

---

**Q38. How do you measure toil?**
**A:** Track time spent on operational tasks (tickets, pages, manual deployments, manual data entry) and categorize as toil vs engineering work. Target < 50% toil for SRE teams.

---

**Q39. What is a runbook?**
**A:** A runbook is a documented procedure for responding to alerts or incidents, including what to check, likely causes, and steps to fix.

---

**Q40. How do you scale SRE practices across multiple teams?**
**A:** Build platform teams that provide shared tooling (monitoring, deployment, incident response), embed SREs in product teams, and establish company-wide SLO and incident standards.

---

### 🧪 Scenario-Based (≥ 5)

**Q41. Your error budget is exhausted mid-quarter. What do you do?**
**A:**
1. Immediately freeze non-critical feature work.
2. Allocate all engineering effort to reliability improvements.
3. Identify top contributors to error budget consumption (high error rate services, frequent incidents).
4. Fix top issues first (often monitoring gaps, flaky deployments, unstable dependencies).
5. Communicate to product stakeholders why feature work is paused.
6. Resume feature work only when error budget recovers (new window or after fixes reduce error rate).

---

**Q42. A critical service has 99.0% availability over the last month, below the 99.9% SLO. What do you do?**
**A:**
1. Analyze error budget consumption: how much budget remains for the rest of the window?
2. Identify top causes of unavailability (incidents, deploy failures, dependency outages).
3. Pause non-critical feature work if error budget is near exhaustion.
4. Prioritize reliability work: fix top failure modes, improve monitoring/alerting, add redundancy.
5. Review SLO appropriateness: is 99.9% realistic for this service?
6. Create action items from postmortems of recent incidents.

---

**Q43. Your SRE team spends 80% of time on operational work (tickets, pages). How do you fix it?**
**A:**
1. Track and categorize all operational work for 2-4 weeks.
2. Identify top toil sources (manual deployments, repeated pages, ticket handling).
3. Automate the top 2-3 toil sources first (CI/CD, auto-remediation, self-service).
4. Request additional headcount or reduce operational scope if toil cannot be reduced below 50%.
5. Implement on-call rotation limits and comp time to prevent burnout.
6. Review progress quarterly.

---

**Q44. A new service is launching with no historical performance data. How do you set SLOs?**
**A:**
1. Use industry benchmarks and business requirements as starting points.
2. Set conservative initial SLOs (e.g., 99.5% availability rather than 99.99%).
3. Instrument comprehensively to measure actual performance.
4. Review after 4-8 weeks of production data and adjust SLOs.
5. Communicate to stakeholders that SLOs will be refined as data accumulates.

---

**Q45. Your team has been on-call for 3 weeks straight due to a flaky service. How do you address it?**
**A:**
1. Rotate on-call immediately to give the current person rest.
2. Identify the root cause of the flakiness (flaky dependency, bad code, infrastructure).
3. Temporarily increase alert thresholds or disable non-critical alerts to reduce pages.
4. Prioritize fixing the flaky service over new feature work.
5. Add monitoring to detect the flakiness pattern earlier.
6. Conduct a postmortem on the on-call burden itself.

---

## 19. Glossary

| Term | Meaning |
|------|---------|
| **SRE** | Site Reliability Engineering — applying software engineering to operations |
| **SLI** | Service Level Indicator — quantitative measure of service level |
| **SLO** | Service Level Objective — target for an SLI |
| **Error budget** | Allowable failures (100% − SLO) |
| **Toil** | Manual, repetitive, automatable operational work |
| **Canary release** | Gradual rollout to subset of users |
| **Error budget policy** | Rules for shipping vs reliability work based on budget |
| **Postmortem** | Blameless review of an incident |
| **Incident commander** | Person leading incident response |
| **On-call rotation** | Schedule for engineers to respond to incidents |
| **Alert fatigue** | Desensitization due to too many alerts |
| **Runbook** | Documented procedure for incident response |
| **Capacity planning** | Forecasting resource needs |
| **Shared responsibility model** | Division of security/responsibility between provider and customer |

---

## 20. Further Reading

- *Site Reliability Engineering* — Betsy Beyer et al. (Google)
- *The Site Reliability Workbook* — Betsy Beyer et al.
- *Designing Data-Intensive Applications* — Martin Kleppmann
- [Google SRE Book (free online)](https://sre.google/sre-book/)
- [Google SRE Workbook (free online)](https://sre.google/sre-book/workbook/)
- [SRE Fundamentals — Coursera](https://www.coursera.org/)
- [HashiCorp SRE Blog](https://www.hashicorp.com/blog/)
- [Netflix Chaos Monkey](https://github.com/Netflix/chaosmonkey)

---

### ✅ Summary

> **SRE** applies software engineering to operations to build reliable, scalable systems. Core concepts: SLIs measure service level, SLOs set targets, error budgets balance reliability vs velocity, and toil reduction frees engineers for engineering work. SRE teams own reliability through monitoring, alerting, incident response, blameless postmortems, and on-call practices. Canary releases, error budget policies, and change management reduce deployment risk. Implement SRE incrementally: measure first, then reduce toil, then optimize reliability. The goal is not 100% reliability, but the right balance of reliability and feature velocity for your users.

*End of document.*
