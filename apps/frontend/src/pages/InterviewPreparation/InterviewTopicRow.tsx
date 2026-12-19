import { ArrowRight, CheckCircle2, Circle } from "lucide-react";
import { Link } from "react-router";
import { talentRoutes } from "../../layouts/talentNavigation";
import type { InterviewTopic } from "../../services/interviewApi";
import { interviewStyles as styles } from "./interviewStyles";

export default function InterviewTopicRow({ topic, role, atlasAvailable, reviewed, updatingReview, onToggle }: {
  topic: InterviewTopic;
  role: string;
  atlasAvailable: boolean;
  reviewed: boolean;
  updatingReview: boolean;
  onToggle: (topicId: string) => void;
}) {
  const ReviewIcon = reviewed ? CheckCircle2 : Circle;
  const statusLabel = reviewed ? "Reviewed" : "Not reviewed";

  return (
    <article className={styles.topicRow}>
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 text-base font-semibold tracking-tight wrap-anywhere">{topic.name}</h3>
          <span className={`${styles.badge} ${reviewed ? styles.reviewed : styles.pending}`}>
            {statusLabel}
          </span>
        </div>
        <p className={styles.description}>{topic.description}</p>
        <button type="button" aria-pressed={reviewed} disabled={updatingReview} onClick={() => onToggle(topic.id)} className={styles.reviewAction}>
          <ReviewIcon size={16} aria-hidden="true" className="shrink-0" />
          {reviewed ? "Reviewed (click to clear)" : "Mark as reviewed"}
        </button>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        {atlasAvailable ? (
          <Link to={talentRoutes.training(topic.id, role)} aria-label={`Start ${topic.name}`} className={styles.startTraining}>
            Start <ArrowRight size={14} aria-hidden="true" />
          </Link>
        ) : (
          <button type="button" disabled className={styles.unavailableAction} title="This topic is not available on the server yet.">
            Atlas unavailable
          </button>
        )}
      </div>
    </article>
  );
}
