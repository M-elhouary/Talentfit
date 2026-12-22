import { ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { getRoleStats } from "../InterviewPreparation/interviewTopics";
import type { InterviewRole } from "../../services/interviewApi";
import { styles } from "./dashboardStyles";

// Displays review progress for each learning role.
export default function RoleProgress({ roles, understoodTopics }: {
  roles: InterviewRole[];
  understoodTopics: string[];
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
        {roles.length === 0 && <p className="p-4 text-sm text-muted">No learning roles available.</p>}
        <ul className="divide-y divide-line">
          {roles.map((role) => {
            const { totalTopics, understoodTopics: reviewed, percentage } = getRoleStats(role, understoodTopics);
            const progress = totalTopics ? percentage : null;

            return (
              <li key={role.id} className={`${styles.roleRow} grid hover:bg-inset/70 focus-within:bg-inset/70`}>
                <div className="flex min-w-0 items-center gap-3">
                  <span className={styles.roleIcon}><BookOpen size={16} aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold">{role.name}</h3>
                    <p className="text-xs text-muted">{totalTopics} topics available</p>
                  </div>
                </div>
                <div className="col-span-2 row-start-2 min-w-0 space-y-1.5 md:col-span-1 md:row-start-auto">
                  {progress === null ? <p className="text-xs text-muted">No topics available</p> : (
                    <>
                      <div className="flex items-center justify-between gap-2 text-xs text-muted">
                        <span>{reviewed} of {totalTopics} reviewed</span>
                        <span className="tabular-nums">{progress}%</span>
                      </div>
                      <div className="h-1.5 overflow-hidden rounded-full bg-track" role="progressbar"
                        aria-label={`${role.name} review progress`} aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                        <div className={`h-full rounded-full ${progress === 100 ? "bg-success" : styles.progressFill}`} style={{ width: `${progress}%` }} />
                      </div>
                    </>
                  )}
                </div>
                <Link to={`${talentRoutes.interview}?role=${encodeURIComponent(role.id)}`}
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
