import type { InterviewRole, InterviewRoleStats, InterviewTopic } from "../../services/interviewApi";

const frontend: InterviewTopic[] = [
  { id: "html-semantic", name: "HTML & Semantic Web Fundamentals", description: "Document structure, semantic elements, forms, and metadata." },
  { id: "css-fundamentals", name: "CSS Fundamentals & Layout (Flexbox/Grid)", description: "The cascade, box model, responsive layouts, Flexbox, and Grid." },
  { id: "javascript-fundamentals", name: "JavaScript Fundamentals", description: "Closures, the event loop, and async patterns." },
  { id: "browser-dom", name: "The Browser & the DOM", description: "DOM manipulation, events, rendering, and browser APIs." },
  { id: "http-fetch-frontend", name: "HTTP, Fetch, and the Network for Frontend", description: "HTTP requests, Fetch, CORS, and client-side networking." },
  { id: "build-tooling", name: "Frontend Build Tooling (Vite, Webpack, Babel)", description: "Bundling, transpilation, development servers, and production builds." },
  { id: "react-fundamentals", name: "React Fundamentals", description: "Components, hooks, rendering, and state updates." },
  { id: "state-management", name: "State Management Patterns", description: "Local state, shared state, context, and server state." },
  { id: "frontend-testing", name: "Frontend Testing (Unit, Component, E2E)", description: "Test individual functions, components, and complete user flows." },
  { id: "web-performance", name: "Web Performance & Core Web Vitals", description: "Loading performance, responsiveness, rendering, and layout stability." },
  { id: "accessibility", name: "Accessibility (a11y) Fundamentals", description: "Semantic markup, keyboard navigation, focus, and accessible interfaces." },
  { id: "frontend-security", name: "Frontend Security (XSS, CSRF, CSP)", description: "Browser security, safe rendering, and protection against common attacks." },
];

const backend: InterviewTopic[] = [
  { id: "http-web", name: "HTTP & Web Fundamentals for Backend", description: "HTTP methods, status codes, headers, and request handling." },
  { id: "databases-sql", name: "Databases & SQL Fundamentals", description: "Queries, joins, transactions, aggregates, and indexes." },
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
  { id: "rest-api", name: "REST API Design", description: "Resources, endpoint design, validation, and API contracts." },
  { id: "ci-cd", name: "CI/CD in DevOps", description: "Automated builds, testing, releases, and rollbacks." },
  { id: "linux", name: "Linux & OS Fundamentals", description: "Files, permissions, processes, and operating system services." },
  { id: "docker", name: "Docker & Containerization", description: "Images, containers, networking, and storage." },
  { id: "kubernetes", name: "Kubernetes Fundamentals", description: "Pods, Deployments, Services, and probes." },
  { id: "iac-terraform", name: "Infrastructure as Code (Terraform)", description: "Infrastructure configuration, state, plans, and drift." },
  { id: "configuration-management-ansible", name: "Configuration Management (Ansible)", description: "Inventories, playbooks, automation, and repeatable configuration." },
  { id: "cloud-fundamentals", name: "Cloud Fundamentals (AWS/GCP/Azure)", description: "Cloud compute, storage, networking, and managed services." },
  { id: "networking-devops", name: "Networking for DevOps", description: "IP, DNS, TCP, routing, load balancing, and troubleshooting." },
  { id: "monitoring-observability", name: "Monitoring & Observability", description: "Metrics, logs, traces, alerts, and monitoring systems." },
  { id: "sre-basics", name: "Site Reliability Engineering (SRE) Basics", description: "Service reliability, SLOs, error budgets, and incident response." },
  { id: "git-version-control", name: "Git & Version Control Deep Dive", description: "Branches, commits, merging, rebasing, and recovery." },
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
  { id: "devops", name: "DevOps", topics: devOps },
  { id: "rh-interview", name: "RH Interview", topics: hrInterview },
];

export const additionalBackendTopics: InterviewTopic[] = [
  { id: "data-structures", name: "Data Structures", description: "Queues, trees, hash maps, and heaps." },
  { id: "algorithms", name: "Algorithms", description: "Binary search, graph traversal, and complexity." },
];

// Older links and deployments may still use these topic identifiers.
const legacyTopicIds: Record<string, string> = {
  networking: "networking-devops",
  git: "git-version-control",
  cicd: "ci-cd",
  cloud: "cloud-fundamentals",
  iac: "iac-terraform",
  monitoring: "monitoring-observability",
  javascript: "javascript-fundamentals",
  react: "react-fundamentals",
  sql: "databases-sql",
  "configuration-management": "configuration-management-ansible",
  "frontend-http": "http-fetch-frontend",
  "frontend-build-tooling": "build-tooling",
  sre: "sre-basics",
};

// Converts an old topic identifier to its current identifier.
export function interviewTopicId(id: string) {
  return Object.hasOwn(legacyTopicIds, id) ? legacyTopicIds[id] : id;
}

// Checks whether two topic identifiers refer to the same topic.
export function matchesInterviewTopic(topic: InterviewTopic, id: string) {
  return interviewTopicId(topic.id) === interviewTopicId(id);
}

// Normalizes learning role identifiers used by the catalog.
export function interviewRoleId(role: string | null) {
  const id = role?.toLowerCase() ?? null;
  return id === "junior-devops" ? "devops" : id;
}

// Normalizes server roles and removes duplicate legacy entries.
export function getInterviewCatalog(serverRoles: InterviewRole[]) {
  const roles = serverRoles.filter((role) => {
    if (role.id === "full-stack") return false;
    // Prefer the current role when both versions of DevOps are returned.
    const canonicalId = interviewRoleId(role.id);
    return role.id === canonicalId || !serverRoles.some(({ id }) => id === canonicalId);
  });

  return roles.map((role) => {
    const localRole = localInterviewRoles.find(({ id }) => id === interviewRoleId(role.id));
    const topics = role.topics
      .filter((topic) => role.id !== "backend" || !additionalBackendTopics.some(({ id }) => id === topic.id))
      .map((topic) => {
        const local = localRole?.topics.find((item) => matchesInterviewTopic(item, topic.id));
        return local ? { ...topic, name: local.name, description: local.description } : topic;
      });

    return { ...role, topics };
  }).sort((left, right) => {
    const order = localInterviewRoles.map(({ id }) => id);
    const leftIndex = order.indexOf(interviewRoleId(left.id) ?? "");
    const rightIndex = order.indexOf(interviewRoleId(right.id) ?? "");
    return (leftIndex < 0 ? order.length : leftIndex) - (rightIndex < 0 ? order.length : rightIndex);
  });
}

// Counts reviewed topics and calculates progress for one role.
export function getRoleStats(role: InterviewRole, understoodTopics: string[]): InterviewRoleStats {
  const topicIds = new Set(role.topics.map(({ id }) => interviewTopicId(id)));
  const reviewed = new Set(understoodTopics.map(interviewTopicId));
  const totalTopics = topicIds.size;
  const reviewedCount = [...topicIds].filter((id) => reviewed.has(id)).length;
  const percentage = totalTopics ? Math.round(reviewedCount / totalTopics * 100) : 0;

  // Use the backend statistics when current. After a successful review update,
  // the confirmed review IDs allow us to update progress without another request.
  if (role.stats && role.stats.totalTopics === totalTopics &&
    role.stats.understoodTopics === reviewedCount && role.stats.percentage === percentage) {
    return role.stats;
  }
  return { totalTopics, understoodTopics: reviewedCount, percentage };
}
