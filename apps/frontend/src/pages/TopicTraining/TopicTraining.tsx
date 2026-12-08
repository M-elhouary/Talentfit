import { Link, useNavigate } from "react-router";
import { ArrowLeft, Check, CircleCheck, Send, Sparkles, UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTalentDashboard } from "../../services/api";

export type TrainingMessage = {
  id: string;
  author: "talent" | "mentor";
  text: string;
  time: string;
  feedback?: string;
};

export type Mentor = {
  load: (topicId: string, signal: AbortSignal) => Promise<TrainingMessage[]>;
  send: (topicId: string, message: string) => Promise<TrainingMessage[]>;
};

type Props = {
  topicId: string;
  role: string | null;
  understood: boolean;
  onToggleUnderstood: () => void;
  mentor?: Mentor;
  previewTitle?: string;
  previewAvatar?: string;
};

export default function TopicTraining({ topicId, role, understood, onToggleUnderstood, mentor, previewTitle, previewAvatar }: Props) {
  const navigate = useNavigate();
  const [title, setTitle] = useState(previewTitle ?? "");
  const [topicError, setTopicError] = useState("");
  const [messages, setMessages] = useState<TrainingMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [loading, setLoading] = useState(Boolean(mentor));
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const thread = useRef<HTMLDivElement>(null);
  const prompts = role === "DevOps" ? ["Blue-green vs canary", "Rollback scenario", "Quiz me on caching"] : [
    "Explain the key concepts", "Give me an example", "Quiz me on this topic",
  ];

  useEffect(() => {
    if (previewTitle) return;
    const controller = new AbortController();
    getTalentDashboard(controller.signal).then(({ topics }) => {
      if (controller.signal.aborted) return;
      const topic = topics.find(({ id }) => id === topicId);
      if (topic) setTitle(topic.name);
      else setTopicError("This topic is unavailable.");
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setTopicError(authErrorMessage(err));
    });
    return () => controller.abort();
  }, [topicId, previewTitle, navigate]);

  useEffect(() => {
    if (!mentor) return;
    const controller = new AbortController();
    mentor.load(topicId, controller.signal).then((history) => {
      if (!controller.signal.aborted) setMessages(history);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(authErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted) setLoading(false);
    });
    return () => controller.abort();
  }, [mentor, topicId, retry]);

  useEffect(() => {
    if (thread.current) thread.current.scrollTop = thread.current.scrollHeight;
  }, [messages, sending, error]);

  async function sendMessage(text: string) {
    const message = text.trim();
    if (!message || !title || loading || sending) return;
    if (!mentor) {
      setError("AI Mentor is unavailable. Your message was not sent.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const confirmedMessages = await mentor.send(topicId, message);
      setMessages((previous) => [...previous, ...confirmedMessages]);
      setDraft((previous) => previous.trim() === message ? "" : previous);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void sendMessage(draft);
  }

  return (
    <main className="stitch-page md:min-h-[calc(100dvh-57px)]" tabIndex={-1}>
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <Link to={role ? `${talentRoutes.interview}?role=${encodeURIComponent(role)}` : talentRoutes.interview} className="inline-flex items-center gap-1 self-start text-stitch-label text-muted hover:text-ink"><ArrowLeft size={14} /> Back to Interview Preparation</Link>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-stitch-subheading">Topic Training{title && `: ${title}`}</h1>
            {role && <span className="stitch-step">{role}</span>}
            <span className="inline-flex items-center gap-1 rounded-full bg-accent-tint px-2 py-0.5 text-stitch-label-sm text-on-accent-tint"><Sparkles size={12} /> AI Mentor</span>
          </div>
        </div>
        <button type="button" disabled={!title} aria-pressed={understood} onClick={onToggleUnderstood}
          className={`stitch-button gap-1 ${understood ? "border border-success bg-success-tint text-on-success-tint" : "stitch-secondary"}`}>
          <Check size={16} /> {understood ? "Understood" : "Mark as understood"}
        </button>
      </div>

      <section className="flex min-h-0 grow flex-col overflow-hidden rounded-md border border-line bg-panel">
        <div className="flex flex-wrap items-center gap-2 border-b border-line bg-inset px-6 py-2">
          <span className="text-stitch-label text-muted">Quick prompts:</span>
          {prompts.map((prompt) => (
            <button key={prompt} type="button" onClick={() => sendMessage(prompt)} disabled={!title || loading || sending}
              className="cursor-pointer rounded-full border border-outline bg-panel px-2 py-1 text-stitch-label hover:border-primary disabled:cursor-not-allowed disabled:opacity-50">{prompt}</button>
          ))}
        </div>
        <div ref={thread} role="log" aria-label="Training chat" className="flex min-h-[420px] max-h-[540px] grow flex-col gap-6 overflow-y-auto p-6">
          {topicError && <p role="alert" className="text-sm text-error">{topicError}</p>}
          {!title && !topicError && <p role="status" className="text-sm text-muted">Loading topic…</p>}
          {title && !mentor && <p className="text-sm text-muted">AI Mentor and chat history are unavailable.</p>}
          {loading && <p role="status" className="text-sm text-muted">Loading chat history…</p>}
          {messages.map((message) => {
            const fromTalent = message.author === "talent";
            return <div key={message.id} className={`flex items-start gap-2 ${fromTalent ? "justify-end" : ""}`}>
              {!fromTalent && <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-tint text-on-accent-tint"><Sparkles size={16} /></span>}
              <div className={`flex min-w-0 max-w-xl flex-col rounded-md p-4 ${fromTalent ? "gap-1 bg-primary text-white" : "gap-2 border border-line bg-inset dark:bg-track"}`}>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-stitch-label-sm">{fromTalent ? "You" : "AI Mentor"}</span>
                  <span className={`font-mono text-xs tabular-nums ${fromTalent ? "" : "text-muted"}`}>{message.time}</span>
                </div>
                {message.feedback && <span className="flex items-center gap-1 self-start rounded-md bg-success-tint px-2 py-1 text-stitch-label-sm text-on-success-tint"><CircleCheck size={14} />{message.feedback}</span>}
                {message.text.split("```").map((part, index) => index % 2 === 1 ? (
                  <pre key={index} className="overflow-x-auto rounded-md border border-line bg-canvas p-2 font-mono text-xs text-ink"><code>{part.replace(/^\w*\r?\n/, "").trimEnd()}</code></pre>
                ) : part.trim() && <p key={index} className="text-pretty text-sm whitespace-pre-wrap wrap-break-word">{part.trim()}</p>)}
              </div>
              {fromTalent && (previewAvatar ? <img src={previewAvatar} alt="" className="size-8 shrink-0 rounded-full border border-outline object-cover" /> : <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-outline bg-panel text-muted"><UserRound size={16} /></span>)}
            </div>;
          })}
          {sending && <p role="status" className="text-sm text-muted">AI Mentor is responding…</p>}
          {error && <div className="flex items-center gap-3">
            <p role="alert" className="text-sm text-error">{error}</p>
            {mentor && !messages.length && <button type="button" className="stitch-button stitch-secondary" onClick={() => { setError(""); setLoading(true); setRetry(retry + 1); }}>Reload history</button>}
          </div>}
        </div>
        <form onSubmit={submit} className="mt-auto flex items-end gap-2 border-t border-line p-4">
          <label className="flex min-w-0 flex-1 flex-col">
            <span className="sr-only">Message AI Mentor</span>
            <textarea rows={2} value={draft} onChange={(event) => setDraft(event.target.value)} placeholder={title ? `Reply to AI Mentor or ask a question about ${title}...` : "Reply to AI Mentor..."} disabled={!title}
              className="stitch-field resize-none"
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                  event.preventDefault();
                  event.currentTarget.form?.requestSubmit();
                }
              }} />
          </label>
          <button type="submit" className="stitch-button stitch-primary h-10 gap-1" disabled={!draft.trim() || !title || loading || sending}><Send size={16} /> Send</button>
        </form>
      </section>
    </main>
  );
}
