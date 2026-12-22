---
title: CI/CD in DevOps
topic: ci-cd
---

# CI/CD in DevOps — A Complete Guide

> **Author's note:** This document is a self-contained reference on Continuous Integration and Continuous Delivery/Deployment (CI/CD) within the DevOps culture. It includes concepts, pipeline stages, tooling, best practices, code examples, and a large Q&A section at the end.

---

## Table of Contents

1. [Introduction to DevOps](#1-introduction-to-devops)
2. [What Is CI/CD?](#2-what-is-cicd)
3. [Continuous Integration (CI)](#3-continuous-integration-ci)
4. [Continuous Delivery vs. Continuous Deployment](#4-continuous-delivery-vs-continuous-deployment)
5. [The CI/CD Pipeline — Stage by Stage](#5-the-cicd-pipeline--stage-by-stage)
6. [CI/CD Best Practices](#6-cicd-best-practices)
7. [The CI/CD Tooling Ecosystem](#7-the-cicd-tooling-ecosystem)
8. [DevSecOps — Security in the Pipeline](#8-devsecops--security-in-the-pipeline)
9. [Metrics: Measuring CI/CD Success](#9-metrics-measuring-cicd-success)
10. [Common Challenges and How to Solve Them](#10-common-challenges-and-how-to-solve-them)
11. [Practical Examples](#11-practical-examples)
12. [Questions & Answers](#12-questions--answers)
13. [Glossary](#13-glossary)
14. [Further Reading](#14-further-reading)

---

## 1. Introduction to DevOps

**DevOps** is a set of cultural philosophies, practices, and tools that increases an organization's ability to deliver applications and services at high velocity. It breaks down the traditional silos between **Development (Dev)** and **Operations (O)** teams.

### Core DevOps principles

| Principle | Description |
|-----------|-------------|
| **Collaboration** | Dev and Ops work as a single team with shared goals. |
| **Automation** | Manual, repetitive tasks are automated (builds, tests, deployments, infra). |
| **Continuous improvement** | Feedback loops drive incremental improvement. |
| **Customer-centricity** | Fast, reliable delivery of value to the end user. |
| **Measurement** | Decisions are based on metrics, not opinions. |

### The DevOps infinity loop

The DevOps lifecycle is often drawn as an infinity loop (`∞`) with two halves:

- **Left side (Dev):** Plan → Code → Build → Test
- **Right side (Ops):** Release → Deploy → Operate → Monitor

CI/CD is the **engine** that powers the transitions between these phases.

---

## 2. What Is CI/CD?

**CI/CD** stands for:

- **CI — Continuous Integration**
- **CD — Continuous Delivery** *or* **Continuous Deployment** (the acronym is shared)

Together, CI/CD is the practice of **automating the integration, testing, delivery, and deployment** of software changes so that teams can ship small, frequent, reliable updates.

### Why it matters

Before CI/CD, teams often worked in long-lived branches and released in large, risky "big bang" batches (sometimes only a few times a year). Integration was painful, bugs surfaced late, and rollbacks were catastrophic.

With CI/CD:

- Changes are integrated **many times per day**.
- Bugs are found **within minutes**, not months.
- Releases become **routine, low-risk events**.
- Teams ship **faster** with **higher quality**.

### The "three pillars" of CI/CD

```
CI  →  build + test automatically on every commit
CD  →  deliver/deploy automatically to environments
     →  enable fast, safe, repeatable releases
```

---

## 3. Continuous Integration (CI)

### Definition

> **Continuous Integration** is the practice of merging all developers' working copies into a shared mainline several times a day, with each merge verified by an automated build and automated tests.

### The CI workflow

1. Developer writes code on a short-lived feature branch.
2. Developer pushes commits to the shared repository (e.g., GitHub, GitLab, Bitbucket).
3. A **CI server** detects the push (via webhook) and triggers a **pipeline**.
4. The pipeline:
   - **Checks out** the code
   - **Installs dependencies**
   - **Builds/compiles** the project
   - **Runs unit tests**
   - **Runs static analysis / linting**
   - **Produces an artifact** (e.g., a `.jar`, a Docker image)
5. Results are reported back to the developer (pass ✅ / fail ❌).
6. If it fails, the team **fixes it immediately** — the mainline stays green.

### Why CI is powerful

| Benefit | Explanation |
|---------|-------------|
| **Early bug detection** | Problems are caught within minutes of being introduced. |
| **Reduced integration risk** | No "merge hell" at the end of a sprint. |
| **Faster feedback** | Developers know quickly if they broke something. |
| **Always-releasable mainline** | The `main` branch is always in a deployable state. |
| **Better collaboration** | Everyone works against a shared, tested baseline. |

### Core CI practices

- **Maintain a single source repository** (e.g., Git).
- **Automate the build** — one command should build the whole project.
- **Make the build self-testing** — tests run automatically.
- **Commit to the mainline every day** (or more often).
- **Every commit should build the mainline on an integration machine**.
- **Keep the build fast** — ideally under 10 minutes.
- **Fix broken builds immediately** — a broken mainline is a stop-the-line event.
- **Test in a clone of the production environment**.
- **Make it easy to get the latest deliverables**.

### Example: a simple CI step (GitHub Actions)

```yaml
name: CI

on:
  push:
    branches: [ main ]
  pull_request:

jobs:
  build-and-test:
    runs-on: ubuntu-latest

    steps:
      - name: Checkout code
        uses: actions/checkout@v4

      - name: Set up Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '20'

      - name: Install dependencies
        run: npm ci

      - name: Lint
        run: npm run lint

      - name: Run unit tests
        run: npm test

      - name: Build
        run: npm run build
```

---

## 4. Continuous Delivery vs. Continuous Deployment

Both are "CD", but they are **not the same**.

### Continuous Delivery

> The code is **always in a deployable state**, and every change that passes automated tests can be **released to production at the push of a button**.

- The **final deployment step is manual** (a human decides *when*).
- A release candidate is automatically built, tested, and deployed to **staging**.
- This gives business teams control over release timing (marketing campaigns, compliance windows, etc.).

### Continuous Deployment

> Every change that passes all automated tests is **automatically deployed to production**, with no human intervention.

- No manual approval gate — the pipeline *is* the release process.
- Requires **very high test coverage**, robust monitoring, and feature flags.
- Suitable for teams with mature automation and a culture of small, safe changes.

### Comparison table

| Aspect | Continuous Delivery | Continuous Deployment |
|--------|--------------------|-----------------------|
| Deployment to production | **Manual trigger** | **Automatic** |
| Human approval | Yes | No |
| Risk tolerance | Moderate | Low (needs strong safety nets) |
| Release cadence | As often as desired | Every passing commit |
| Automation maturity | High | Very high |
| Typical users | Regulated / enterprise | SaaS / high-velocity teams |

> **Rule of thumb:** Continuous Deployment *requires* Continuous Delivery to work well. You cannot skip the safety net.

### Visual pipeline difference

```
Continuous Delivery:
  commit → build → test → deploy to staging → [MANUAL APPROVAL] → deploy to prod

Continuous Deployment:
  commit → build → test → deploy to staging → deploy to prod (automatic)
```

---

## 5. The CI/CD Pipeline — Stage by Stage

A **CI/CD pipeline** is an automated sequence of stages that moves code from a developer's machine to production. Below is a typical pipeline.

```
┌────────┐   ┌────────┐   ┌────────┐   ┌────────┐   ┌────────┐   ┌─────────┐   ┌────────┐   ┌───────────┐
│ Commit │ → │ Build  │ → │  Test  │ → │Package │ → │ Deploy │ → │ Deploy  │ → │  Verify│ → │  Monitor  │
│        │   │        │   │        │   │        │   │  Dev   │   │ Staging │   │        │   │           │
└────────┘   └────────┘   └────────┘   └────────┘   └────────┘   └─────────┘   └────────┘   └───────────┘
   (CI ────────────────────────────────────────────────)   (CD ───────────────────────────────────)
```

### Stage 1 — Source / Commit

- Triggered by a **git push**, **pull request**, or **merge**.
- Webhooks notify the CI server.
- The pipeline checks out the exact commit SHA.

### Stage 2 — Build

- Compiles source code.
- Resolves and installs dependencies.
- For containers: builds a **Docker image**.
- Output: a **build artifact** (binary, image, zip, package).

### Stage 3 — Test

Typically a tiered testing strategy:

| Test type | What it checks | Speed | Scope |
|-----------|---------------|-------|-------|
| **Unit tests** | Individual functions/classes | Very fast | Tiny |
| **Integration tests** | Components + DB/APIs | Medium | Medium |
| **End-to-end (E2E) tests** | Full user workflows | Slow | Large |
| **Contract tests** | API compatibility | Fast | Medium |
| **Performance/load tests** | Throughput, latency | Slow | System |
| **Security tests (SAST/DAST)** | Vulnerabilities | Medium | Code/System |

> **Test pyramid:** many fast unit tests, fewer integration tests, fewest E2E tests.

### Stage 4 — Package / Artifact

- The verified artifact is stored in an **artifact repository** (e.g., Nexus, Artifactory, GitHub Packages, Docker registry).
- Artifacts are **immutable** and **versioned** (semantic versioning, commit SHA tags).
- The *same* artifact is promoted across environments — never rebuilt.

### Stage 5 — Deploy to Development/Test

- Automatic deployment to a dev environment.
- Smoke tests run to confirm the app starts and basic routes work.

### Stage 6 — Deploy to Staging

- Staging mirrors production as closely as possible.
- Full regression, E2E, and performance tests run here.
- UAT (User Acceptance Testing) may happen here.

### Stage 7 — Approval (Continuous Delivery only)

- Manual gate for business sign-off, compliance, or scheduled releases.
- In Continuous Deployment, this stage is skipped.

### Stage 8 — Deploy to Production

Deployment strategies matter a lot:

| Strategy | Description | Pros | Cons |
|----------|-------------|------|------|
| **Recreate** | Stop old, start new | Simple | Downtime |
| **Rolling** | Replace instances gradually | No downtime, simple | Slow rollback |
| **Blue-Green** | Two identical environments; switch traffic | Instant rollback | Double infra cost |
| **Canary** | Route small % of traffic to new version | Low blast radius | Complex routing |
| **Feature flags** | Deploy dark, enable at runtime | Decouples deploy from release | Extra tooling |

### Stage 9 — Verify / Post-deployment tests

- Smoke tests and synthetic transactions against production.
- Health checks and readiness probes.

### Stage 10 — Monitor & Feedback

- Metrics, logs, traces (observability).
- Alerts on error rates, latency, saturation.
- Automatic rollback if SLOs are breached.

---

## 6. CI/CD Best Practices

### Code & version control
- **Trunk-based development** — short-lived branches, frequent merges to `main`.
- **Small, atomic commits** — easier to review and roll back.
- **Meaningful commit messages** and linked issue references.

### Pipeline design
- **Fail fast** — run the cheapest, fastest checks first (lint → unit → integration → E2E).
- **Keep pipelines fast** — target < 10 min for CI feedback; parallelize jobs.
- **Make pipelines deterministic and reproducible** — same inputs → same outputs.
- **Use pipeline-as-code** — store pipeline definitions in the repo (e.g., `.github/workflows/`, `.gitlab-ci.yml`, `Jenkinsfile`).
- **Cache dependencies** to speed up builds.
- **Idempotent deployments** — re-running a deploy should be safe.

### Artifacts & environments
- **Build once, deploy many** — promote the same artifact across environments.
- **Immutable artifacts** — never overwrite a released version.
- **Ephemeral environments** — spin up per-PR preview environments.

### Quality & safety
- **Enforce quality gates** — coverage thresholds, lint rules, security scans.
- **Automate rollbacks** — every deployment needs a rollback plan.
- **Feature flags** to decouple deploy from release.
- **Shift left on testing and security**.

### Culture
- **Broken mainline = top priority** — fix immediately.
- **Blameless postmortems** after incidents.
- **Everyone owns the pipeline** — not just "the DevOps team".

---

## 7. The CI/CD Tooling Ecosystem

### CI/CD servers / orchestrators

| Tool | Type | Notes |
|------|------|-------|
| **Jenkins** | Self-hosted | Huge plugin ecosystem, very flexible, high maintenance |
| **GitHub Actions** | SaaS | Native to GitHub, marketplace of actions |
| **GitLab CI/CD** | SaaS/self-hosted | Fully integrated into GitLab |
| **CircleCI** | SaaS | Fast, Docker-first |
| **Travis CI** | SaaS | Simple, historically popular for OSS |
| **Azure DevOps Pipelines** | SaaS/self-hosted | Strong Microsoft/Azure integration |
| **Argo CD** | GitOps | Kubernetes-native continuous delivery |
| **Tekton** | Kubernetes-native | Cloud-native pipeline framework |
| **TeamCity** | Self-hosted | JetBrains, powerful build chains |
| **Buildkite** | Hybrid | Runs on your own agents |
| **Drone** | Container-native | Lightweight |

### Supporting tools

| Category | Examples |
|----------|----------|
| **Source control** | GitHub, GitLab, Bitbucket, Azure Repos |
| **Artifact repositories** | Artifactory, Nexus, GitHub Packages, Docker Hub, ECR, GCR |
| **Containerization** | Docker, Podman, Buildah |
| **Orchestration** | Kubernetes, ECS, Nomad |
| **Infrastructure as Code** | Terraform, Pulumi, CloudFormation, Ansible |
| **Config management** | Ansible, Chef, Puppet |
| **Testing** | JUnit, pytest, Jest, Cypress, Playwright, Postman, k6, JMeter |
| **Security scanning** | Snyk, Trivy, SonarQube, Checkmarx, OWASP ZAP, Dependabot |
| **GitOps** | Argo CD, Flux CD |
| **Observability** | Prometheus, Grafana, Datadog, New Relic, ELK, OpenTelemetry |
| **Secrets management** | Vault, AWS Secrets Manager, SOPS, Sealed Secrets |

---

## 8. DevSecOps — Security in the Pipeline

**DevSecOps** integrates security into every phase of CI/CD rather than treating it as a final audit.

### Where security fits in the pipeline

| Stage | Security activity | Example tools |
|-------|-------------------|---------------|
| Code | **SAST** (Static Application Security Testing) | SonarQube, Semgrep, CodeQL |
| Dependencies | **SCA** (Software Composition Analysis) | Snyk, Dependabot, OWASP Dependency-Check |
| Container | **Image scanning** | Trivy, Clair, Grype |
| IaC | **IaC scanning** | Checkov, tfsec, KICS |
| Runtime | **DAST** (Dynamic Application Security Testing) | OWASP ZAP, Burp Suite |
| Secrets | **Secret scanning** | Gitleaks, TruffleHog, GitHub secret scanning |
| Deploy | **Policy as code** | OPA/Gatekeeper, Kyverno |

### Principles
- **Shift left** — catch issues early when they're cheap to fix.
- **Automate security gates** — fail the build on critical vulnerabilities.
- **Least privilege** for pipeline credentials.
- **Never hard-code secrets** — use a secrets manager.
- **Sign artifacts** (Sigstore, cosign) and verify at deploy time (supply chain security).

---

## 9. Metrics: Measuring CI/CD Success

The industry-standard metrics come from **DORA** (DevOps Research and Assessment):

| Metric | Definition | Elite target |
|--------|-----------|--------------|
| **Lead Time for Changes** | Time from commit to running in production | < 1 hour |
| **Deployment Frequency** | How often you deploy to production | On-demand (multiple/day) |
| **Change Failure Rate** | % of deployments causing a failure | 0–15% |
| **Mean Time to Restore (MTTR)** | Time to recover from a failure | < 1 hour |

### Additional pipeline metrics

- **Build success rate** (% of green builds)
- **Pipeline duration** (p50 / p95)
- **Test flakiness rate**
- **Queue/wait time** before jobs start
- **Test coverage** %
- **Escaped defects** (bugs found in prod)

> **Remember:** metrics are for **improvement**, not for **blame**.

---

## 10. Common Challenges and How to Solve Them

| Challenge | Symptom | Solution |
|-----------|---------|----------|
| **Slow pipelines** | Builds take > 30 min, devs context-switch | Parallelize, cache, split jobs, use faster runners |
| **Flaky tests** | Tests fail randomly | Quarantine flaky tests, fix root cause, retry only known-flaky ones |
| **Long-lived branches** | Painful merges, conflicts | Trunk-based development, short-lived branches, feature flags |
| **Snowflake environments** | "Works on my machine" | IaC, containerization, reproducible environments |
| **Secrets in code** | Leaked credentials | Secret scanning, Vault, pre-commit hooks |
| **No rollback plan** | Outages drag on | Blue-green/canary, automated rollback, DB migration strategy |
| **Manual approvals bottleneck** | Releases wait for one person | Automate quality gates, use continuous deployment |
| **Poor observability** | Can't tell if deploy broke things | Metrics, logs, traces, SLOs, automated verification |
| **Pipeline sprawl** | Every repo has a unique pipeline | Standardize templates, reusable workflows |
| **Cost** | CI minutes / runners expensive | Optimize caching, self-hosted runners, right-size jobs |

---

## 11. Practical Examples

### 11.1 GitLab CI/CD pipeline (`.gitlab-ci.yml`)

```yaml
stages:
  - build
  - test
  - package
  - deploy

variables:
  IMAGE_TAG: $CI_REGISTRY_IMAGE:$CI_COMMIT_SHORT_SHA

build:
  stage: build
  image: node:20
  script:
    - npm ci
    - npm run build
  artifacts:
    paths:
      - dist/

unit-test:
  stage: test
  image: node:20
  script:
    - npm ci
    - npm test -- --coverage

lint:
  stage: test
  image: node:20
  script:
    - npm ci
    - npm run lint

docker-build:
  stage: package
  image: docker:24
  services:
    - docker:24-dind
  script:
    - docker build -t $IMAGE_TAG .
    - docker push $IMAGE_TAG
  only:
    - main

deploy-staging:
  stage: deploy
  script:
    - echo "Deploying $IMAGE_TAG to staging..."
    - kubectl set image deployment/app app=$IMAGE_TAG -n staging
  environment:
    name: staging
  only:
    - main

deploy-production:
  stage: deploy
  script:
    - echo "Deploying $IMAGE_TAG to production..."
    - kubectl set image deployment/app app=$IMAGE_TAG -n production
  environment:
    name: production
  when: manual          # ← Continuous Delivery: manual gate
  only:
    - main
```

### 11.2 Jenkinsfile (declarative pipeline)

```groovy
pipeline {
    agent any

    environment {
        IMAGE = "myapp:${env.BUILD_NUMBER}"
    }

    stages {
        stage('Checkout') {
            steps { checkout scm }
        }

        stage('Build') {
            steps {
                sh 'mvn clean package -DskipTests'
            }
        }

        stage('Test') {
            steps {
                sh 'mvn test'
            }
            post {
                always {
                    junit 'target/surefire-reports/*.xml'
                }
            }
        }

        stage('Docker Build & Push') {
            steps {
                sh "docker build -t ${IMAGE} ."
                sh "docker push ${IMAGE}"
            }
        }

        stage('Deploy to Staging') {
            steps {
                sh "kubectl set image deployment/app app=${IMAGE} -n staging"
            }
        }

        stage('Deploy to Production') {
            when { branch 'main' }
            input {
                message "Deploy ${IMAGE} to production?"
                ok "Deploy"
            }
            steps {
                sh "kubectl set image deployment/app app=${IMAGE} -n production"
            }
        }
    }

    post {
        success { echo 'Pipeline succeeded ✅' }
        failure { echo 'Pipeline failed ❌' }
        always  { cleanWs() }
    }
}
```

### 11.3 GitHub Actions with matrix build

```yaml
name: CI Matrix

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    strategy:
      matrix:
        node-version: [18, 20, 22]
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: ${{ matrix.node-version }}
          cache: 'npm'
      - run: npm ci
      - run: npm test
```

### 11.4 Minimal Dockerfile for a CI-friendly build

```dockerfile
# Multi-stage build for small, reproducible images
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
RUN npm ci --omit=dev
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
```

---

## 12. Questions & Answers

### 🟢 Beginner Level

**Q1. What does CI/CD stand for?**
**A:** **CI** = Continuous Integration; **CD** = Continuous Delivery *or* Continuous Deployment.

---

**Q2. In one sentence, what is Continuous Integration?**
**A:** The practice of frequently merging code changes into a shared mainline, where every merge is automatically built and tested.

---

**Q3. What is the difference between Continuous Delivery and Continuous Deployment?**
**A:** In **Continuous Delivery**, every change is *ready* to be deployed to production, but the final deploy is triggered **manually**. In **Continuous Deployment**, every change that passes all tests is deployed to production **automatically**, with no human intervention.

---

**Q4. Why is CI/CD important?**
**A:** It enables **faster, safer, more frequent releases** by catching bugs early, reducing integration pain, automating repetitive work, and giving teams confidence to deploy.

---

**Q5. What is a CI/CD pipeline?**
**A:** An automated sequence of stages — typically build → test → package → deploy — that moves code from a commit to a running environment.

---

**Q6. What is a build artifact?**
**A:** The output of the build stage — a versioned, immutable file (e.g., a JAR, an npm package, a Docker image) that is stored and deployed across environments.

---

**Q7. What triggers a CI pipeline?**
**A:** Usually a **git push**, **pull request**, **merge**, or **scheduled run**. The trigger is delivered via a **webhook** from the Git host to the CI server.

---

**Q8. What is "build once, deploy many"?**
**A:** A principle that says you should build your artifact **once** and promote **the exact same artifact** through all environments (dev → staging → prod), rather than rebuilding per environment. This guarantees consistency.

---

**Q9. What does "shift left" mean?**
**A:** Moving testing and security activities **earlier** in the software lifecycle (to the left on a timeline), where defects are cheaper and faster to fix.

---

**Q10. What is a broken build, and why is it urgent?**
**A:** A broken build is a pipeline failure on the mainline. It's urgent because no one can safely integrate or deploy until it's fixed — the team should treat it as a stop-the-line event.

---

### 🟡 Intermediate Level

**Q11. What are the main stages of a CI/CD pipeline?**
**A:** Source/commit → Build → Test → Package → Deploy to dev → Deploy to staging → (Approval) → Deploy to prod → Verify → Monitor.

---

**Q12. What is trunk-based development and why does it pair well with CI?**
**A:** A branching model where developers commit to a single shared `main` (trunk) using very short-lived feature branches. It pairs with CI because frequent, small merges reduce integration risk and keep the pipeline green.

---

**Q13. Explain the test pyramid.**
**A:** A testing strategy with:
- **Many unit tests** (fast, cheap, narrow)
- **Some integration tests** (medium)
- **Few E2E tests** (slow, brittle, expensive)
It avoids slow, flaky pipelines by not over-relying on E2E tests.

---

**Q14. What is "pipeline as code"?**
**A:** Defining the CI/CD pipeline in a version-controlled file (e.g., `Jenkinsfile`, `.gitlab-ci.yml`, `.github/workflows/*.yml`) so the pipeline is reviewed, versioned, and reproducible like application code.

---

**Q15. What is the difference between a build, a release, and a deployment?**
**A:**
- **Build:** compiling source into an artifact.
- **Release:** making that artifact available/approved for deployment.
- **Deployment:** installing and running the artifact in an environment.
Feature flags let you deploy code without releasing it to users.

---

**Q16. What is a canary deployment?**
**A:** A deployment strategy where a new version is rolled out to a **small percentage** of traffic first. If it behaves well, traffic is gradually increased; if not, it's rolled back — minimizing blast radius.

---

**Q17. What is blue-green deployment?**
**A:** Two identical environments — **blue** (current) and **green** (new). Deploy to green, test it, then switch traffic from blue to green. Rollback is instant (switch back).

---

**Q18. What is a rolling deployment?**
**A:** Gradually replacing old instances with new ones, one or a few at a time, so the application stays available throughout.

---

**Q19. What is an immutable artifact, and why does it matter?**
**A:** An artifact that is **never modified** after being published (a new version is published instead). It matters because it guarantees that what you tested is exactly what you deploy — critical for reproducibility and auditing.

---

**Q20. How do you handle secrets in a CI/CD pipeline?**
**A:** Never commit secrets to the repo. Use:
- A **secrets manager** (HashiCorp Vault, AWS Secrets Manager, Azure Key Vault)
- The CI platform's **encrypted secrets** (GitHub Actions secrets, GitLab CI variables)
- **Secret scanning** tools (Gitleaks, TruffleHog) to catch accidental commits
- **OIDC** short-lived tokens instead of long-lived cloud keys.

---

**Q21. What is GitOps, and how does it relate to CD?**
**A:** GitOps is a CD approach where the **desired state of infrastructure and applications is stored in Git**, and an operator (e.g., Argo CD, Flux) **continuously reconciles** the live cluster to match Git. Git becomes the single source of truth; deployments are `git commit`s.

---

**Q22. What are quality gates?**
**A:** Automated checks that must pass before a pipeline proceeds — e.g., minimum test coverage, no critical vulnerabilities, lint rules, performance thresholds. They enforce standards consistently.

---

**Q23. How do you make a CI pipeline faster?**
**A:**
- Run jobs in **parallel**
- **Cache** dependencies (npm, pip, Maven)
- Use **incremental builds**
- Run fastest tests first (**fail fast**)
- Use larger/faster runners or self-hosted runners
- Skip unnecessary work with path filters
- Split E2E tests and run them less frequently.

---

**Q24. What are ephemeral/preview environments?**
**A:** Temporary environments spun up **per pull request** so reviewers can see the change live. They're destroyed when the PR is closed, giving realistic testing without polluting shared environments.

---

### 🔴 Advanced Level

**Q25. How do you handle database migrations in a CI/CD pipeline?**
**A:** Use **backward-compatible, expand-contract migrations**:
1. **Expand:** add new columns/tables (both old and new code work).
2. **Migrate:** deploy code that writes to both.
3. **Contract:** remove the old columns/tables after the rollout.
Run migrations as a separate, versioned step (e.g., Flyway, Liquibase, Alembic) with automatic rollback strategies. Never make a destructive change in the same deploy as a code change that depends on it.

---

**Q26. How do you implement automatic rollback?**
**A:** Combine deployment strategy + health signals:
- Canary/blue-green deployments
- Automated **smoke tests** and **SLO checks** post-deploy
- Monitor error rate/latency against thresholds
- If thresholds breach → trigger `kubectl rollout undo`, Argo Rollouts abort, or flip traffic back to blue.

---

**Q27. What is the difference between SAST, DAST, SCA, and IAST?**
**A:**
- **SAST** — static analysis of source code (white-box).
- **DAST** — dynamic testing of a running app (black-box).
- **SCA** — scanning third-party dependencies for known CVEs.
- **IAST** — instrumented runtime analysis combining SAST and DAST.

---

**Q28. How do you secure the CI/CD supply chain?**
**A:**
- Pin actions/images to **immutable digests**
- **Sign artifacts** (Sigstore/cosign) and verify signatures
- Generate and verify **SBOMs** (Software Bills of Materials)
- Use **least-privilege** pipeline tokens
- Scan images and dependencies
- Enforce **policy as code** (OPA) at deploy time
- Isolate build environments and audit logs.

---

**Q29. What are the DORA metrics?**
**A:** Four key metrics for DevOps performance: **Lead Time for Changes**, **Deployment Frequency**, **Change Failure Rate**, and **Mean Time to Restore (MTTR)**.

---

**Q30. Why do flaky tests matter, and how do you handle them?**
**A:** Flaky tests erode trust in the pipeline — teams start ignoring failures. Handle by:
- **Quarantining** flaky tests (run separately, don't block merges)
- Fixing root causes (timing, test data, shared state)
- Using retries **only** for known-flaky tests
- Tracking flakiness as a metric.

---

**Q31. What is a "monorepo" CI/CD strategy and its challenges?**
**A:** A single repo containing multiple projects/services. Challenges include scaling builds, avoiding unnecessary rebuilds (solved with **affected/project-graph** detection), and managing permissions. Tools like Nx, Turborepo, Bazel help.

---

**Q32. How do you decide between self-hosted and SaaS CI/CD?**
**A:**
- **SaaS:** fast to adopt, low maintenance, but cost scales and data leaves your network.
- **Self-hosted:** full control, compliance-friendly, can run on your infra, but high maintenance and security burden.
- Hybrid approaches (e.g., Buildkite, GitHub self-hosted runners) are common.

---

**Q33. What is an SBOM?**
**A:** A **Software Bill of Materials** — a machine-readable inventory of all components and dependencies in an artifact. It's used for vulnerability tracking and supply-chain compliance (e.g., SPDX, CycloneDX formats).

---

**Q34. How do feature flags interact with CI/CD?**
**A:** Feature flags **decouple deployment from release**. You deploy code to production (which CI/CD handles) while the feature remains off until you enable it. This enables trunk-based development, canary releases, and instant kill-switches.

---

**Q35. What is the difference between idempotency and determinism in pipelines?**
**A:**
- **Idempotent:** running the step twice produces the same end state (safe to re-run).
- **Deterministic:** given the same inputs, it always produces the same outputs.
Good pipelines should be **both** — re-runnable and reproducible.

---

**Q36. How do you version a container image in CI/CD?**
**A:** Use a combination of:
- **Immutable tag** — commit SHA (e.g., `app:sha-abc123`)
- **Semantic version** for releases (e.g., `app:1.4.2`)
- Avoid relying on `latest` in production — it's mutable and ambiguous.

---

**Q37. What is a pipeline "gate" vs. a pipeline "stage"?**
**A:** A **stage** is a logical phase (build, test, deploy). A **gate** is a condition that must be satisfied to proceed — e.g., a manual approval, a policy check, or a threshold on a metric.

---

**Q38. How do you handle multi-environment promotion?**
**A:** Promote the **same immutable artifact** across environments (dev → staging → prod) via **environment-specific configuration** (config maps, parameter stores, env vars). Never rebuild per environment; only change configuration.

---

**Q39. What is "configuration drift" and how does CI/CD help?**
**A:** Configuration drift is when environments diverge from the desired state over time due to manual changes. CI/CD + **Infrastructure as Code** enforce the desired state by re-applying declarative config on every pipeline run.

---

**Q40. What are typical security gates in a pipeline?**
**A:** Dependency CVE scanning, SAST on changed code, container image scanning, IaC policy checks, secret scanning, and license compliance checks. Critical findings should **fail the pipeline**.

---

### 🧪 Scenario-Based Questions

**Q41. Your pipeline takes 45 minutes and developers are complaining. What do you do?**
**A:**
1. **Profile** the pipeline — find the slowest stages (usually E2E or builds).
2. **Parallelize** independent jobs.
3. **Cache** dependencies and build layers.
4. Move E2E tests to a **post-merge or nightly** job; keep PR pipelines fast.
5. Use **matrix** builds only for the OS/language versions that matter.
6. Consider **affected-only** builds in a monorepo.
7. Target < 10 min for PR feedback.

---

**Q42. A production deploy broke checkout. How do you recover fast?**
**A:**
1. **Roll back immediately** (blue-green flip, canary abort, or `kubectl rollout undo`).
2. Communicate in the incident channel.
3. **Postmortem** — blameless, find root cause.
4. Add a **regression test** and a **smoke test** that would have caught it.
5. Improve the **safety net**: canary with automatic abort, feature flag the change.

---

**Q43. How would you introduce CI/CD to a team that currently deploys manually via FTP?**
**A:**
1. Start with **CI only** — automate build and tests on every push.
2. Containerize or package the app for **reproducible artifacts**.
3. Automate deploys to a **staging environment** first.
4. Add **manual approval gates** for production (Continuous Delivery).
5. Add observability, then move to **Continuous Deployment** once trust is established.
6. Iterate — culture change matters more than tooling.

---

**Q44. How do you prevent developers from pushing broken code to `main`?**
**A:** Branch protection rules: required **status checks** (CI must pass), required **reviews**, no direct pushes to `main`, **signed commits**, and pre-commit hooks for linting/secrets.

---

**Q45. You need to deploy to 20 microservices. How do you scale the pipeline?**
**A:**
- **Reusable pipeline templates** (GitHub reusable workflows, GitLab CI `include`, shared Jenkins libraries).
- **Monorepo tooling** to detect affected services (Nx, Bazel).
- **Parallel execution** with independent runners.
- **GitOps** (Argo CD) for automated reconciliation across clusters.
- **Centralized observability** to correlate deploys across services.

---

## 13. Glossary

| Term | Meaning |
|------|---------|
| **Artifact** | A versioned, immutable build output (binary, image, package). |
| **Blue-Green** | Two identical environments used for instant cutover/rollback. |
| **Canary** | Releasing to a small subset of traffic before full rollout. |
| **CI** | Continuous Integration. |
| **CD** | Continuous Delivery / Continuous Deployment. |
| **DAST** | Dynamic Application Security Testing. |
| **DORA** | DevOps Research and Assessment (metrics framework). |
| **E2E** | End-to-End testing. |
| **GitOps** | Git as the single source of truth for declarative infrastructure/apps. |
| **IaC** | Infrastructure as Code. |
| **Idempotent** | Re-running produces the same end state. |
| **Immutable artifact** | An artifact that is never modified after publishing. |
| **Pipeline** | Automated sequence of stages from commit to deploy. |
| **Quality gate** | A check that must pass to proceed in a pipeline. |
| **SAST** | Static Application Security Testing. |
| **SBOM** | Software Bill of Materials. |
| **SCA** | Software Composition Analysis. |
| **SLO** | Service Level Objective. |
| **Smoke test** | A quick sanity check that a deployed app works. |
| **Trunk-based development** | Frequent commits to a single main branch. |

---

## 14. Further Reading

- *Accelerate* — Nicole Forsgren, Jez Humble, Gene Kim
- *The DevOps Handbook* — Gene Kim, Patrick Debois, John Willis, Jez Humble
- *Continuous Delivery* — Jez Humble & David Farley
- *Continuous Integration* — Paul Duvall
- [DORA — DevOps Research and Assessment](https://dora.dev)
- [The Twelve-Factor App](https://12factor.net)
- [CNCF — Cloud Native Landscape](https://landscape.cncf.io)
- [OpenGitOps](https://opengitops.dev)

---

### ✅ Summary

> **CI/CD** is the automation backbone of DevOps. **CI** keeps the mainline healthy by building and testing every commit. **CD** turns releases into routine, low-risk events — either with a human gate (**Continuous Delivery**) or fully automated (**Continuous Deployment**). Mature CI/CD means **small changes, fast feedback, safe deploys, and quick recovery** — measured by the **DORA metrics** and protected by **shift-left security**.

*End of document.*