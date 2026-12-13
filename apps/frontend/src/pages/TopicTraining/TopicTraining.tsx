import { Link, useNavigate } from "react-router";
import { ArrowLeft, Check, Send, Sparkles, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { primaryButton, secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTopicTraining, sendTrainingMessage, setTopicUnderstood } from "../../services/api";
import type { TrainingMessage } from "../../services/api";
import { interviewRoleId, localInterviewRoles } from "../InterviewPreparation/interviewTopics";

type Props = {
  topicId: string;
  role: string | null;
  avatar?: string | null;
  localReviewed: boolean;
  onLocalReview: (id: string, understood: boolean) => void;
};
type Training = Awaited<ReturnType<typeof getTopicTraining>>;
const bubble = "flex min-w-0 max-w-xl flex-col gap-2 rounded-md p-4";
const avatarStyle = "grid size-8 shrink-0 place-items-center rounded-full";
const prompts = ["Explain the key concepts", "Give me a practical example", "Quiz me on this topic"];
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

function MessageBubble({ message, avatar }: { message: TrainingMessage; avatar?: string | null }) {
  const fromTalent = message.author === "talent";
  return (
    <div className={`flex items-start gap-2 ${fromTalent ? "justify-end" : ""}`}>
      {!fromTalent && <span className={`${avatarStyle} bg-accent-tint text-on-accent-tint`}><Sparkles size={16} aria-hidden="true" /></span>}
      <div className={`${bubble} ${fromTalent ? "bg-primary text-white" : "border border-line bg-inset dark:bg-track"}`}>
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
    <main className="flex min-w-0 flex-col gap-6 px-4 py-8 sm:px-6 md:min-h-[calc(100dvh-73px)]" tabIndex={-1}>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1">
          <Link to={back} className="inline-flex items-center gap-1 text-xs font-medium text-muted hover:text-ink">
            <ArrowLeft size={14} aria-hidden="true" /> Back to Interview Preparation
          </Link>
          <h1 className="text-subhead">{topic?.topic.name ?? "Topic Training"}</h1>
          {topic && <p className="text-sm text-muted">{topic.roleName} · {topic.topic.description}</p>}
        </div>
        {topic && <button type="button" disabled={saving} aria-pressed={understood} onClick={() => void toggleUnderstood()} className={secondaryButton}>
          <Check size={16} aria-hidden="true" /> {understood ? "Mark as not understood" : "Mark as understood"}
        </button>}
      </div>
      {statusError && <p role="alert" className="text-sm text-error">{statusError}</p>}
      {mentorUnavailable && topic ? (
        <section aria-label="AI Mentor" className="space-y-3 rounded-md border border-line bg-panel p-4">
          <h2 className="font-semibold">AI Mentor</h2>
          <p className="text-sm text-muted">AI Mentor is unavailable. Reviewed topics are saved on this device.</p>
          {topic.topic.hasQuiz && <Link className={secondaryButton} to={`${talentRoutes.interview}?topic=${encodeURIComponent(topicId)}`}>Practice Quiz</Link>}
        </section>
      ) : loadError ? (
        <div className="space-y-2">
          <p role="alert" className="text-sm text-error">{loadError}</p>
          <button type="button" className={secondaryButton} onClick={retryTraining}>Try again</button>
        </div>
      ) : !training ? <p role="status" className="text-sm text-muted">Loading topic and chat history…</p> : (
        <section aria-label="AI Mentor" className="flex min-h-0 grow flex-col overflow-hidden rounded-md border border-line bg-panel">
          <div className="flex flex-wrap items-center gap-2 border-b border-line bg-inset px-4 py-3">
            <span className="inline-flex items-center gap-1 text-sm font-medium"><Sparkles size={14} aria-hidden="true" /> AI Mentor</span>
            {prompts.map((prompt) => (
              <button key={prompt} type="button" onClick={() => void sendMessage(prompt)} disabled={sending}
                className="rounded-full border border-outline bg-panel px-2 py-1 text-xs hover:border-primary disabled:opacity-50">{prompt}</button>
            ))}
          </div>
          <div ref={thread} role="log" aria-label="Training chat" className="flex min-h-60 max-h-[540px] grow flex-col gap-5 overflow-y-auto p-4 sm:p-6">
            {!training.messages.length && !sending && <p className="text-sm text-muted">Ask a question about {training.topic.name} to get started.</p>}
            {training.messages.map((message) => <MessageBubble key={message.id} message={message} avatar={avatar} />)}
            {sending && <p role="status" className="text-sm text-muted">AI Mentor is responding…</p>}
            {sendError && <div className="space-y-2">
              <p role="alert" className="text-sm text-error">{sendError}</p>
              {pending.current && pending.current.question !== draft.trim() &&
                <button type="button" className={secondaryButton} onClick={() => void sendMessage(pending.current?.question ?? "")}>Retry question</button>}
            </div>}
          </div>
          <form onSubmit={submit} className="mt-auto flex items-end gap-2 border-t border-line p-4">
            <label className="min-w-0 flex-1">
              <span className="sr-only">Message AI Mentor</span>
              <textarea rows={2} maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder="Ask a question about this topic…"
                className="w-full resize-none rounded-md border border-outline bg-canvas px-3 py-2 text-sm text-ink focus:border-primary focus:outline-none"
                onKeyDown={handleComposerKey} />
            </label>
            <button type="submit" className={primaryButton} disabled={!draft.trim() || sending}><Send size={16} aria-hidden="true" /> Send</button>
          </form>
        </section>
      )}
    </main>
  );
}
