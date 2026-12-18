import { ArrowRight, BookOpen } from "lucide-react";
import { Link } from "react-router";
import { textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { localInterviewRoles } from "../InterviewPreparation/interviewTopics";
import { styles } from "./dashboardStyles";
import { getTopicState, topicStates, type Topic } from "./dashboardTopics";

export default function TopicProgress({ topics, understoodTopics, reviewsSavedLocally }: {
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
          <h3 className="text-sm font-semibold"><Link to={talentRoutes.training(topic.id)} className={`${styles.focusRing} rounded-sm hover:underline`}>{topic.name}</Link></h3>
          <p className="text-xs leading-relaxed text-muted">{topic.description}</p>
        </div>
      </div>
      <div className="min-w-0 text-xs text-muted tabular-nums">
        {topic.status === "available" ? "No check recorded" : `Best check: ${topic.progress}%`}
      </div>
      <span className={`${styles.badge} ${status.color}`}>{status.label}</span>
      <Link
        to={talentRoutes.training(topic.id)}
        aria-label={`${status.action} for ${topic.name}`}
        className={`col-span-2 inline-flex items-center gap-1 justify-self-end rounded-sm py-1 text-sm md:col-span-1 ${textLink} ${styles.focusRing}`}
      >
        {status.action} <ArrowRight size={13} aria-hidden="true" />
      </Link>
    </li>
  );
}
