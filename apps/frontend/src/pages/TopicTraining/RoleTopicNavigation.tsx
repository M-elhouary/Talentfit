import { CheckCircle2, ChevronDown } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router";
import { secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { requestErrorMessage } from "../../services/apiClient";
import { getInterviewTopics } from "../../services/interviewApi";
import { getInterviewCatalog, interviewRoleId, interviewTopicId } from "../InterviewPreparation/interviewTopics";
import { trainingStyles as styles } from "./trainingStyles";

// Displays topics for the current role and links to their training pages.
export default function RoleTopicNavigation({ roleId, roleName, topicId, currentReviewed }: {
  roleId: string;
  roleName: string;
  topicId: string;
  currentReviewed?: boolean;
}) {
  const [catalog, setCatalog] = useState<Awaited<ReturnType<typeof getInterviewTopics>> | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    getInterviewTopics(controller.signal).then((data) => {
      if (!controller.signal.aborted) setCatalog(data);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(requestErrorMessage(err));
    });
    return () => controller.abort();
  }, [attempt]);

  const role = catalog && getInterviewCatalog(catalog.roles).find(({ id }) => interviewRoleId(id) === interviewRoleId(roleId));
  const topics = role?.topics ?? [];
  const reviewedIds = new Set((catalog?.understoodTopics ?? []).map(interviewTopicId));
  const heading = `${role?.name ?? roleName} topics`;

  return (
    <section className={styles.topicNavigation} aria-label={heading}>
      <div className="hidden shrink-0 items-center justify-between gap-2 border-b border-line px-4 py-3 lg:flex">
        <h2 className="text-sm font-semibold">{heading}</h2>
        {role && <span className="text-xs text-muted tabular-nums">{topics.length}</span>}
      </div>
      <button type="button" aria-expanded={open} aria-controls="related-role-topics" onClick={() => setOpen(!open)}
        className="flex min-h-10 shrink-0 items-center justify-between gap-2 px-3 text-left text-sm font-medium focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary lg:hidden">
        <span>{heading}</span>
        <ChevronDown size={16} aria-hidden="true" className={open ? "rotate-180" : ""} />
      </button>
      <div id="related-role-topics" className={`${open ? "block" : "hidden lg:block"} min-h-0 overflow-y-auto overscroll-contain p-2`}>
        {error ? (
          <div className="space-y-2 p-2 text-xs text-error">
            <p role="alert">{error}</p>
            <button type="button" className={secondaryButton} onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Retry</button>
          </div>
        ) : !catalog ? <p role="status" className="p-2 text-xs text-muted">Loading topics…</p> : (
          topics.length > 0 && role ? (
            <nav aria-label={heading}>
              <ul className="space-y-1">
                {topics.map((topic) => {
                  const active = interviewTopicId(topic.id) === interviewTopicId(topicId);
                  const reviewed = active && currentReviewed !== undefined ? currentReviewed : reviewedIds.has(interviewTopicId(topic.id));
                  return (
                    <li key={topic.id}>
                      <Link to={talentRoutes.training(topic.id, role.id)} aria-current={active ? "page" : undefined} className={styles.topicLink}>
                        <span className="min-w-0 wrap-anywhere">{topic.name}</span>
                        {reviewed && <span className="shrink-0 text-success"><CheckCircle2 size={15} aria-hidden="true" /><span className="sr-only">Reviewed</span></span>}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          ) : <p className="p-2 text-xs text-muted">No topics available for this role.</p>
        )}
      </div>
    </section>
  );
}
