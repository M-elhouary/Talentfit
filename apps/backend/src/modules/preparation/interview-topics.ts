type TopicDefinition = {
  id: string;
  name: string;
  description: string;
};

type RoleDefinition = {
  id: string;
  name: string;
  topics: TopicDefinition[];
};

function defineTopics(entries: [id: string, name: string][]): TopicDefinition[] {
  return entries.map(([id, name]) => ({
    id,
    name,
    description: `Core concepts and interview preparation for ${name}.`,
  }));
}

const devOpsTopics = defineTopics([
  ["ci-cd", "CI/CD in DevOps"],
  ["linux", "Linux & OS Fundamentals"],
  ["cloud-fundamentals", "Cloud Fundamentals"],
  ["configuration-management-ansible", "Configuration Management (Ansible)"],
  ["docker", "Docker & Containerization"],
  ["git-version-control", "Git & Version Control Deep Dive"],
  ["iac-terraform", "Infrastructure as Code (Terraform)"],
  ["kubernetes", "Kubernetes Fundamentals"],
  ["monitoring-observability", "Monitoring & Observability"],
  ["networking-devops", "Networking for DevOps"],
  ["rest-api", "REST API Design"],
  ["secrets-supply-chain", "Secrets Management & Supply Chain Security"],
  ["sre-basics", "Site Reliability Engineering (SRE) Basics"],
]);

const frontendTopics = defineTopics([
  ["accessibility", "Accessibility (a11y) Fundamentals"],
  ["browser-dom", "The Browser & the DOM"],
  ["build-tooling", "Frontend Build Tooling"],
  ["css-fundamentals", "CSS Fundamentals & Layout"],
  ["frontend-security", "Frontend Security"],
  ["frontend-testing", "Frontend Testing"],
  ["html-semantic", "HTML & Semantic Web Fundamentals"],
  ["http-fetch-frontend", "HTTP, Fetch, and the Network for Frontend"],
  ["javascript-fundamentals", "JavaScript Fundamentals"],
  ["react-fundamentals", "React Fundamentals"],
  ["state-management", "State Management Patterns"],
  ["web-performance", "Web Performance & Core Web Vitals"],
]);

const backendTopics = defineTopics([
  ["auth", "Authentication & Authorization"],
  ["backend-security", "Backend Security"],
  ["backend-testing", "Backend Testing"],
  ["caching", "Caching Strategies"],
  ["concurrency-async", "Concurrency & Async Programming"],
  ["data-modeling", "Data Modeling & Normalization"],
  ["databases-sql", "Databases & SQL Fundamentals"],
  ["http-web", "HTTP & Web Fundamentals for Backend"],
  ["message-queues", "Message Queues & Event-Driven Architecture"],
  ["microservices-vs-monolith", "Microservices vs Monolith"],
  ["observability", "Observability for Backend"],
]);

const rhInterviewTopics = defineTopics([
  ["behavioral-interview-fundamentals", "Behavioral Interview Fundamentals"],
  ["career-goals-motivation-why-this-company", 'Career Goals, Motivation & "Why This Company?"'],
  ["failure-stories-mistakes-lessons-learned", "Failure Stories & Lessons Learned"],
  ["leadership-ownership-taking-initiative", "Leadership, Ownership & Taking Initiative"],
  ["problem-solving-decision-making", "Problem-Solving & Decision-Making Stories"],
  ["salary-negotiation-offer-evaluation", "Salary Negotiation & Offer Evaluation"],
  ["self-presentation-tell-me-about-yourself", 'Self-Presentation & "Tell Me About Yourself"'],
  ["situational-questions-handling-tough-prompts", "Situational Questions & Handling Tough Prompts"],
  ["strengths-weaknesses-self-awareness", "Strengths, Weaknesses & Self-Awareness"],
  ["teamwork-collaboration-conflict", "Teamwork, Collaboration & Conflict Resolution"],
  ["time-management-prioritization-adaptability", "Time Management, Prioritization & Adaptability"],
]);

export const interviewRoles = [
  { id: "backend", name: "Backend", topics: backendTopics },
  { id: "devops", name: "DevOps", topics: devOpsTopics },
  { id: "frontend", name: "Frontend", topics: frontendTopics },
  { id: "rh-interview", name: "RH Interview", topics: rhInterviewTopics },
] satisfies RoleDefinition[];

const legacyRoleIds: Record<string, string> = {
  "junior-devops": "devops",
};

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
};

export function normalizeInterviewRoleId(roleId: string): string {
  return Object.hasOwn(legacyRoleIds, roleId) ? legacyRoleIds[roleId] : roleId;
}

export function normalizeInterviewTopicId(topicId: string): string {
  return Object.hasOwn(legacyTopicIds, topicId) ? legacyTopicIds[topicId] : topicId;
}

export function getInterviewTopicLookupIds(topicId: string): string[] {
  return [
    topicId,
    ...Object.entries(legacyTopicIds)
      .filter(([, canonicalId]) => canonicalId === topicId)
      .map(([legacyId]) => legacyId),
  ];
}

export function getUnderstoodInterviewTopicIds(
  reviews: readonly { topicId: string; understood: boolean; updatedAt: Date }[],
): string[] {
  const progressByTopic = new Map<string, { topicId: string; understood: boolean }>();
  const orderedReviews = [...reviews].sort((left, right) => right.updatedAt.getTime() - left.updatedAt.getTime());
  for (const review of orderedReviews) {
    const topicId = normalizeInterviewTopicId(review.topicId);
    if (!interviewTopicIds.has(topicId)) continue;
    const current = progressByTopic.get(topicId);
    if (!current || (review.topicId === topicId && current.topicId !== topicId)) {
      progressByTopic.set(topicId, { topicId: review.topicId, understood: review.understood });
    }
  }
  return [...progressByTopic]
    .filter(([, review]) => review.understood)
    .map(([topicId]) => topicId);
}

export const interviewTopicIds = new Set(interviewRoles.flatMap(({ topics }) => topics.map(({ id }) => id)));

export function getInterviewRoles() {
  return interviewRoles;
}

export function getInterviewRolesWithStats(understoodTopicIds: ReadonlySet<string>) {
  return getInterviewRoles().map((role) => {
    const totalTopics = role.topics.length;
    const understoodTopics = role.topics.filter(({ id }) => understoodTopicIds.has(id)).length;
    return {
      ...role,
      stats: {
        understoodTopics,
        totalTopics,
        percentage: totalTopics ? Math.round((understoodTopics / totalTopics) * 100) : 0,
      },
    };
  });
}
