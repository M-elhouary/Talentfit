import { secondaryFormAction } from "../../assets/components/ui";
import { useNavigate } from "react-router";
import { CheckCircle2, Database, Layers, PanelsTopLeft, Server, UsersRound } from "lucide-react";
import { useEffect, useState } from "react";
import { talentFrame } from "../../layouts/talentNavigation";
import { ApiRequestError, requestErrorMessage } from "../../services/apiClient";
import { getInterviewTopics, setTopicUnderstood, type InterviewRole } from "../../services/interviewApi";
import InterviewTopicRow from "./InterviewTopicRow";
import { interviewStyles as styles } from "./interviewStyles";
import { getInterviewCatalog, getRoleStats, interviewRoleId, interviewTopicId } from "./interviewTopics";

const roleIcons = { devops: Server, backend: Database, frontend: PanelsTopLeft, "rh-interview": UsersRound };
const workflowSteps = ["1. Choose Topic", "2. Learn with Atlas", "3. Practice & Feedback", "4. Track Progress"];

// Displays learning roles and lets the user select one.
function RoleSelector({ roles, selectedRole, understoodTopics, onSelect }: {
  roles: InterviewRole[];
  selectedRole: string | null;
  understoodTopics: string[];
  onSelect: (roleId: string) => void;
}) {
  return (
    <section aria-labelledby="interview-roles-title" className={`${styles.panel} min-w-0 space-y-3 p-3 lg:sticky lg:top-24 lg:p-4`}>
      <h2 id="interview-roles-title" className={styles.sectionTitle}>Select a Role</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
        {roles.map((role) => {
          const { id, name } = role;
          const Icon = roleIcons[interviewRoleId(id) as keyof typeof roleIcons] ?? Layers;
          const active = id === selectedRole;
          const stats = getRoleStats(role, understoodTopics);
          return (
            <button key={id} type="button" aria-pressed={active} aria-controls="interview-topics"
              onClick={() => onSelect(id)} className={styles.roleButton}>
              <span className={styles.roleIcon}><Icon size={16} aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold wrap-anywhere">{name}</span>
                <span className="block text-xs leading-relaxed text-muted">{stats.totalTopics ? `${stats.understoodTopics} of ${stats.totalTopics} reviewed` : "No topics available"}</span>
              </span>
              {active && <CheckCircle2 size={16} aria-hidden="true" className="hidden text-primary lg:block dark:text-blue-300" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

type Props = {
  initialRole: string | null;
};

// Displays learning roles, topics and saved review progress.
export default function InterviewPreparation({ initialRole }: Props) {
  const navigate = useNavigate();
  const [serverRoles, setServerRoles] = useState<InterviewRole[] | null>(null);
  const [serverReviews, setServerReviews] = useState<string[]>([]);
  const [savingTopic, setSavingTopic] = useState("");
  const [statusError, setStatusError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [role, setRole] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    getInterviewTopics(controller.signal).then(({ roles, understoodTopics }) => {
      if (controller.signal.aborted) return;
      const catalog = getInterviewCatalog(roles);
      const requestedRole = catalog.find(({ id }) => interviewRoleId(id) === interviewRoleId(initialRole));
      const defaultRole = catalog.find(({ id }) => interviewRoleId(id) === "devops") ?? catalog[0];
      setRole(requestedRole?.id ?? defaultRole?.id ?? null);
      setServerRoles(catalog);
      setServerReviews(understoodTopics);
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(requestErrorMessage(err));
    });
    return () => controller.abort();
  }, [initialRole, retry, navigate]);

  // Checks if a topic is already marked as reviewed.
  function isReviewed(id: string) {
    return serverReviews.some((review) => interviewTopicId(review) === interviewTopicId(id));
  }

  // Changes a topic's reviewed status and saves it through the API.
  async function toggleReviewed(id: string) {
    if (savingTopic) return;
    setSavingTopic(id);
    setStatusError("");
    try {
      const next = !isReviewed(id);
      const { understood } = await setTopicUnderstood(id, next);
      setServerReviews((current) => {
        const reviews = current.filter((topic) => interviewTopicId(topic) !== interviewTopicId(id));
        return understood ? [...reviews, id] : reviews;
      });
    } catch (err) {
      setStatusError(requestErrorMessage(err));
    } finally {
      setSavingTopic("");
    }
  }

  const roles = serverRoles ?? [];
  const selectedRole = roles.find(({ id }) => id === role);
  const topics = selectedRole?.topics ?? [];
  const stats = selectedRole ? getRoleStats(selectedRole, serverReviews) : null;

  // Selects a learning role or clears the current selection.
  function chooseRole(id: string) {
    setRole(id === role ? null : id);
  }

  // Retries loading the interview topic catalog.
  function retryTopics() {
    setLoadError("");
    setRetry((value) => value + 1);
  }

  return (
    <main className={`${talentFrame} flex min-w-0 flex-col gap-6 bg-canvas py-6 text-ink sm:py-8`} tabIndex={-1}>
      <header className={`${styles.hero} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6`}>
        <div className="min-w-0 space-y-2">
          <h1 className="text-headline">Interview Preparation</h1>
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
            {stats ? (stats.totalTopics ? `${stats.understoodTopics} of ${stats.totalTopics} reviewed` : "No topics available") : "Select a role"}
          </p>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(14rem,17rem)_minmax(0,1fr)] lg:gap-6">
        <RoleSelector roles={roles} selectedRole={role} understoodTopics={serverReviews} onSelect={chooseRole} />

        <section id="interview-topics" aria-labelledby="interview-topics-title" className={`${styles.panel} min-w-0 divide-y divide-line`}>
          <header className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 id="interview-topics-title" className={styles.sectionTitle}>Topics</h2>
              {selectedRole && <span className={`${styles.badge} ${styles.pending}`}>{selectedRole.name}</span>}
            </div>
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
                  <InterviewTopicRow
                    key={topic.id}
                    topic={topic}
                    role={role}
                    reviewed={isReviewed(topic.id)}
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
          {statusError && <p role="alert" className="p-4 text-sm text-error">{statusError}</p>}
        </section>
      </div>
    </main>
  );
}
