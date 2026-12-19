import type { InterviewRole, InterviewTopic } from "../../services/interviewApi";

const frontend: InterviewTopic[] = [
  { id: "html-semantic", name: "HTML & Semantic Web Fundamentals", description: "Document structure, semantic elements, forms, and metadata." },
  { id: "css-fundamentals", name: "CSS Fundamentals & Layout (Flexbox/Grid)", description: "The cascade, box model, responsive layouts, Flexbox, and Grid." },
  { id: "javascript", name: "JavaScript Fundamentals", description: "Closures, the event loop, and async patterns." },
  { id: "browser-dom", name: "The Browser & the DOM", description: "DOM manipulation, events, rendering, and browser APIs." },
  { id: "frontend-http", name: "HTTP, Fetch, and the Network for Frontend", description: "HTTP requests, Fetch, CORS, and client-side networking." },
  { id: "frontend-build-tooling", name: "Frontend Build Tooling (Vite, Webpack, Babel)", description: "Bundling, transpilation, development servers, and production builds." },
  { id: "react", name: "React Fundamentals", description: "Components, hooks, rendering, and state updates." },
  { id: "state-management", name: "State Management Patterns", description: "Local state, shared state, context, and server state." },
  { id: "frontend-testing", name: "Frontend Testing (Unit, Component, E2E)", description: "Test individual functions, components, and complete user flows." },
  { id: "web-performance", name: "Web Performance & Core Web Vitals", description: "Loading performance, responsiveness, rendering, and layout stability." },
  { id: "accessibility", name: "Accessibility (a11y) Fundamentals", description: "Semantic markup, keyboard navigation, focus, and accessible interfaces." },
  { id: "frontend-security", name: "Frontend Security (XSS, CSRF, CSP)", description: "Browser security, safe rendering, and protection against common attacks." },
];

const backend: InterviewTopic[] = [
  { id: "http-web", name: "HTTP & Web Fundamentals for Backend", description: "HTTP methods, status codes, headers, and request handling." },
  { id: "rest-api", name: "REST API Design", description: "Resources, endpoint design, validation, and API contracts." },
  { id: "sql", name: "Databases & SQL Fundamentals", description: "Queries, joins, transactions, aggregates, and indexes." },
  { id: "data-modeling", name: "Data Modeling & Normalization", description: "Entities, relationships, constraints, and normal forms." },
  { id: "auth", name: "Authentication & Authorization (JWT, OAuth2, Sessions)", description: "Identity, access control, tokens, and session management." },
  { id: "caching", name: "Caching Strategies (Redis, CDN, HTTP caching)", description: "Cache layers, invalidation, expiration, and consistency." },
  { id: "message-queues", name: "Message Queues & Event-Driven Architecture", description: "Producers, consumers, asynchronous events, and delivery guarantees." },
  { id: "backend-testing", name: "Backend Testing (Unit, Integration, Contract)", description: "Service logic, API integration, and contract verification." },
  { id: "observability", name: "Observability for Backend (Logs, Metrics, Traces)", description: "Instrument services and diagnose requests across systems." },
  { id: "backend-security", name: "Backend Security (OWASP Top 10)", description: "Common server vulnerabilities, secure validation, and access controls." },
  { id: "concurrency-async", name: "Concurrency & Async Programming", description: "Concurrent work, async execution, and race conditions." },
  { id: "microservices-vs-monolith", name: "Microservices vs. Monolith", description: "Service boundaries, deployment, communication, and architecture trade-offs." },
];

const devOps: InterviewTopic[] = [
  { id: "cicd", name: "CI/CD in DevOps", description: "Automated builds, testing, releases, and rollbacks." },
  { id: "linux", name: "Linux & OS Fundamentals", description: "Files, permissions, processes, and operating system services." },
  { id: "docker", name: "Docker & Containerization", description: "Images, containers, networking, and storage." },
  { id: "kubernetes", name: "Kubernetes Fundamentals", description: "Pods, Deployments, Services, and probes." },
  { id: "iac", name: "Infrastructure as Code (Terraform)", description: "Infrastructure configuration, state, plans, and drift." },
  { id: "configuration-management", name: "Configuration Management (Ansible)", description: "Inventories, playbooks, automation, and repeatable configuration." },
  { id: "cloud", name: "Cloud Fundamentals (AWS/GCP/Azure)", description: "Cloud compute, storage, networking, and managed services." },
  { id: "networking", name: "Networking for DevOps", description: "IP, DNS, TCP, routing, load balancing, and troubleshooting." },
  { id: "monitoring", name: "Monitoring & Observability", description: "Metrics, logs, traces, alerts, and monitoring systems." },
  { id: "sre", name: "Site Reliability Engineering (SRE) Basics", description: "Service reliability, SLOs, error budgets, and incident response." },
  { id: "git", name: "Git & Version Control Deep Dive", description: "Branches, commits, merging, rebasing, and recovery." },
  { id: "secrets-supply-chain", name: "Secrets Management & Supply Chain Security", description: "Secret storage, dependency integrity, and secure build pipelines." },
];

const hrInterview: InterviewTopic[] = [
  { id: "behavioral-interview-fundamentals", name: "Behavioral Interview Fundamentals", description: "The STAR method, story preparation, and common behavioral questions." },
  { id: "self-presentation-tell-me-about-yourself", name: 'Self-Presentation & "Tell Me About Yourself"', description: "Introduce yourself and explain your career journey using the Past-Present-Future framework." },
  { id: "career-goals-motivation-why-this-company", name: 'Career Goals, Motivation & "Why This Company?"', description: "Explain your motivation, research employers, and communicate career goals." },
  { id: "strengths-weaknesses-self-awareness", name: "Strengths, Weaknesses & Self-Awareness", description: "Identify your strengths and weaknesses and discuss them professionally." },
  { id: "teamwork-collaboration-conflict", name: "Teamwork, Collaboration & Conflict Resolution", description: "Share experiences of working with others and resolving disagreements." },
  { id: "leadership-ownership-taking-initiative", name: "Leadership, Ownership & Taking Initiative", description: "Demonstrate responsibility, leadership, and initiative through examples." },
  { id: "problem-solving-decision-making", name: "Problem-Solving & Decision-Making Stories", description: "Explain your reasoning, decisions, and approach to solving problems." },
  { id: "time-management-prioritization-adaptability", name: "Time Management, Prioritization & Adaptability", description: "Discuss competing priorities, deadlines, and adapting to change." },
  { id: "failure-stories-mistakes-lessons-learned", name: "Failure Stories & Lessons Learned", description: "Describe mistakes, take accountability, and show what you learned." },
  { id: "situational-questions-handling-tough-prompts", name: "Situational Questions & Handling Tough Prompts", description: "Practice answering hypothetical scenarios and difficult interview questions." },
  { id: "salary-negotiation-offer-evaluation", name: "Salary Negotiation & Offer Evaluation", description: "Discuss salary expectations, negotiate benefits, and assess job offers." },
];

export const localInterviewRoles: InterviewRole[] = [
  { id: "frontend", name: "Frontend", topics: frontend },
  { id: "backend", name: "Backend", topics: backend },
  { id: "junior-devops", name: "DevOps", topics: devOps },
  { id: "rh-interview", name: "HR Interview", topics: hrInterview },
];

export const additionalBackendTopics: InterviewTopic[] = [
  { id: "data-structures", name: "Data Structures", description: "Queues, trees, hash maps, and heaps." },
  { id: "algorithms", name: "Algorithms", description: "Binary search, graph traversal, and complexity." },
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
        return available ? { ...topic, id: available.id } : topic;
      }),
    };
  });
}

export function interviewRoleId(role: string | null) {
  const id = role?.toLowerCase() ?? null;
  return id === "devops" ? "junior-devops" : id;
}
