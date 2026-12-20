# AI-service interview-topic catalog

This index groups the AI-service knowledge topics by the intended interview
role. It is a team reference, not an ingested RAG source: the ingestion code
skips files named `README.md`.

The role groupings below follow the Frontend local catalog in
`apps/frontend/src/pages/InterviewPreparation/interviewTopics.ts`. Markdown
documents themselves currently declare `title` and `topic` (and optionally a
license note); they do not declare a role. Retrieval matches the request's
topic, while the requested role is passed to answer generation.

## Frontend — 12 topics

| Topic ID | Topic |
| --- | --- |
| `accessibility` | Accessibility (a11y) Fundamentals |
| `browser-dom` | The Browser & the DOM |
| `build-tooling` | Frontend Build Tooling |
| `css-fundamentals` | CSS Fundamentals & Layout |
| `frontend-security` | Frontend Security |
| `frontend-testing` | Frontend Testing |
| `html-semantic` | HTML & Semantic Web Fundamentals |
| `http-fetch-frontend` | HTTP, Fetch, and the Network for Frontend |
| `javascript-fundamentals` | JavaScript Fundamentals |
| `react-fundamentals` | React Fundamentals |
| `state-management` | State Management Patterns |
| `web-performance` | Web Performance & Core Web Vitals |

UI ID mappings to document topic IDs are:

- `frontend-build-tooling` → `build-tooling`
- `frontend-http` → `http-fetch-frontend`
- `javascript` → `javascript-fundamentals`
- `react` → `react-fundamentals`

## Backend — 12 topics

| Topic ID | Topic |
| --- | --- |
| `auth` | Authentication & Authorization |
| `backend-security` | Backend Security |
| `backend-testing` | Backend Testing |
| `caching` | Caching Strategies |
| `concurrency-async` | Concurrency & Async Programming |
| `data-modeling` | Data Modeling & Normalization |
| `databases-sql` | Databases & SQL Fundamentals |
| `http-web` | HTTP & Web Fundamentals for Backend |
| `message-queues` | Message Queues & Event-Driven Architecture |
| `microservices-vs-monolith` | Microservices vs Monolith |
| `observability` | Observability for Backend |
| `rest-api` | REST API Design |

The UI currently uses `sql` for the `databases-sql` topic ID.

## DevOps — 12 topics

| Topic ID | Topic |
| --- | --- |
| `ci-cd` | CI/CD in DevOps |
| `cloud-fundamentals` | Cloud Fundamentals |
| `configuration-management-ansible` | Configuration Management (Ansible) |
| `docker` | Docker & Containerization |
| `git-version-control` | Git & Version Control |
| `iac-terraform` | Infrastructure as Code (Terraform) |
| `kubernetes` | Kubernetes Fundamentals |
| `linux` | Linux & OS Fundamentals |
| `monitoring-observability` | Monitoring & Observability |
| `networking-devops` | Networking for DevOps |
| `secrets-supply-chain` | Secrets Management & Supply Chain Security |
| `sre-basics` | Site Reliability Engineering (SRE) Basics |

UI ID mappings to document topic IDs are:

- `cicd` → `ci-cd`
- `cloud` → `cloud-fundamentals`
- `configuration-management` → `configuration-management-ansible`
- `git` → `git-version-control`
- `iac` → `iac-terraform`
- `monitoring` → `monitoring-observability`
- `networking` → `networking-devops`

## HR Interview — 11 topics

| Topic ID | Topic |
| --- | --- |
| `behavioral-interview-fundamentals` | Behavioral Interview Fundamentals |
| `career-goals-motivation-why-this-company` | Career Goals, Motivation & “Why This Company?” |
| `failure-stories-mistakes-lessons-learned` | Failure Stories & Lessons Learned |
| `leadership-ownership-taking-initiative` | Leadership, Ownership & Taking Initiative |
| `problem-solving-decision-making-stories` | Problem-Solving & Decision-Making Stories |
| `salary-negotiation-offer-evaluation` | Salary Negotiation & Offer Evaluation |
| `self-presentation-tell-me-about-yourself` | Self-Presentation & “Tell Me About Yourself” |
| `situational-questions-handling-tough-prompts` | Situational Questions & Handling Tough Prompts |
| `strengths-weaknesses-self-awareness` | Strengths, Weaknesses & Self-Awareness |
| `teamwork-collaboration-conflict-resolution` | Teamwork, Collaboration & Conflict Resolution |
| `time-management-prioritization-adaptability` | Time Management, Prioritization & Adaptability |

## Integration note

The Backend API catalog in `apps/backend/src/modules/preparation/interview-topics.ts`
currently exposes a smaller and different set: 9 DevOps topics, 2 Frontend
topics, 3 Backend topics, and a Full-Stack role; it does not currently expose
the HR Interview role. Some IDs also differ from the document topic IDs.
Backend, Frontend, and AI-service owners should align the API catalog, UI IDs,
and document `topic` values before treating all 47 topics as available in the
live product.

The default AI-service ingestion directory is `documents/dataset/` and is
searched recursively. Ensure the intended source files are present there, or
coordinate a code/configuration change if ingestion should scan a different
directory.

## Copy-paste prompt for Frontend

```text
Please align the Frontend interview-topic catalog with the AI-service RAG
dataset. Use `apps/ai-service/documents/README.md` as the topic manifest and
the Markdown `topic` frontmatter values under `apps/ai-service/documents/dataset/`
as the canonical topic IDs.

Update the Frontend role/topic catalog and any related selectors, filters, and
request mappings so the RAG-backed catalog has exactly these role groups and
counts: Frontend (12), Backend (12), DevOps (12), and HR Interview (11).
Use the topic names and canonical IDs in the manifest; do not add topics that
are not represented in the dataset. In particular, keep UI IDs such as
`javascript`, `sql`, and `cicd` from being sent as RAG topic IDs: map them to
`javascript-fundamentals`, `databases-sql`, and `ci-cd`, respectively, or use
the canonical IDs directly throughout where compatible.

Keep the role IDs and request shape compatible with the existing Backend and
AI-service APIs. Check the Backend's available role/topic catalog before
changing API-facing IDs. If it does not support the complete dataset catalog,
report the exact mismatch rather than silently dropping topics or changing the
API contract as part of this Frontend task.

Keep non-dataset topics (for example, extra Backend topics) out of the
RAG-backed interview catalog, unless they are clearly separated as a different
feature. Do not modify the source documents to accommodate stale UI IDs.
Update or add focused tests to verify the four role groups, expected topic
counts, unique canonical IDs, and topic-to-request mapping. Run the relevant
Frontend checks and summarize the files changed, checks run, and any remaining
Backend/API blockers.
```
