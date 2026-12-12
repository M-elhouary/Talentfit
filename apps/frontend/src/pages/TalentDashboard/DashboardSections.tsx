import { ArrowRight, BarChart3, BookOpen, Compass, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import type { TalentDashboardData } from "../../services/api";
import { styles } from "./dashboardStyles";

type Topic = TalentDashboardData["topics"][number];

const topicStatus = {
  "in-progress": { label: "In progress", action: "Resume", color: styles.active },
  available: { label: "Not started", action: "Start", color: "bg-inset text-muted" },
  completed: { label: "Completed", action: "Review", color: styles.success },
};

function getNextTopic(topics: Topic[]) {
  const inProgress = topics.find((topic) => topic.status === "in-progress");
  if (inProgress) return inProgress;

  const available = topics.find((topic) => topic.status === "available");
  if (available) return available;

  return topics.find((topic) => topic.status === "completed");
}

function practicePath(topic: Topic) {
  return `${talentRoutes.interview}?topic=${encodeURIComponent(topic.id)}`;
}

function CardHeading({ icon: Icon, title, description }: { icon: LucideIcon; title: string; description: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={styles.icon}><Icon size={16} aria-hidden="true" /></span>
      <div>
        <h2 className={styles.title}>{title}</h2>
        <p className={styles.muted}>{description}</p>
      </div>
    </div>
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
      <div className={`h-full rounded-full ${complete ? "bg-success" : "bg-primary"}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function CardProgress({ value, label, complete }: { value: number; label: string; complete?: boolean }) {
  return (
    <div className="space-y-1.5">
      <p className="flex items-center justify-between gap-2 text-xs text-muted">
        <span>{label}</span>
        <span className="tabular-nums text-ink">{value}%</span>
      </p>
      <ProgressBar value={value} label={label} complete={complete} />
    </div>
  );
}

export function ProfileStatus({ profile }: { profile: TalentDashboardData["profile"] }) {
  return (
    <section className={styles.card}>
      <CardHeading icon={UserRound} title="Profile Status" description="Finish setting up your TalentFit profile." />
      {profile.missingFields.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-xs font-medium">Missing information</p>
          <ul className="flex flex-wrap gap-1.5">
            {profile.missingFields.map((field) => (
              <li key={field} className={`${styles.badge} max-w-full wrap-anywhere border border-line bg-inset text-muted`}>{field}</li>
            ))}
          </ul>
        </div>
      )}
      <div className="mt-auto"><CardProgress value={profile.completion} label="Profile completion" /></div>
      <Link to={talentRoutes.profile} className={styles.primaryAction}>
        Complete Profile <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function NextStep({ topics }: { topics: Topic[] }) {
  const topic = getNextTopic(topics);

  return (
    <section className={styles.card}>
      <CardHeading icon={Compass} title="Your Next Step" description="Recommended practice based on your progress." />
      {!topic && <p className={styles.muted}>No topics are available yet. Check Interview Preparation for new topics.</p>}
      {topic && (
        <>
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <h3 className="font-semibold wrap-anywhere">{topic.name}</h3>
              <p className={styles.muted}>{topic.description}</p>
            </div>
            <span className={`${styles.badge} ${topicStatus[topic.status].color}`}>{topicStatus[topic.status].label}</span>
          </div>
          <div className="mt-auto">
            <CardProgress value={topic.progress} label="Topic progress" complete={topic.status === "completed"} />
          </div>
          <Link to={practicePath(topic)} className={styles.primaryAction}>
            {topic.status === "completed" ? "Review this topic" : "Practice this topic"}
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </>
      )}
    </section>
  );
}

export function PreparationOverview({ preparation }: { preparation: TalentDashboardData["preparation"] }) {
  const { completedSessions, averageScore, overallProgress } = preparation;
  const score = averageScore === null ? "—" : `${averageScore}%`;

  return (
    <section className={styles.card}>
      <CardHeading icon={BarChart3} title="Preparation Overview" description="Your technical interview practice at a glance." />
      <dl className="grid grid-cols-2 gap-3">
        <div>
          <dt className={styles.muted}>Completed sessions</dt>
          <dd className="text-subhead tabular-nums">{completedSessions}</dd>
        </div>
        <div>
          <dt className={styles.muted}>Average score</dt>
          <dd className="text-subhead tabular-nums">{score}</dd>
        </div>
      </dl>
      {completedSessions === 0 && <p className={styles.muted}>Complete a practice session to see your scores here.</p>}
      <div className="mt-auto"><CardProgress value={overallProgress} label="Overall progress" complete={overallProgress === 100} /></div>
      <Link to={talentRoutes.interview} className={styles.secondaryAction}>
        Continue Preparation <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

export function TopicProgress({ topics, understoodTopics }: { topics: Topic[]; understoodTopics: string[] }) {
  const completed = topics.filter((topic) => topic.status === "completed").length;

  return (
    <section className="space-y-3" aria-labelledby="topic-progress">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="topic-progress" className="text-title">Topic Progress</h2>
          <p className={styles.muted}>See where you stand across your technical interview topics.</p>
        </div>
        {topics.length > 0 && <p className="text-xs text-muted">{completed} of {topics.length} topics completed</p>}
      </div>
      <div className={`${styles.surface} overflow-hidden`}>
        {topics.length === 0 ? <p className="p-5 text-sm text-muted">No practice topics are available yet.</p> : (
          <>
            <div aria-hidden="true" className={`${styles.topicRow} hidden border-b border-line bg-inset text-xs font-medium text-muted md:grid`}>
              <span>Topic</span><span>Progress</span><span>Status</span><span className="text-right">Action</span>
            </div>
            <ul className="divide-y divide-line">
              {topics.map((topic) => (
                <TopicRow key={topic.id} topic={topic} understood={understoodTopics.includes(topic.id)} />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  );
}

function TopicRow({ topic, understood }: { topic: Topic; understood: boolean }) {
  const status = topicStatus[topic.status];

  return (
    <li className={`${styles.topicRow} grid`}>
      <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
        <span className={styles.icon}><BookOpen size={14} aria-hidden="true" /></span>
        <div className="min-w-0 wrap-anywhere">
          <h3 className="text-sm font-semibold"><Link to={practicePath(topic)} className="hover:underline">{topic.name}</Link></h3>
          <p className="text-xs leading-relaxed text-muted">{topic.description}</p>
          {understood && <span className="text-xs text-muted">Understood</span>}
        </div>
      </div>
      <div className="flex min-w-0 items-center gap-2">
        <ProgressBar value={topic.progress} label={`${topic.name} progress`} complete={topic.status === "completed"} />
        <span className="w-9 text-right text-xs tabular-nums">{topic.progress}%</span>
      </div>
      <span className={`${styles.badge} ${status.color}`}>{status.label}</span>
      <Link
        to={practicePath(topic)}
        aria-label={`${status.action} ${topic.name}`}
        className={`col-span-2 inline-flex items-center gap-1 justify-self-end py-1 text-sm md:col-span-1 ${textLink}`}
      >
        {status.action} <ArrowRight size={13} aria-hidden="true" />
      </Link>
    </li>
  );
}
