import { ArrowRight, BarChart3, Compass, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { Link } from "react-router";
import { field, textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import type { TalentDashboardData } from "../../services/talentApi";
import { styles } from "./dashboardStyles";
import { getNextTopic, getTopicState, topicStates, type Topic } from "./dashboardTopics";
import { getPreparationPath, getPreparationRoles, getPreparationStats } from "./preparationStats";

function CardHeading({ icon: Icon, title, description, featured = false }: {
  icon: LucideIcon;
  title: string;
  description: string;
  featured?: boolean;
}) {
  return (
    <header className={`${styles.cardHeader} ${featured ? styles.featuredHeader : ""}`}>
      <span className={styles.headingIcon}><Icon size={16} aria-hidden="true" /></span>
      <div>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.muted}>{description}</p>
      </div>
    </header>
  );
}

function ProgressBar({ value, label, complete = false }: { value: number; label: string; complete?: boolean }) {
  return (
    <div
      className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-track"
      role="progressbar"
      aria-label={label}
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div className={`h-full rounded-full ${complete ? "bg-success" : styles.progressFill}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function CardProgress({ value, label, complete }: { value: number; label: string; complete?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-baseline justify-between gap-2 text-sm text-muted">
        <span>{label}</span>
        <span className={styles.progressValue}>{value}%</span>
      </p>
      <ProgressBar value={value} label={label} complete={complete} />
    </div>
  );
}

export function ProfileStatus({ profile }: { profile: TalentDashboardData["profile"] }) {
  return (
    <section className={styles.featuredCard}>
      <CardHeading icon={UserRound} title="Profile Status" description="Finish setting up your TalentFit profile." featured />
      <div className={styles.cardBody}>
        <CardProgress value={profile.completion} label="Profile completion" />
        {profile.missingFields.length > 0 && (
          <div className="space-y-2">
            <p className="text-xs font-medium">Missing information</p>
            <ul className="flex flex-wrap gap-1.5">
              {profile.missingFields.map((field) => (
                <li key={field} className="max-w-full rounded-full border border-line bg-inset px-2.5 py-1 text-xs text-muted wrap-anywhere">{field}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <footer className={styles.cardFooter}>
        <Link to={talentRoutes.profile} className={styles.primaryAction}>
          Complete Profile <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}

export function NextStep({ topics, aiMentor }: {
  topics: Topic[];
  aiMentor?: TalentDashboardData["aiMentor"];
}) {
  const recommended = aiMentor?.recommendedTopicId
    ? topics.find((topic) => topic.id === aiMentor.recommendedTopicId)
    : undefined;
  const topic = recommended ?? getNextTopic(topics);
  const state = topic ? getTopicState(topic) : null;

  return (
    <section className={styles.featuredCard}>
      <CardHeading icon={Compass} title="Your Next Step" description="Recommended Atlas study focus based on your activity." featured />
      <div className={styles.cardBody}>
        {topic && state ? (
          <>
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h3 className="text-lg font-semibold tracking-tight wrap-anywhere">{topic.name}</h3>
                <p className={styles.muted}>{topic.description}</p>
              </div>
              <span className={`${styles.badge} ${topicStates[state].color}`}>{topicStates[state].label}</span>
            </div>
            {aiMentor?.weakConcepts?.length ? (
              <div className="space-y-1.5">
                <p className="text-xs font-medium">Concepts needing practice</p>
                <ul className="flex flex-wrap gap-1.5">
                  {aiMentor.weakConcepts.map((concept) => (
                    <li key={concept} className="rounded-full border border-line bg-inset px-2.5 py-0.5 text-xs text-muted">{concept}</li>
                  ))}
                </ul>
              </div>
            ) : null}
            <p className="mt-auto text-xs leading-relaxed text-muted">
              {topic.reviewed ? "Revisit this topic with Atlas to reinforce your understanding." : "Study core concepts and practice interview questions with Atlas."}
            </p>
          </>
        ) : <p className={styles.muted}>No topics are available yet. Open Interview Preparation to choose a role and topic.</p>}
      </div>
      <footer className={`${styles.cardFooter} flex flex-wrap items-center justify-between gap-3`}>
        {topic && state ? (
          <Link to={talentRoutes.training(topic.id, topic.roleId)} className={styles.primaryAction}>
            {topicStates[state].action} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : null}
        <Link to={talentRoutes.interview} className={`text-sm ${textLink}`}>Browse all role topics</Link>
      </footer>
    </section>
  );
}

export function PreparationOverview({ roles, understoodTopics, aiMentor }: {
  roles: TalentDashboardData["roles"];
  understoodTopics: string[];
  aiMentor?: TalentDashboardData["aiMentor"];
}) {
  const [selectedRoleId, setSelectedRoleId] = useState("");
  const options = getPreparationRoles(roles);
  const selectedRole = options.find(({ id }) => id === selectedRoleId);
  const roleId = selectedRole?.id ?? "";
  const stats = getPreparationStats(options, understoodTopics, roleId);
  const feedback = aiMentor?.latestFeedback;
  const showFeedback = feedback && (!selectedRole || selectedRole.topics?.some(({ id }) => id === feedback.topicId));

  return (
    <section className={styles.overviewCard}>
      <CardHeading icon={BarChart3} title="Preparation Overview" description="Verified activity recorded for your account." />
      <div className={styles.cardBody}>
        <label className="flex flex-wrap items-center justify-between gap-2 text-sm text-muted">
          <span>Learning role</span>
          <select value={roleId} onChange={(event) => setSelectedRoleId(event.target.value)}
            className={`${field} py-1.5 sm:w-auto sm:max-w-56`}>
            <option value="">All Roles</option>
            {options.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
          </select>
        </label>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className={styles.stat}>
            <dt className={styles.muted}>Available topics</dt>
            <dd className="text-2xl leading-tight font-semibold tabular-nums">{stats?.availableCount ?? "—"}</dd>
          </div>
          <div className={styles.stat}>
            <dt className={styles.muted}>Reviewed topics</dt>
            <dd className="text-2xl leading-tight font-semibold tabular-nums">{stats?.reviewedCount ?? "—"}</dd>
          </div>
          <div className={`${styles.stat} col-span-2 sm:col-span-1`}>
            <dt className={styles.muted}>Remaining topics</dt>
            <dd className="text-2xl leading-tight font-semibold tabular-nums">
              {stats?.remainingCount ?? "—"}
            </dd>
          </div>
        </dl>
        {stats?.progress != null ? (
          <CardProgress value={stats.progress} label="Review progress for available topics" complete={stats.progress === 100} />
        ) : (
          <div className="space-y-1.5 text-sm text-muted">
            <p className="flex items-center justify-between gap-2"><span>Review progress for available topics</span><span className={styles.progressValue}>N/A</span></p>
            <p className="text-xs">{stats ? "No topics are currently available for this role." : "Learning role data is unavailable."}</p>
          </div>
        )}
        {showFeedback && (
          <div className="rounded-lg border border-line bg-inset/60 px-3 py-2 text-xs">
            <p className="font-medium text-ink">Latest feedback · {feedback.topicName}</p>
            <p className="mt-0.5 text-muted">{feedback.summary}</p>
          </div>
        )}
      </div>
      <footer className={styles.cardFooter}>
        <Link to={getPreparationPath(selectedRole?.topics ? roleId : "")} className={styles.overviewAction}>
          Continue Preparation <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}
