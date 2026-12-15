import { practiceTopics } from "../talent/practice-topics.js";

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

const devOpsTopics: TopicDefinition[] = [
  { id: "linux", name: "Linux fundamentals", description: "Files, permissions, processes, and services." },
  { id: "networking", name: "Networking fundamentals", description: "IP, DNS, TCP, and UDP." },
  { id: "git", name: "Git and version control", description: "Commits, branches, merging, and recovery." },
  { id: "docker", name: "Docker and containers", description: "Images, containers, networking, and storage." },
  { id: "cicd", name: "CI/CD pipelines", description: "Build, test, release, and rollback." },
  { id: "cloud", name: "Cloud fundamentals", description: "Compute, storage, and networks." },
  { id: "iac", name: "Infrastructure as Code", description: "Declarative configuration, state, and drift." },
  { id: "monitoring", name: "Monitoring and logging", description: "Metrics, logs, traces, and alerts." },
  { id: "kubernetes", name: "Kubernetes fundamentals", description: "Pods, Deployments, Services, and probes." },
];

const frontendTopics: TopicDefinition[] = [
  { id: "javascript", name: "JavaScript", description: "Closures, the event loop, and async patterns." },
  { id: "react", name: "React", description: "Hooks, rendering, and state updates." },
];

const backendTopics: TopicDefinition[] = [
  { id: "sql", name: "SQL", description: "Joins, aggregates, and query plans." },
  { id: "data-structures", name: "Data Structures", description: "Queues, trees, hash maps, and heaps." },
  { id: "algorithms", name: "Algorithms", description: "Binary search, graph traversal, and complexity." },
];

const practiceTopicIds = new Set(practiceTopics.map(({ id }) => id));

export const interviewRoles = [
  { id: "junior-devops", name: "DevOps", topics: devOpsTopics },
  { id: "backend", name: "Backend", topics: backendTopics },
  { id: "frontend", name: "Frontend", topics: frontendTopics },
  { id: "full-stack", name: "Full-Stack", topics: [...frontendTopics, ...backendTopics] },
] satisfies RoleDefinition[];

export const interviewTopicIds = new Set(interviewRoles.flatMap(({ topics }) => topics.map(({ id }) => id)));

export function getInterviewRoles() {
  return interviewRoles.map(({ id, name, topics }) => ({
    id,
    name,
    topics: topics.map((topic) => ({ ...topic, hasQuiz: practiceTopicIds.has(topic.id) })),
  }));
}
