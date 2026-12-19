import type { InterviewRole, InterviewTopic } from "../../services/interviewApi";

const frontend: InterviewTopic[] = [
  { id: "html-semantic", name: "HTML & Semantic Web Fundamentals", description: "Document structure, semantic elements, forms, and metadata.", hasQuiz: false },
  { id: "css-fundamentals", name: "CSS Fundamentals & Layout (Flexbox/Grid)", description: "The cascade, box model, responsive layouts, Flexbox, and Grid.", hasQuiz: false },
  { id: "javascript", name: "JavaScript Fundamentals", description: "Closures, the event loop, and async patterns.", hasQuiz: true },
  { id: "browser-dom", name: "The Browser & the DOM", description: "DOM manipulation, events, rendering, and browser APIs.", hasQuiz: false },
  { id: "frontend-http", name: "HTTP, Fetch, and the Network for Frontend", description: "HTTP requests, Fetch, CORS, and client-side networking.", hasQuiz: false },
  { id: "frontend-build-tooling", name: "Frontend Build Tooling (Vite, Webpack, Babel)", description: "Bundling, transpilation, development servers, and production builds.", hasQuiz: false },
  { id: "react", name: "React Fundamentals", description: "Components, hooks, rendering, and state updates.", hasQuiz: true },
  { id: "state-management", name: "State Management Patterns", description: "Local state, shared state, context, and server state.", hasQuiz: false },
  { id: "frontend-testing", name: "Frontend Testing (Unit, Component, E2E)", description: "Test individual functions, components, and complete user flows.", hasQuiz: false },
  { id: "web-performance", name: "Web Performance & Core Web Vitals", description: "Loading performance, responsiveness, rendering, and layout stability.", hasQuiz: false },
  { id: "accessibility", name: "Accessibility (a11y) Fundamentals", description: "Semantic markup, keyboard navigation, focus, and accessible interfaces.", hasQuiz: false },
  { id: "frontend-security", name: "Frontend Security (XSS, CSRF, CSP)", description: "Browser security, safe rendering, and protection against common attacks.", hasQuiz: false },
];

const backend: InterviewTopic[] = [
  { id: "http-web", name: "HTTP & Web Fundamentals for Backend", description: "HTTP methods, status codes, headers, and request handling.", hasQuiz: false },
  { id: "rest-api", name: "REST API Design", description: "Resources, endpoint design, validation, and API contracts.", hasQuiz: false },
  { id: "sql", name: "Databases & SQL Fundamentals", description: "Queries, joins, transactions, aggregates, and indexes.", hasQuiz: true },
  { id: "data-modeling", name: "Data Modeling & Normalization", description: "Entities, relationships, constraints, and normal forms.", hasQuiz: false },
  { id: "auth", name: "Authentication & Authorization (JWT, OAuth2, Sessions)", description: "Identity, access control, tokens, and session management.", hasQuiz: false },
  { id: "caching", name: "Caching Strategies (Redis, CDN, HTTP caching)", description: "Cache layers, invalidation, expiration, and consistency.", hasQuiz: false },
  { id: "message-queues", name: "Message Queues & Event-Driven Architecture", description: "Producers, consumers, asynchronous events, and delivery guarantees.", hasQuiz: false },
  { id: "backend-testing", name: "Backend Testing (Unit, Integration, Contract)", description: "Service logic, API integration, and contract verification.", hasQuiz: false },
  { id: "observability", name: "Observability for Backend (Logs, Metrics, Traces)", description: "Instrument services and diagnose requests across systems.", hasQuiz: false },
  { id: "backend-security", name: "Backend Security (OWASP Top 10)", description: "Common server vulnerabilities, secure validation, and access controls.", hasQuiz: false },
  { id: "concurrency-async", name: "Concurrency & Async Programming", description: "Concurrent work, async execution, and race conditions.", hasQuiz: false },
  { id: "microservices-vs-monolith", name: "Microservices vs. Monolith", description: "Service boundaries, deployment, communication, and architecture trade-offs.", hasQuiz: false },
];

const devOps: InterviewTopic[] = [
  { id: "cicd", name: "CI/CD in DevOps", description: "Automated builds, testing, releases, and rollbacks.", hasQuiz: false },
  { id: "linux", name: "Linux & OS Fundamentals", description: "Files, permissions, processes, and operating system services.", hasQuiz: false },
  { id: "docker", name: "Docker & Containerization", description: "Images, containers, networking, and storage.", hasQuiz: false },
  { id: "kubernetes", name: "Kubernetes Fundamentals", description: "Pods, Deployments, Services, and probes.", hasQuiz: false },
  { id: "iac", name: "Infrastructure as Code (Terraform)", description: "Infrastructure configuration, state, plans, and drift.", hasQuiz: false },
  { id: "configuration-management", name: "Configuration Management (Ansible)", description: "Inventories, playbooks, automation, and repeatable configuration.", hasQuiz: false },
  { id: "cloud", name: "Cloud Fundamentals (AWS/GCP/Azure)", description: "Cloud compute, storage, networking, and managed services.", hasQuiz: false },
  { id: "networking", name: "Networking for DevOps", description: "IP, DNS, TCP, routing, load balancing, and troubleshooting.", hasQuiz: false },
  { id: "monitoring", name: "Monitoring & Observability", description: "Metrics, logs, traces, alerts, and monitoring systems.", hasQuiz: false },
  { id: "sre", name: "Site Reliability Engineering (SRE) Basics", description: "Service reliability, SLOs, error budgets, and incident response.", hasQuiz: false },
  { id: "git", name: "Git & Version Control Deep Dive", description: "Branches, commits, merging, rebasing, and recovery.", hasQuiz: false },
  { id: "secrets-supply-chain", name: "Secrets Management & Supply Chain Security", description: "Secret storage, dependency integrity, and secure build pipelines.", hasQuiz: false },
];

export const localInterviewRoles: InterviewRole[] = [
  { id: "frontend", name: "Frontend", topics: frontend },
  { id: "backend", name: "Backend", topics: backend },
  { id: "junior-devops", name: "DevOps", topics: devOps },
];

export const legacyBackendTopics: InterviewTopic[] = [
  { id: "data-structures", name: "Data Structures", description: "Queues, trees, hash maps, and heaps.", hasQuiz: true },
  { id: "algorithms", name: "Algorithms", description: "Binary search, graph traversal, and complexity.", hasQuiz: true },
];

// These topics currently have shorter API IDs than their RAG document IDs.
const ragTopicIds: Record<string, string> = {
  javascript: "javascript-fundamentals",
  sql: "databases-sql",
  cicd: "ci-cd",
};

export function matchesInterviewTopic(topic: InterviewTopic, id: string) {
  return topic.id === id || ragTopicIds[topic.id] === id;
}

export function getInterviewCatalog(serverRoles: InterviewRole[]) {
  return localInterviewRoles.map((role) => {
    const serverRole = serverRoles.find(({ id }) => id === role.id);
    return {
      ...role,
      topics: role.topics.map((topic) => {
        const available = serverRole?.topics.find(({ id, name }) =>
          matchesInterviewTopic(topic, id) || name.toLowerCase() === topic.name.toLowerCase());
        return available ? { ...topic, id: available.id, hasQuiz: available.hasQuiz } : topic;
      }),
    };
  });
}

export function interviewRoleId(role: string | null) {
  const id = role?.toLowerCase() ?? null;
  return id === "devops" ? "junior-devops" : id;
}
