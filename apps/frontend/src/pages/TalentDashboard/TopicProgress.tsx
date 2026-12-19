import { ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { localInterviewRoles, matchesInterviewTopic } from "../InterviewPreparation/interviewTopics";
import { styles } from "./dashboardStyles";
import { getTopicState, topicStates, type Topic } from "./dashboardTopics";

export default function TopicProgress({ topics, localReviews }: {
  topics: Topic[];
  localReviews: string[];
}) {
  const reviewedCount = topics.filter((topic) => topic.reviewed).length;
  const localOnly = localInterviewRoles.flatMap((role) => role.topics)
    .filter((topic) => localReviews.some((id) => matchesInterviewTopic(topic, id)) &&
      !topics.some(({ id }) => matchesInterviewTopic(topic, id)));

  return (
    <section className="space-y-3" aria-labelledby="topic-progress">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 id="topic-progress" className="text-title">Tracked Topics</h2>
          <p className={styles.muted}>Study technical topics with Atlas and keep track of your reviews.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          {topics.length > 0 && <p className="text-xs text-muted">{reviewedCount} of {topics.length} available topics reviewed</p>}
          <Link to={talentRoutes.interview} className={`text-sm ${textLink}`}>All role checklists</Link>
        </div>
      </div>
      <div className={`${styles.surface} overflow-hidden`}>
        {topics.length === 0 ? <p className="p-5 text-sm text-muted">No tracked topics are available yet.</p> : (
          <>
            <div aria-hidden="true" className={`${styles.topicRow} ${styles.topicTableHeader} hidden text-xs font-medium md:grid`}>
              <span>Topic</span><span>Role</span><span>Status</span><span className="text-right">Action</span>
            </div>
            <ul className="divide-y divide-line">
              {topics.map((topic) => <TopicRow key={`${topic.roleId}:${topic.id}`} topic={topic} />)}
            </ul>
          </>
        )}
      </div>
      {localOnly.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
          <span>Other topics reviewed on this device:</span>
          {localOnly.map((topic) => (
            <span key={topic.id} className="rounded-full border border-line bg-panel px-2.5 py-0.5 font-medium text-ink">{topic.name}</span>
          ))}
        </div>
      )}
    </section>
  );
}

function TopicRow({ topic }: { topic: Topic }) {
  const status = topicStates[getTopicState(topic)];
  const trainingPath = talentRoutes.training(topic.id, topic.roleId);

  return (
    <li className={`${styles.topicRow} grid hover:bg-inset/70 focus-within:bg-inset/70`}>
      <div className="col-span-2 flex min-w-0 items-center gap-3 md:col-span-1">
        <span className={styles.topicIcon}><BookOpen size={14} aria-hidden="true" /></span>
        <div className="min-w-0 wrap-anywhere">
          <h3 className="text-sm font-semibold"><Link to={trainingPath} className={`${styles.focusRing} rounded-sm hover:underline`}>{topic.name}</Link></h3>
          <p className="text-xs leading-relaxed text-muted">{topic.description}</p>
        </div>
      </div>
      <span className="text-xs text-muted">{topic.roleName}</span>
      <span className={`${styles.badge} ${status.color}`}>{status.label}</span>
      <Link
        to={trainingPath}
        aria-label={`${status.action} for ${topic.name}`}
        className={`col-span-2 inline-flex items-center gap-1 justify-self-end rounded-sm py-1 text-sm md:col-span-1 ${textLink} ${styles.focusRing}`}
      >
        {status.action} <ArrowRight size={13} aria-hidden="true" />
      </Link>
    </li>
  );
}
