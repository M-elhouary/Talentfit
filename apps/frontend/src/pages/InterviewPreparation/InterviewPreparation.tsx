import { secondaryFormAction } from "../../assets/components/ui";
import { Link, useNavigate } from "react-router";
import { CheckCircle2, Circle, Database, Layers, PanelsTopLeft, Server, Sparkles } from "lucide-react";
import { useEffect, useState } from "react";
import { talentFrame, talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getInterviewTopics, getTalentDashboard, setTopicUnderstood } from "../../services/api";
import type { InterviewRole, InterviewTopic, TalentDashboardData } from "../../services/api";
import { interviewStyles as styles } from "./interviewStyles";
import { interviewRoleId, localInterviewRoles } from "./interviewTopics";

const roleIcons = { "junior-devops": Server, backend: Database, frontend: PanelsTopLeft, "full-stack": Layers };
const workflowSteps = ["1. Choose Topic", "2. Learn with AI Mentor", "3. Practice & Feedback", "4. Track Progress"];

function RoleSelector({ roles, selectedRole, loading, isReviewed, onSelect }: {
  roles: InterviewRole[];
  selectedRole: string | null;
  loading: boolean;
  isReviewed: (topicId: string) => boolean;
  onSelect: (roleId: string) => void;
}) {
  return (
    <section aria-labelledby="interview-roles-title" className={`${styles.panel} min-w-0 space-y-3 p-3 lg:sticky lg:top-24 lg:p-4`}>
      <h2 id="interview-roles-title" className={styles.sectionTitle}>Select a Role</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
        {roles.map(({ id, name, topics }) => {
          const Icon = roleIcons[id as keyof typeof roleIcons] ?? Layers;
          const active = id === selectedRole;
          const reviewed = topics.filter((topic) => isReviewed(topic.id)).length;
          return (
            <button key={id} type="button" aria-pressed={active} aria-controls="interview-topics" disabled={loading}
              onClick={() => onSelect(id)} className={styles.roleButton}>
              <span className={styles.roleIcon}><Icon size={16} aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold wrap-anywhere">{name}</span>
                <span className="block text-xs leading-relaxed text-muted">{reviewed} of {topics.length} reviewed</span>
              </span>
              {active && <CheckCircle2 size={16} aria-hidden="true" className="hidden text-primary lg:block dark:text-blue-300" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function TopicRow({ topic, role, reviewed, practiceScore, updatingReview, onToggle }: {
  topic: InterviewTopic;
  role: string;
  reviewed: boolean;
  practiceScore: number | null;
  updatingReview: boolean;
  onToggle: (topicId: string) => void;
}) {
  const ReviewIcon = reviewed ? CheckCircle2 : Circle;
  const statusLabel = reviewed
    ? "Reviewed"
    : practiceScore === null
      ? "Not Started"
      : practiceScore === 100
        ? "Practiced"
        : "In Progress";

  return (
    <article className={styles.topicRow}>
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 text-base font-semibold tracking-tight wrap-anywhere">{topic.name}</h3>
          <span className={`${styles.badge} ${reviewed ? styles.reviewed : styles.pending}`}>
            {statusLabel}
          </span>
          {practiceScore !== null && (
            <span className="font-mono text-xs text-muted">Legacy check: {practiceScore}%</span>
          )}
        </div>
        <p className={styles.description}>{topic.description}</p>
        <button type="button" aria-pressed={reviewed} disabled={updatingReview} onClick={() => onToggle(topic.id)} className={styles.reviewAction}>
          <ReviewIcon size={16} aria-hidden="true" className="shrink-0" />
          {reviewed ? "Reviewed (click to clear)" : "Mark as reviewed"}
        </button>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <Link to={talentRoutes.training(topic.id, role)} aria-label={`Open AI Mentor for ${topic.name}`} className={styles.startTraining}>
          <Sparkles size={14} aria-hidden="true" /> Open AI Mentor
        </Link>
        {topic.hasQuiz && (
          <Link to={`${talentRoutes.interview}?topic=${encodeURIComponent(topic.id)}`} className={styles.practiceQuiz}>
            Legacy Quiz
          </Link>
        )}
      </div>
    </article>
  );
}

type Props = {
  initialRole: string | null;
  localReviews: string[];
  onLocalReview: (id: string, understood: boolean) => void;
};

export default function InterviewPreparation({ initialRole, localReviews, onLocalReview }: Props) {
  const navigate = useNavigate();
  const [data, setData] = useState<TalentDashboardData | null>(null);
  const [serverRoles, setServerRoles] = useState<InterviewRole[] | null>(null);
  const [serverReviews, setServerReviews] = useState<string[] | null>(null);
  const [savingTopic, setSavingTopic] = useState("");
  const [statusError, setStatusError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [role, setRole] = useState<string | null>("junior-devops");

  useEffect(() => {
    const controller = new AbortController();
    getInterviewTopics(controller.signal).then(({ roles, understoodTopics }) => {
      if (controller.signal.aborted) return;
      const requestedRole = interviewRoleId(initialRole);
      const availableRoles = [...localInterviewRoles, ...roles];
      setRole(availableRoles.find(({ id }) => id === requestedRole)?.id ?? "junior-devops");
      setServerRoles(roles);
      setServerReviews(understoodTopics);
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 404) {
        setServerRoles([]);
        setRole(localInterviewRoles.find(({ id }) => id === interviewRoleId(initialRole))?.id ?? "junior-devops");
        return;
      }
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(authErrorMessage(err));
    });
    getTalentDashboard(controller.signal).then((dashboard) => {
      if (!controller.signal.aborted) setData(dashboard);
    }).catch(() => {
      // Practice check stats are supplemental to the role checklist.
    });
    return () => controller.abort();
  }, [initialRole, retry, navigate]);

  function canSyncTopic(id: string) {
    return serverRoles?.some(({ topics }) => topics.some((topic) => topic.id === id)) ?? false;
  }

  function isReviewed(id: string) {
    const reviews = canSyncTopic(id) ? serverReviews ?? [] : localReviews;
    return reviews.includes(id);
  }

  async function toggleReviewed(id: string) {
    if (savingTopic) return;
    setSavingTopic(id);
    setStatusError("");
    try {
      const next = !isReviewed(id);
      if (!canSyncTopic(id)) {
        onLocalReview(id, next);
        return;
      }
      const { understood } = await setTopicUnderstood(id, next);
      setServerReviews((current) => understood ? [...(current ?? []), id] : current?.filter((topic) => topic !== id) ?? []);
    } catch (err) {
      setStatusError(authErrorMessage(err));
    } finally {
      setSavingTopic("");
    }
  }

  const roles = localInterviewRoles.map((localRole) => {
    const serverRole = serverRoles?.find(({ id }) => id === localRole.id);
    return serverRole?.topics.length ? serverRole : localRole;
  });
  const extraRoles = serverRoles?.filter(({ id }) => !localInterviewRoles.some((localRole) => localRole.id === id)) ?? [];
  roles.push(...extraRoles);
  const selectedRole = roles.find(({ id }) => id === role);
  const topics = selectedRole?.topics ?? [];
  const reviewedCount = topics.filter(({ id }) => isReviewed(id)).length;
  const practiceByTopic = new Map(
    (data?.topics ?? []).map((topic) => [topic.id, topic.status === "available" ? null : topic.progress]),
  );

  function chooseRole(id: string) {
    setRole(id === role ? null : id);
  }

  function retryTopics() {
    setLoadError("");
    setRetry((value) => value + 1);
  }

  return (
    <main className={`${talentFrame} flex min-w-0 flex-col gap-6 bg-canvas py-6 text-ink sm:py-8`} tabIndex={-1}>
      <header className={`${styles.hero} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6`}>
        <div className="min-w-0 space-y-2">
          <h1 className="text-headline">Interview Preparation</h1>
          <p className={styles.description}>
            Choose a role and open a topic in AI Mentor to learn concepts, practice interview questions, and review feedback.
          </p>
          <ol aria-label="Preparation flow" className="flex flex-wrap gap-2 pt-1">
            {workflowSteps.map((step) => (
              <li key={step} className="rounded-md border border-line bg-panel px-2.5 py-1 text-xs font-medium text-muted">
                {step}
              </li>
            ))}
          </ol>
        </div>
        <div className={`${styles.progressPanel} shrink-0 space-y-1.5`}>
          <p className="text-xs font-medium text-muted">Role checklist</p>
          <p className="text-lg font-semibold tabular-nums text-on-primary-tint dark:text-blue-200">
            {selectedRole ? `${reviewedCount} of ${topics.length} reviewed` : "Select a role"}
          </p>
          {data && (
            <p className="text-xs text-muted">
              {data.preparation.completedSessions} legacy practice {data.preparation.completedSessions === 1 ? "check" : "checks"} recorded
            </p>
          )}
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(14rem,17rem)_minmax(0,1fr)] lg:gap-6">
        <RoleSelector roles={roles} selectedRole={role} loading={serverRoles === null} isReviewed={isReviewed} onSelect={chooseRole} />

        <section id="interview-topics" aria-labelledby="interview-topics-title" className={`${styles.panel} min-w-0 divide-y divide-line`}>
          <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="interview-topics-title" className={styles.sectionTitle}>Topics</h2>
              {selectedRole && <span className={`${styles.badge} ${styles.pending}`}>{selectedRole.name}</span>}
            </div>
            <span className="text-xs text-muted">AI Mentor primary · Legacy quizzes secondary</span>
          </header>
          {loadError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm text-error">
              {loadError}
              <button type="button" className={secondaryFormAction + " text-ink"} onClick={retryTopics}>Try again</button>
            </div>
          )}
          {!loadError && serverRoles === null && <p role="status" className={`p-4 ${styles.description}`}>Loading topics…</p>}
          {!loadError && serverRoles !== null && (
            role && topics.length > 0 ? (
              <div className="divide-y divide-line">
                {topics.map((topic) => (
                  <TopicRow
                    key={topic.id}
                    topic={topic}
                    role={role}
                    reviewed={isReviewed(topic.id)}
                    practiceScore={practiceByTopic.get(topic.id) ?? null}
                    updatingReview={Boolean(savingTopic)}
                    onToggle={toggleReviewed}
                  />
                ))}
              </div>
            ) : (
              <p className={`p-4 ${styles.description}`}>
                {role ? "No topics are available for this role." : "Select a role to view its topics."}
              </p>
            )
          )}
          {serverRoles !== null && topics.some(({ id }) => !canSyncTopic(id)) && (
            <p className="px-4 py-3 text-xs text-muted sm:px-5">
              Reviewed marks are saved on this device while backend topic tracking is unavailable.
            </p>
          )}
          {statusError && <p role="alert" className="p-4 text-sm text-error">{statusError}</p>}
        </section>
      </div>
    </main>
  );
}
