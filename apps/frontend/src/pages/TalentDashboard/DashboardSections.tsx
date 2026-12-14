import { ArrowRight, BarChart3, BookOpen, Compass, Sparkles, UserRound } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import type { TalentDashboardData } from "../../services/api";
import { localInterviewRoles } from "../InterviewPreparation/interviewTopics";
import { styles } from "./dashboardStyles";

type Topic = TalentDashboardData["topics"][number];
type MeaningfulTopicState = "not-started" | "in-progress" | "practiced" | "reviewed";

const topicStates: Record<MeaningfulTopicState, { label: string; action: string; color: string }> = {
  "not-started": { label: "Not Started", action: "Open AI Mentor", color: "bg-inset text-muted" },
  "in-progress": { label: "In Progress", action: "Continue AI Mentor", color: styles.active },
  practiced: { label: "Practiced", action: "Practice Again", color: styles.active },
  reviewed: { label: "Reviewed", action: "Revisit Topic", color: styles.success },
};

function getTopicState(topic: Topic, reviewed: boolean): MeaningfulTopicState {
  if (reviewed) return "reviewed";
  if (topic.status === "in-progress") return "in-progress";
  if (topic.status === "completed") return "practiced";
  return "not-started";
}

function getNextTopic(topics: Topic[], understoodTopics: string[]) {
  const inProgress = topics.find((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) === "in-progress");
  if (inProgress) return inProgress;

  const notStarted = topics.find((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) === "not-started");
  if (notStarted) return notStarted;

  const practiced = topics.find((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) === "practiced");
  if (practiced) return practiced;

  return topics[0];
}

function mentorPath(topic: Topic) {
  return talentRoutes.training(topic.id);
}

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

export function NextStep({ topics, understoodTopics, aiMentor }: {
  topics: Topic[];
  understoodTopics: string[];
  aiMentor?: TalentDashboardData["aiMentor"];
}) {
  const recommended = aiMentor?.recommendedTopicId
    ? topics.find((topic) => topic.id === aiMentor.recommendedTopicId)
    : undefined;
  const topic = recommended ?? getNextTopic(topics, understoodTopics);
  const state = topic ? getTopicState(topic, understoodTopics.includes(topic.id)) : null;

  return (
    <section className={styles.featuredCard}>
      <CardHeading icon={Compass} title="Your Next Step" description="Recommended AI Mentor study focus based on your activity." featured />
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
              {topic.status === "available"
                ? "Start by studying core concepts and practicing interview questions with the AI Mentor."
                : `Recorded legacy check best score: ${topic.progress}%. Continue with AI Mentor for deeper interview practice.`}
            </p>
          </>
        ) : <p className={styles.muted}>No topics are available yet. Open Interview Preparation to choose a role and topic.</p>}
      </div>
      <footer className={`${styles.cardFooter} flex flex-wrap items-center justify-between gap-3`}>
        {topic && state ? (
          <Link to={mentorPath(topic)} className={styles.primaryAction}>
            <Sparkles size={14} aria-hidden="true" /> {topicStates[state].action} <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : null}
        <Link to={talentRoutes.interview} className={`text-sm ${textLink}`}>Browse all role topics</Link>
      </footer>
    </section>
  );
}

export function PreparationOverview({ preparation, reviewedCount, reviewsSavedLocally, aiMentor }: {
  preparation: TalentDashboardData["preparation"];
  reviewedCount: number;
  reviewsSavedLocally: boolean;
  aiMentor?: TalentDashboardData["aiMentor"];
}) {
  const { completedSessions, averageScore } = preparation;
  const score = averageScore === null ? "—" : `${averageScore}%`;

  return (
    <section className={styles.overviewCard}>
      <CardHeading icon={BarChart3} title="Preparation Overview" description="Verified activity recorded for your account." />
      <div className={styles.cardBody}>
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <div className={styles.stat}>
            <dt className={styles.muted}>Practice checks</dt>
            <dd className="text-2xl leading-tight font-semibold tabular-nums">{completedSessions}</dd>
          </div>
          <div className={styles.stat}>
            <dt className={styles.muted}>Average check score</dt>
            <dd className="text-2xl leading-tight font-semibold tabular-nums">{score}</dd>
          </div>
          <div className={`${styles.stat} col-span-2 sm:col-span-1`}>
            <dt className={styles.muted}>{aiMentor ? "AI Mentor sessions" : "Reviewed topics"}</dt>
            <dd className="text-2xl leading-tight font-semibold tabular-nums">
              {aiMentor ? aiMentor.sessionsCompleted : reviewedCount}
            </dd>
          </div>
        </dl>
        {aiMentor?.latestFeedback ? (
          <div className="rounded-lg border border-line bg-inset/60 px-3 py-2 text-xs">
            <p className="font-medium text-ink">Latest feedback · {aiMentor.latestFeedback.topicName}</p>
            <p className="mt-0.5 text-muted">{aiMentor.latestFeedback.summary}</p>
          </div>
        ) : (
          <p className="mt-auto rounded-lg border border-line bg-inset/60 px-3 py-2 text-xs text-muted">
            AI Mentor session counts, feedback summaries, and weak-concept tracking will appear here once the backend preparation API is connected.
          </p>
        )}
        <p className="text-xs leading-relaxed text-muted">
          {completedSessions === 0
            ? "No practice check attempts recorded yet."
            : "Practice check scores come from recorded topic checks and do not measure full interview mastery."}
          {" "}
          {reviewsSavedLocally
            ? "Reviewed topic marks are saved on this device until backend preparation tracking is connected."
            : "Reviewed topic marks are synced with your account."}
        </p>
      </div>
      <footer className={styles.cardFooter}>
        <Link to={talentRoutes.interview} className={styles.overviewAction}>
          Continue Preparation <ArrowRight size={14} aria-hidden="true" />
        </Link>
      </footer>
    </section>
  );
}

export function TopicProgress({ topics, understoodTopics, reviewsSavedLocally }: {
  topics: Topic[];
  understoodTopics: string[];
  reviewsSavedLocally: boolean;
}) {
  const practicedOrReviewed = topics.filter((topic) => getTopicState(topic, understoodTopics.includes(topic.id)) !== "not-started").length;
  const extraReviewed = understoodTopics
    .filter((id) => !topics.some((topic) => topic.id === id))
    .map((id) => {
      for (const role of localInterviewRoles) {
        const found = role.topics.find((topic) => topic.id === id);
        if (found) return { id, name: found.name, roleId: role.id };
      }
      return { id, name: id, roleId: undefined };
    });

  return (
    <section className="space-y-3" aria-labelledby="topic-progress">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="topic-progress" className="text-title">Tracked Topics</h2>
          <p className={styles.muted}>Open any topic in AI Mentor to study concepts, practice questions, and review feedback.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {topics.length > 0 && <p className="text-xs text-muted">{practicedOrReviewed} of {topics.length} started or reviewed</p>}
          <Link to={talentRoutes.interview} className={`text-sm ${textLink}`}>All role checklists</Link>
        </div>
      </div>
      <div className={`${styles.surface} overflow-hidden`}>
        {topics.length === 0 ? <p className="p-5 text-sm text-muted">No tracked topics are available yet.</p> : (
          <>
            <div aria-hidden="true" className={`${styles.topicRow} ${styles.topicTableHeader} hidden text-xs font-medium md:grid`}>
              <span>Topic</span><span>Practice check record</span><span>Status</span><span className="text-right">Action</span>
            </div>
            <ul className="divide-y divide-line">
              {topics.map((topic) => (
                <TopicRow key={topic.id} topic={topic} reviewed={understoodTopics.includes(topic.id)} />
              ))}
            </ul>
          </>
        )}
      </div>
      {extraReviewed.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>{reviewsSavedLocally ? "Role topics reviewed on this device:" : "Other reviewed role topics:"}</span>
          {extraReviewed.map((item) => (
            <Link key={item.id} to={talentRoutes.training(item.id, item.roleId)}
              className="rounded-full border border-line bg-panel px-2.5 py-0.5 font-medium text-ink hover:border-primary">
              {item.name}
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

function TopicRow({ topic, reviewed }: { topic: Topic; reviewed: boolean }) {
  const state = getTopicState(topic, reviewed);
  const status = topicStates[state];

  return (
    <li className={`${styles.topicRow} grid hover:bg-inset/70 focus-within:bg-inset/70`}>
      <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
        <span className={styles.topicIcon}><BookOpen size={14} aria-hidden="true" /></span>
        <div className="min-w-0 wrap-anywhere">
          <h3 className="text-sm font-semibold"><Link to={mentorPath(topic)} className={`${styles.focusRing} rounded-sm hover:underline`}>{topic.name}</Link></h3>
          <p className="text-xs leading-relaxed text-muted">{topic.description}</p>
        </div>
      </div>
      <div className="min-w-0 text-xs text-muted tabular-nums">
        {topic.status === "available" ? "No check recorded" : `Best check: ${topic.progress}%`}
      </div>
      <span className={`${styles.badge} ${status.color}`}>{status.label}</span>
      <Link
        to={mentorPath(topic)}
        aria-label={`${status.action} for ${topic.name}`}
        className={`col-span-2 inline-flex items-center gap-1 justify-self-end rounded-sm py-1 text-sm md:col-span-1 ${textLink} ${styles.focusRing}`}
      >
        {status.action} <ArrowRight size={13} aria-hidden="true" />
      </Link>
    </li>
  );
}
