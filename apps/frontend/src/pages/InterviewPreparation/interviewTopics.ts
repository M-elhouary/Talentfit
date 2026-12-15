import type { InterviewRole, InterviewTopic } from "../../services/interviewApi";

const devOps: InterviewTopic[] = [
  { id: "linux", name: "Linux fundamentals", description: "Files, permissions, processes, and services.", hasQuiz: false },
  { id: "networking", name: "Networking fundamentals", description: "IP, DNS, TCP, and UDP.", hasQuiz: false },
  { id: "git", name: "Git and version control", description: "Commits, branches, merging, and recovery.", hasQuiz: false },
  { id: "docker", name: "Docker and containers", description: "Images, containers, networking, and storage.", hasQuiz: false },
  { id: "cicd", name: "CI/CD pipelines", description: "Build, test, release, and rollback.", hasQuiz: false },
  { id: "cloud", name: "Cloud fundamentals", description: "Compute, storage, and networks.", hasQuiz: false },
  { id: "iac", name: "Infrastructure as Code", description: "Declarative configuration, state, and drift.", hasQuiz: false },
  { id: "monitoring", name: "Monitoring and logging", description: "Metrics, logs, traces, and alerts.", hasQuiz: false },
  { id: "kubernetes", name: "Kubernetes fundamentals", description: "Pods, Deployments, Services, and probes.", hasQuiz: false },
];

const frontend: InterviewTopic[] = [
  { id: "javascript", name: "JavaScript", description: "Closures, the event loop, and async patterns.", hasQuiz: true },
  { id: "react", name: "React", description: "Hooks, rendering, and state updates.", hasQuiz: true },
];

const backend: InterviewTopic[] = [
  { id: "sql", name: "SQL", description: "Joins, aggregates, and query plans.", hasQuiz: true },
  { id: "data-structures", name: "Data Structures", description: "Queues, trees, hash maps, and heaps.", hasQuiz: true },
  { id: "algorithms", name: "Algorithms", description: "Binary search, graph traversal, and complexity.", hasQuiz: true },
];

export const localInterviewRoles: InterviewRole[] = [
  { id: "junior-devops", name: "DevOps", topics: devOps },
  { id: "backend", name: "Backend", topics: backend },
  { id: "frontend", name: "Frontend", topics: frontend },
  { id: "full-stack", name: "Full-Stack", topics: [...frontend, ...backend] },
];

export function interviewRoleId(role: string | null) {
  if (role === "DevOps") return "junior-devops";
  return role?.toLowerCase() ?? null;
}
