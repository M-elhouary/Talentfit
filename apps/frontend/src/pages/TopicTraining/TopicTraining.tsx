import { Link, useNavigate } from "react-router";
import { ArrowLeft, Check, MessageCircle, Send, Sparkles, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { primaryButton, secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTopicTraining, sendTrainingMessage, setTopicUnderstood } from "../../services/api";
import type { TrainingMessage } from "../../services/api";
import { interviewRoleId, localInterviewRoles } from "../InterviewPreparation/interviewTopics";
import { trainingStyles as styles } from "./trainingStyles";

type Props = {
  topicId: string;
  role: string | null;
  avatar?: string | null;
  localReviewed: boolean;
  onLocalReview: (id: string, understood: boolean) => void;
};
type Training = Awaited<ReturnType<typeof getTopicTraining>>;
const bubble = styles.bubble;
const avatarStyle = "grid size-8 shrink-0 place-items-center rounded-full";
const prompts = [
  "Explain the key concepts",
  "Give me a practical example",
  "Ask me an interview question",
  "Review and give feedback on my answer",
];
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function MessageBubble({ message, avatar }: { message: TrainingMessage; avatar?: string | null }) {
  const fromTalent = message.author === "talent";
  return (
    <div className={`flex items-start gap-2 ${fromTalent ? "justify-end" : ""}`}>
      {!fromTalent && <span className={`${avatarStyle} bg-accent-tint text-on-accent-tint`}><Sparkles size={16} aria-hidden="true" /></span>}
      <div className={`${bubble} ${fromTalent ? styles.talentBubble : styles.mentorBubble}`}>
        <div className="flex items-center justify-between gap-4 text-xs">
          <span className="font-medium">{fromTalent ? "You" : "AI Mentor"}</span>
          <time dateTime={message.time} className="tabular-nums">{timeFormat.format(new Date(message.time))}</time>
        </div>
        {message.grounded === false && <span className="text-xs font-medium text-muted">Unsupported by the knowledge base</span>}
        {message.text.split("```").map((part, index) => {
          const isCode = index % 2 === 1;
          if (isCode) {
            return (
              <pre key={index} className="overflow-x-auto rounded-md border border-line bg-canvas p-2 font-mono text-xs text-ink">
                <code>{part.replace(/^\w*\r?\n/, "").trimEnd()}</code>
              </pre>
            );
          }
          const paragraph = part.trim();
          if (!paragraph) return null;
          return <p key={index} className="text-sm whitespace-pre-wrap wrap-break-word">{paragraph}</p>;
        })}
        {Boolean(message.sources?.length) && (
          <div className="space-y-1 border-t border-line pt-2 text-xs text-muted">
            <p className="font-semibold">Sources</p>
            <ul className="list-inside list-disc">
              {message.sources?.map(({ title, section }) => <li key={JSON.stringify([title, section])}>{title}{section && ` · ${section}`}</li>)}
            </ul>
          </div>
        )}
      </div>
      {fromTalent && (avatar
        ? <img src={avatar} alt="" className={`${avatarStyle} border border-outline object-cover`} />
        : <span className={`${avatarStyle} border border-outline text-muted`}><UserRound size={16} aria-hidden="true" /></span>)}
    </div>
  );
}

function messageId() {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 15) | 64;
  bytes[8] = (bytes[8] & 63) | 128;
  const hex = Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

function getLocalTopic(topicId: string, role: string | null) {
  const roleId = interviewRoleId(role);
  for (const entry of localInterviewRoles) {
    if (roleId && entry.id !== roleId) continue;
    const topic = entry.topics.find(({ id }) => id === topicId);
    if (topic) return { topic, roleId: entry.id, roleName: entry.name };
  }
  return null;
}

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
    getTopicTraining(topicId, interviewRoleId(role), controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setTraining(result);
      setMentorUnavailable(false);
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 404 && getLocalTopic(topicId, role)) {
        setMentorUnavailable(true);
        return;
      }
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(authErrorMessage(err));
    });
    return () => controller.abort();
  }, [topicId, role, retry, navigate]);

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [training?.messages, sending, sendError]);

  async function sendMessage(text: string) {
    const question = text.trim();
    if (!question || !training || sendingNow.current) return;

    if (pending.current?.question !== question) pending.current = { id: messageId(), question };
    const id = pending.current.id;
    sendingNow.current = true;
    setSending(true);
    setSendError("");
    try {
      const { messages } = await sendTrainingMessage(topicId, training.roleId, question, id);
      setTraining((current) => {
        if (!current) return current;
        const newMessages = messages.filter((message) => !current.messages.some(({ id }) => id === message.id));
        return { ...current, messages: [...current.messages, ...newMessages] };
      });
      setDraft((current) => current.trim() === question ? "" : current);
      pending.current = null;
    } catch (err) {
      setSendError(authErrorMessage(err));
    } finally {
      sendingNow.current = false;
      setSending(false);
    }
  }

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
      const { understood } = await setTopicUnderstood(topicId, !training.understood);
      setTraining((current) => current && { ...current, understood });
    } catch (err) {
      setStatusError(authErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }

  function retryTraining() {
    setLoadError("");
    setRetry((value) => value + 1);
  }

  function handleComposerKey(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key !== "Enter" || event.shiftKey || event.nativeEvent.isComposing) return;
    event.preventDefault();
    event.currentTarget.form?.requestSubmit();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  const topic = training ?? (mentorUnavailable ? getLocalTopic(topicId, role) : null);
  const understood = training?.understood ?? localReviewed;
  const backRole = topic?.roleId ?? interviewRoleId(role);
  const back = backRole ? `${talentRoutes.interview}?role=${encodeURIComponent(backRole)}` : talentRoutes.interview;

  return (
    <main className={`${styles.frame} bg-canvas text-ink`} tabIndex={-1}>
      <Link to={back} className={styles.backLink}>
        <ArrowLeft size={14} aria-hidden="true" /> Back to Interview Preparation
      </Link>
      <div className={`${styles.header} flex flex-wrap items-center justify-between gap-4`}>
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className={styles.roleBadge}>{topic?.roleName ?? "AI Mentor training"}</span>
            {understood && <span className="inline-flex items-center gap-1 text-xs font-medium text-success"><Check size={13} aria-hidden="true" /> Reviewed</span>}
          </div>
          <div>
            <p className="mb-1 text-xs font-semibold tracking-wide text-primary uppercase dark:text-blue-300">AI Mentor study &amp; practice</p>
            <h1 className="text-subhead sm:text-headline">{topic?.topic.name ?? "Topic Training"}</h1>
            {topic && <p className="mt-1 max-w-3xl text-sm leading-relaxed text-muted sm:text-base">{topic.topic.description}</p>}
          </div>
        </div>
        {topic && <button type="button" disabled={saving} aria-pressed={understood} onClick={() => void toggleUnderstood()} className={`${secondaryButton} ${styles.understandButton}`}>
          <Check size={16} aria-hidden="true" /> {understood ? "Reviewed (click to clear)" : "Mark as reviewed"}
        </button>}
      </div>
      {statusError && <p role="alert" className="text-sm text-error">{statusError}</p>}
      {mentorUnavailable && topic ? (
        <section aria-label="AI Mentor unavailable" className="grid min-h-72 place-items-center rounded-xl border border-line bg-panel p-6 text-center">
          <div className="max-w-lg space-y-3">
            <span className={styles.emptyIcon}><Sparkles size={20} aria-hidden="true" /></span>
            <h2 className="text-lg font-semibold">AI Mentor backend endpoint unavailable</h2>
            <p className="text-sm leading-relaxed text-muted">
              This session requires <code className="font-mono text-xs">GET/POST /api/v1/interview/topics/{topicId}/training</code> on the backend to load grounded explanations, interview practice prompts, and AI feedback.
              You can still mark this topic as reviewed on this device.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Link className={primaryButton} to={back}>Back to Interview Preparation</Link>
              {topic.topic.hasQuiz && <Link className={secondaryButton} to={`${talentRoutes.interview}?topic=${encodeURIComponent(topicId)}`}>Legacy Practice Quiz</Link>}
            </div>
          </div>
        </section>
      ) : loadError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-error">{loadError}</p>
          <button type="button" className={secondaryButton} onClick={retryTraining}>Try again</button>
        </div>
      ) : !training ? <div role="status" className="grid min-h-72 place-items-center rounded-xl border border-line bg-panel text-sm text-muted">Loading topic and chat history…</div> : (
        <section aria-label="AI Mentor" className={styles.chat}>
          <div className={styles.mentorBar}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className={styles.mentorIdentity}>
                <span className={styles.mentorIcon}><Sparkles size={17} aria-hidden="true" /></span>
                <span><span className="block">AI Mentor</span><span className="mt-0.5 block text-xs font-normal text-muted">Your study partner for {training.topic.name}</span></span>
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-success/20 bg-success-tint px-3 py-1.5 text-xs font-medium text-on-success-tint">
                <span className="size-1.5 rounded-full bg-success" aria-hidden="true" /> Ready to help
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-medium text-muted">Try asking</span>
              {prompts.map((prompt) => (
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
            {training.messages.map((message) => <MessageBubble key={message.id} message={message} avatar={avatar} />)}
            {sending && <p role="status" className="text-sm text-muted">AI Mentor is responding…</p>}
            {sendError && <div className="space-y-2">
              <p role="alert" className="text-sm text-error">{sendError}</p>
              {pending.current && pending.current.question !== draft.trim() &&
                <button type="button" className={secondaryButton} onClick={() => void sendMessage(pending.current?.question ?? "")}>Retry question</button>}
            </div>}
          </div>
          <form onSubmit={submit} className={styles.composer}>
            <label className="min-w-0 flex-1 space-y-1">
              <span className="sr-only">Message AI Mentor</span>
              <textarea rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={`Ask about ${training.topic.name}…`}
                className={styles.textarea}
                onKeyDown={handleComposerKey} />
              <span className="block px-1 text-[11px] text-muted">Enter to send · Shift + Enter for a new line</span>
            </label>
            <button type="submit" className={`${primaryButton} ${styles.sendButton}`} disabled={!draft.trim() || sending}><Send size={16} aria-hidden="true" /> <span className="hidden sm:inline">Send</span></button>
          </form>
        </section>
      )}
    </main>
  );
}
