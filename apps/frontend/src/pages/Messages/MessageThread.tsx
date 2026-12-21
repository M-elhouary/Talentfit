import { ArrowLeft, MessageSquareText, Send } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link } from "react-router";
import { canvasField, secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, requestErrorMessage } from "../../services/apiClient";
import { talentMessaging, type ChatMessage as Message, type Conversation } from "../../services/messagesApi";
import { displayTime, ParticipantAvatar } from "./messageDisplay";
import { messageStyles as styles } from "./messageStyles";

// Combines messages by ID and sorts them by time.
function mergeMessages(previous: Message[], incoming: Message[]) {
  const messages = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) messages.set(message.id, message);
  return [...messages.values()].sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id));
}

// Displays message history, live updates and the message composer.
export default function MessageThread({ conversation, update, liveMessages, lastReadAt, onSent, onRead, onPeerRead, onBack, autoFocusComposer }: {
  conversation: Conversation;
  update: number;
  liveMessages: EventTarget;
  lastReadAt?: string;
  onSent: (id: string, message: Message) => void;
  onRead: (id: string) => void;
  onPeerRead: (id: string, readAt: string | null) => void;
  onBack: () => void;
  autoFocusComposer?: boolean;
}) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [accessLost, setAccessLost] = useState(false);
  const initializedHistory = useRef(false);
  const olderRequest = useRef<AbortController | null>(null);
  const history = useRef<HTMLDivElement>(null);
  const composer = useRef<HTMLInputElement>(null);
  const isReady = messages !== null;
  useEffect(() => {
    if(autoFocusComposer && isReady)
    {
      composer.current?.focus({
        preventScroll: true
      });
    }
  }, [autoFocusComposer, isReady]);
  const latestIncomingId = messages?.filter((message) => !message.sent).at(-1)?.id;
  const latestSentId = messages?.filter((message) => message.sent).at(-1)?.id;
  const latestMessageId = messages?.at(-1)?.id;

  useEffect(() => {
    // Adds an incoming live message to the current conversation.
    const receive = (event: Event) => {
      const message = (event as CustomEvent<Message>).detail;
      setMessages((previous) => mergeMessages(previous ?? [], [message]));
    };
    liveMessages.addEventListener(conversation.id, receive);
    return () => liveMessages.removeEventListener(conversation.id, receive);
  }, [conversation.id, liveMessages]);

  useEffect(() => {
    const controller = new AbortController();
    talentMessaging.history(conversation.id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setAccessLost(false);
      setMessages((previous) => mergeMessages(previous ?? [], result.messages));
      onPeerRead(conversation.id, result.peerReadAt);
      if (!initializedHistory.current) {
        setNextCursor(result.nextCursor);
        initializedHistory.current = true;
      }
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 404) {
        olderRequest.current?.abort();
        initializedHistory.current = false;
        setMessages(null);
        setLoadingOlder(false);
        setAccessLost(true);
      }
      setError(requestErrorMessage(err));
    });
    return () => controller.abort();
  }, [conversation.id, attempt, update, onPeerRead]);

  useEffect(() => () => olderRequest.current?.abort(), []);

  useEffect(() => {
    if (!latestIncomingId || !conversation.unread) return;
    let cancelled = false;
    let marking = false;
    // Marks a visible conversation as read through the API.
    async function markVisibleThreadRead() {
      if (marking || document.visibilityState !== "visible") return;
      marking = true;
      try {
        await talentMessaging.markRead(conversation.id);
        if (!cancelled) onRead(conversation.id);
      } catch {
        marking = false;
      }
    }
    void markVisibleThreadRead();
    document.addEventListener("visibilitychange", markVisibleThreadRead);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", markVisibleThreadRead);
    };
  }, [latestIncomingId, conversation.id, conversation.unread, onRead]);

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [latestMessageId]);

  // Loads older messages using the previous page cursor.
  async function loadOlder() {
    if (!nextCursor || olderRequest.current) return;
    const controller = new AbortController();
    olderRequest.current = controller;
    setLoadingOlder(true);
    setError("");
    try {
      const result = await talentMessaging.history(conversation.id, controller.signal, nextCursor);
      if (controller.signal.aborted) return;
      setMessages((previous) => mergeMessages(previous ?? [], result.messages));
      onPeerRead(conversation.id, result.peerReadAt);
      setNextCursor(result.nextCursor);
    } catch (err) {
      if (!controller.signal.aborted) setError(requestErrorMessage(err));
    } finally {
      olderRequest.current = null;
      if (!controller.signal.aborted) setLoadingOlder(false);
    }
  }

  // Sends the draft message and updates the conversation.
  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || sending || !messages) return;
    composer.current?.focus({ preventScroll: true });
    setSending(true);
    setError("");
    try {
      const message = await talentMessaging.send(conversation.id, draft.trim());
      setMessages((previous) => mergeMessages(previous ?? [], [message]));
      onSent(conversation.id, message);
      setDraft("");
    } catch (err) {
      setError(requestErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  // Retries loading the message history.
  function retryHistory() {
    setError("");
    setAttempt((value) => value + 1);
  }

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-panel px-3 py-2.5 sm:gap-3 sm:px-5">
        <button type="button" onClick={onBack} aria-label="Back to inbox"
          className="grid size-9 shrink-0 place-items-center rounded-lg text-muted hover:bg-inset hover:text-ink focus-visible:outline-2 focus-visible:outline-primary md:hidden">
          <ArrowLeft size={18} aria-hidden="true" />
        </button>
        <Link to={talentRoutes.publicProfile(conversation.participant.id)} state={{ fromTalent: true }}
          className="flex min-w-0 grow items-center gap-3 rounded-lg p-1.5 hover:bg-inset focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary">
          <ParticipantAvatar person={conversation.participant} />
          <div className="min-w-0">
            <h2 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{conversation.participant.name}</h2>
          </div>
        </Link>
        <span className="hidden shrink-0 items-center gap-2 text-xs text-muted sm:inline-flex">
          <MessageSquareText size={14} aria-hidden="true" /> Direct message
        </span>
      </header>
      <div ref={history} role="log" aria-label="Message history" className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto overscroll-contain bg-canvas px-4 py-5 sm:px-6 sm:py-6">
        {messages && nextCursor && <button type="button" className={`${secondaryButton} self-center`} disabled={loadingOlder}
          onClick={() => void loadOlder()}>{loadingOlder ? "Loading…" : "Load older messages"}</button>}
        {!messages && !error && <p role="status" className="text-sm text-muted">Loading conversation…</p>}
        {error && <div role="alert" className="flex items-center gap-2 text-[13px]/[18px] text-error">
          {error}
          {!messages && !accessLost && <button type="button" onClick={retryHistory} className={secondaryButton}>Retry</button>}
        </div>}
        {messages?.length === 0 && (
          <div className="grid grow content-center justify-items-center gap-3 text-center">
            <span className={styles.blankIcon}><MessageSquareText size={19} aria-hidden="true" /></span>
            <div className="space-y-1">
              <p className="font-semibold">Say hello</p>
              <p className="text-sm text-muted">Your conversation with {conversation.participant.name} starts here.</p>
            </div>
          </div>
        )}
        {messages?.map((message) => (
          <div key={message.id} className={`flex max-w-[min(42rem,88%)] flex-col gap-1.5 rounded-xl px-4 py-3 shadow-sm ${message.sent ? "self-end rounded-br-sm bg-primary text-white" : "self-start rounded-bl-sm border border-line bg-panel"}`}>
            <p className="text-sm whitespace-pre-wrap wrap-break-word">{message.text}</p>
            <span className={`font-mono text-xs tabular-nums ${message.sent ? "self-end" : "text-muted"}`}>
              {displayTime(message.time)}
              {message.id === latestSentId && (lastReadAt && message.time <= lastReadAt ? " · Seen" : " · Sent")}
            </span>
          </div>
        ))}
      </div>
      <form onSubmit={sendMessage} className="flex shrink-0 items-center gap-2 border-t border-line bg-panel p-3 sm:p-4">
        <input ref={composer} className={`${canvasField} min-h-11 min-w-0 grow rounded-lg`} aria-label="Write a message" placeholder="Write a message…" maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} disabled={!messages} readOnly={sending} />
        <button type="submit" aria-label="Send message" className="inline-flex min-h-11 shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50" disabled={!draft.trim() || sending || !messages}><span className="hidden sm:inline">Send</span><Send size={15} aria-hidden="true" /></button>
      </form>
    </>
  );
}
