import { CheckCircle2, Circle, Sparkles } from "lucide-react";
import { Link } from "react-router";
import { talentRoutes } from "../../layouts/talentNavigation";
import type { InterviewTopic } from "../../services/interviewApi";
import { interviewStyles as styles } from "./interviewStyles";

function topicStatus(reviewed: boolean, practiceScore: number | null) {
  if (reviewed) return "Reviewed";
  if (practiceScore === null) return "Not Started";
  if (practiceScore === 100) return "Practiced";
  return "In Progress";
}

export default function InterviewTopicRow({ topic, role, atlasAvailable, reviewed, practiceScore, updatingReview, onToggle }: {
  topic: InterviewTopic;
  role: string;
  atlasAvailable: boolean;
  reviewed: boolean;
  practiceScore: number | null;
  updatingReview: boolean;
  onToggle: (topicId: string) => void;
}) {
  const ReviewIcon = reviewed ? CheckCircle2 : Circle;
  const statusLabel = topicStatus(reviewed, practiceScore);

  return (
    <article className={styles.topicRow}>
      <div className="min-w-0 space-y-1.5">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 text-base font-semibold tracking-tight wrap-anywhere">{topic.name}</h3>
          <span className={`${styles.badge} ${reviewed ? styles.reviewed : styles.pending}`}>
            {statusLabel}
          </span>
          {practiceScore !== null && (
            <span className="font-mono text-xs text-muted">Legacy check: {practiceScore}%</span>
          )}
        </div>
        <p className={styles.description}>{topic.description}</p>
        <button type="button" aria-pressed={reviewed} disabled={updatingReview} onClick={() => onToggle(topic.id)} className={styles.reviewAction}>
          <ReviewIcon size={16} aria-hidden="true" className="shrink-0" />
          {reviewed ? "Reviewed (click to clear)" : "Mark as reviewed"}
        </button>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        {atlasAvailable ? (
          <Link to={talentRoutes.training(topic.id, role)} aria-label={`Open Atlas for ${topic.name}`} className={styles.startTraining}>
            <Sparkles size={14} aria-hidden="true" /> Open Atlas
          </Link>
        ) : (
          <button type="button" disabled className={styles.practiceQuiz} title="This topic is not available on the server yet.">
            <Sparkles size={14} aria-hidden="true" /> Atlas unavailable
          </button>
        )}
        {topic.hasQuiz && (
          <Link to={`${talentRoutes.interview}?topic=${encodeURIComponent(topic.id)}`} className={styles.practiceQuiz}>
            Legacy Quiz
          </Link>
        )}
      </div>
    </article>
  );
}
