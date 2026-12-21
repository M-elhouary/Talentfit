import { Link, useNavigate } from "react-router";
import { ArrowLeft, Check, MessageCircle, Send, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { primaryButton, secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, requestErrorMessage } from "../../services/apiClient";
import { getTopicTraining, sendTrainingMessage, setTopicUnderstood } from "../../services/interviewApi";
import { interviewRoleId, interviewTopicId, additionalBackendTopics, localInterviewRoles, matchesInterviewTopic } from "../InterviewPreparation/interviewTopics";
import TrainingMessageBubble from "./TrainingMessageBubble";
import RoleTopicNavigation from "./RoleTopicNavigation";
import { trainingStyles as styles } from "./trainingStyles";

type Props = {
  topicId: string;
  role: string | null;
  avatar?: string | null;
  localReviewed: boolean;
  onLocalReview: (id: string, understood: boolean) => void;
};
type Training = Awaited<ReturnType<typeof getTopicTraining>>;
const prompts = [
  "Explain the key concepts",
  "Give me a practical example",
  "Ask me an interview question",
  "Review and give feedback on my answer",
];
const hrPrompts = [
  "Explain how to approach this interview topic",
  "Give me an example of a strong answer",
  "Ask me an HR interview question",
  "Review and give feedback on my answer",
];

// Generates a unique identifier for a training question.
function messageId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Finds a topic in the local catalog when the server is unavailable.
function getLocalTopic(topicId: string, role: string | null) {
  const roleId = interviewRoleId(role);
  for (const entry of localInterviewRoles) {
    if (roleId && entry.id !== roleId && !(roleId === "full-stack" && (entry.id === "frontend" || entry.id === "backend"))) continue;
    const topics = entry.id === "backend" ? [...entry.topics, ...additionalBackendTopics] : entry.topics;
    const topic = topics.find((item) => matchesInterviewTopic(item, topicId));
    if (topic) return { topic: { ...topic, id: topicId }, roleId: entry.id, roleName: entry.name };
  }
  return null;
}

// Displays Atlas training, topic navigation and review controls.
export default function TopicTraining({ topicId, role, avatar, localReviewed, onLocalReview }: Props) {
  const navigate = useNavigate();
  const [training, setTraining] = useState<Training | null>(null);
  const [mentorUnavailable, setMentorUnavailable] = useState(false);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [sendError, setSendError] = useState("");
  const [statusError, setStatusError] = useState("");
  const [retry, setRetry] = useState(0);
  const pending = useRef<{ id: string; question: string } | null>(null);
  const sendingNow = useRef(false);
  const thread = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    // Loads training data and retries with the current topic identifier if needed.
    async function loadTraining() {
      const roleId = interviewRoleId(role);
      try {
        return await getTopicTraining(topicId, roleId, controller.signal);
      } catch (error) {
        const canonicalId = interviewTopicId(topicId);
        if (error instanceof ApiRequestError && error.status === 404 && canonicalId !== topicId && !controller.signal.aborted) {
          return getTopicTraining(canonicalId, roleId, controller.signal);
        }
        throw error;
      }
    }
    loadTraining().then((result) => {
      if (controller.signal.aborted) return;
      const local = getLocalTopic(result.topic.id, result.roleId);
      setTraining(local ? { ...result, topic: { ...result.topic, name: local.topic.name, description: local.topic.description } } : result);
      setMentorUnavailable(false);
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 404 && getLocalTopic(topicId, role)) {
        setMentorUnavailable(true);
        return;
      }
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(requestErrorMessage(err));
    });
    return () => controller.abort();
  }, [topicId, role, retry, navigate]);

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [training?.messages, sending, sendError]);

  // Sends a question to Atlas and displays the user's message and reply.
  async function sendMessage(text: string) {
    const question = text.trim();
    if (!question || !training || sendingNow.current) return;

    if (pending.current?.question !== question) pending.current = { id: messageId(), question };
    const id = pending.current.id;
    sendingNow.current = true;
    setSending(true);
    setSendError("");
    try {
      const { messages } = await sendTrainingMessage(training.topic.id, training.roleId, question, id);
      setTraining((current) => {
        if (!current) return current;
        const newMessages = messages.filter((message) => !current.messages.some(({ id }) => id === message.id));
        return { ...current, messages: [...current.messages, ...newMessages] };
      });
      setDraft((current) => current.trim() === question ? "" : current);
      pending.current = null;
    } catch (err) {
      setSendError(requestErrorMessage(err));
    } finally {
      sendingNow.current = false;
      setSending(false);
    }
  }

  // Changes the review status on the server or in local storage.
  async function toggleUnderstood() {
    if (!topic || saving) return;
    setSaving(true);
    setStatusError("");
    try {
      if (mentorUnavailable) {
        onLocalReview(topicId, !localReviewed);
        return;
      }
      if (!training) return;
      const { understood } = await setTopicUnderstood(training.topic.id, !training.understood);
      setTraining((current) => current && { ...current, understood });
    } catch (err) {
      setStatusError(requestErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  // Retries loading the training page.
  function retryTraining() {
    setLoadError("");
    setRetry((value) => value + 1);
  }

  // Submits a question with Enter and allows Shift+Enter for a new line.
  function handleComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  // Prevents page reload and sends the current draft question.
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  const topic = training ?? (mentorUnavailable ? getLocalTopic(topicId, role) : null);
  const suggestedPrompts = topic?.roleId === "rh-interview" ? hrPrompts : prompts;
  const understood = training?.understood ?? localReviewed;
  const backRole = getLocalTopic(topicId, topic?.roleId ?? role)?.roleId ?? topic?.roleId ?? interviewRoleId(role);
  const back = backRole ? `${talentRoutes.interview}?role=${encodeURIComponent(backRole)}` : talentRoutes.interview;

  return (
    <main className={`${styles.frame} bg-canvas text-ink`} tabIndex={-1}>
      <aside aria-label="Topic details" className={styles.sidebar}>
        <Link to={back} className={styles.backLink}>
          <ArrowLeft size={14} aria-hidden="true" /> Back to Interview Preparation
        </Link>
        <div className={styles.header}>
          <div className="min-w-0 flex-1 space-y-1 sm:space-y-2 lg:flex-none lg:space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className={styles.roleBadge}>{topic?.roleName ?? "Atlas training"}</span>
              {understood && <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><Check size={13} aria-hidden="true" /> Reviewed</span>}
            </div>
            <div>
              <h1 className="text-base font-semibold wrap-anywhere sm:text-xl">{topic?.topic.name ?? "Topic Training"}</h1>
              {topic && <p className="mt-1 hidden max-w-3xl text-sm leading-relaxed text-muted sm:block">{topic.topic.description}</p>}
            </div>
          </div>
          {topic && <button type="button" disabled={saving} aria-pressed={understood} onClick={() => void toggleUnderstood()} className={`${secondaryButton} ${styles.understandButton}`}>
            <Check size={16} aria-hidden="true" /> {understood ? "Reviewed (click to clear)" : "Mark as reviewed"}
          </button>}
        </div>
        {statusError && <p role="alert" className="text-sm text-error">{statusError}</p>}
        {topic && <RoleTopicNavigation roleId={topic.roleId} roleName={topic.roleName} topicId={topic.topic.id} currentReviewed={training?.understood} />}
      </aside>
      {mentorUnavailable && topic ? (
        <section aria-label="Atlas unavailable" className="grid min-h-0 min-w-0 content-center-safe justify-items-center overflow-y-auto rounded-xl border border-line bg-panel p-6 text-center">
          <div className="max-w-lg space-y-3">
            <span className={styles.emptyIcon}><Sparkles size={20} aria-hidden="true" /></span>
            <h2 className="text-lg font-semibold">Atlas backend endpoint unavailable</h2>
            <p className="text-sm leading-relaxed text-muted">
              This session requires <code className="font-mono text-xs">GET/POST /api/v1/interview/topics/{topicId}/training</code> on the backend to load grounded explanations, interview practice prompts, and AI feedback.
              You can still mark this topic as reviewed on this device.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Link className={primaryButton} to={back}>Back to Interview Preparation</Link>
            </div>
          </div>
        </section>
      ) : loadError ? (
        <div className="min-h-0 min-w-0 space-y-2 overflow-y-auto rounded-xl border border-line bg-panel p-4">
          <p role="alert" className="text-sm text-error">{loadError}</p>
          <button type="button" className={secondaryButton} onClick={retryTraining}>Try again</button>
        </div>
      ) : !training ? <div role="status" className="grid min-h-0 min-w-0 place-items-center rounded-xl border border-line bg-panel p-4 text-center text-sm text-muted">Loading topic and chat history…</div> : (
        <section aria-label="Atlas" className={styles.chat}>
          <div className={styles.mentorBar}>
            <div className="grid grid-cols-2 items-stretch gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
              <span className="mr-1 hidden text-xs font-medium text-muted sm:inline">Try asking</span>
              {suggestedPrompts.map((prompt) => (
                <button key={prompt} type="button" onClick={() => void sendMessage(prompt)} disabled={sending} className={styles.prompt}>{prompt}</button>
              ))}
            </div>
          </div>
          <div ref={thread} role="log" aria-label="Training chat" className={styles.thread}>
            {!training.messages.length && !sending && (
              <div className={styles.empty}>
                <span className={styles.emptyIcon}><MessageCircle size={20} aria-hidden="true" /></span>
                <h2 className="mt-3 font-semibold">What would you like to work on?</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">Ask a question about {training.topic.name}, request a practical example, or use one of the suggestions above to begin.</p>
              </div>
            )}
            {training.messages.map((message) => <TrainingMessageBubble key={message.id} message={message} avatar={avatar} />)}
            {sending && <p role="status" className="text-sm text-muted">Atlas is responding…</p>}
            {sendError && <div className="space-y-2">
              <p role="alert" className="text-sm text-error">{sendError}</p>
              {pending.current && pending.current.question !== draft.trim() &&
                <button type="button" className={secondaryButton} onClick={() => void sendMessage(pending.current?.question ?? "")}>Retry question</button>}
            </div>}
          </div>
          <form onSubmit={submit} className={styles.composer}>
            <div className="flex items-end gap-2 sm:gap-3">
              <label className="min-w-0 flex-1">
                <span className="sr-only">Message Atlas</span>
                <textarea rows={1} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask Atlas…"
                  className={styles.textarea} aria-describedby="atlas-composer-help"
                  onKeyDown={handleComposerKey} />
              </label>
              <button type="submit" aria-label="Send message" className={`${primaryButton} ${styles.sendButton}`} disabled={!draft.trim() || sending}><Send size={16} aria-hidden="true" /> <span className="hidden sm:inline">Send</span></button>
            </div>
            <p id="atlas-composer-help" className="px-1 text-[11px] text-muted">Enter to send · Shift + Enter for a new line</p>
          </form>
        </section>
      )}
    </main>
  );
}
