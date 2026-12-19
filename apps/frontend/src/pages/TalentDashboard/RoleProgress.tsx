import { ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { localInterviewRoles, matchesInterviewTopic } from "../InterviewPreparation/interviewTopics";
import { styles } from "./dashboardStyles";
import type { Topic } from "./dashboardTopics";

export default function RoleProgress({ topics, localReviews }: {
  topics: Topic[];
  localReviews: string[];
}) {
  return (
    <section className="space-y-3" aria-labelledby="role-progress">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="role-progress" className="text-title">Role Progress</h2>
          <p className={styles.muted}>Track your review progress across each role.</p>
        </div>
        <Link to={talentRoutes.interview} className={`text-sm ${textLink}`}>All role checklists</Link>
      </div>
      <div className={`${styles.surface} overflow-hidden`}>
        <div aria-hidden="true" className={`${styles.roleRow} ${styles.roleTableHeader} hidden text-xs font-medium md:grid`}>
          <span>Role</span>
          <span>Review progress</span>
          <span className="text-right">Action</span>
        </div>
        <ul className="divide-y divide-line">
          {localInterviewRoles.map((role) => {
            const available = topics.filter((topic) => topic.roleId === role.id);
            const reviewed = available.filter((topic) => topic.reviewed).length;
            const localOnly = role.topics.filter((topic) =>
              localReviews.some((id) => matchesInterviewTopic(topic, id)) &&
              !available.some(({ id }) => matchesInterviewTopic(topic, id))
            ).length;
            const progress = available.length ? Math.round(reviewed / available.length * 100) : 0;

            return (
              <li key={role.id} className={`${styles.roleRow} grid hover:bg-inset/70 focus-within:bg-inset/70`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className={styles.roleIcon}><BookOpen size={16} aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold">{role.name}</h3>
                    <p className="text-xs text-muted">{available.length} of {role.topics.length} topics available</p>
                    {localOnly > 0 && <p className="text-xs text-muted">{localOnly} additional topics reviewed on this device</p>}
                  </div>
                </div>
                <div className="col-span-2 row-start-2 min-w-0 space-y-1.5 md:col-span-1 md:row-start-auto">
                  <div className="flex items-center justify-between gap-2 text-xs text-muted">
                    <span>{reviewed} of {available.length} reviewed</span>
                    <span className="tabular-nums">{progress}%</span>
                  </div>
                  <div className="h-1.5 overflow-hidden rounded-full bg-track" role="progressbar"
                    aria-label={`${role.name} review progress`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                    <div className={`h-full rounded-full ${progress === 100 ? "bg-success" : styles.progressFill}`} style={{ width: `${progress}%` }} />
                  </div>
                </div>
                <Link to={`${talentRoutes.interview}?role=${role.id}`}
                  aria-label={`Open ${role.name} role`}
                  className={`col-start-2 row-start-1 inline-flex items-center gap-1 justify-self-end rounded-sm py-1 text-sm md:col-start-auto md:row-start-auto ${textLink} ${styles.focusRing}`}>
                  Open role <ArrowRight size={13} aria-hidden="true" />
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
