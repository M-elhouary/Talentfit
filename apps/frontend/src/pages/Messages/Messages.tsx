import { Mail, MessageSquare, Paperclip, Search, Send, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { ApiRequestError, authErrorMessage, talentMessaging, type ChatMessage as Message, type Conversation } from "../../services/api";
import { secondaryButton } from "../../assets/components/ui";
import FriendsPanel from "./FriendsPanel";

type Participant = Conversation["participant"];
export type Messaging = typeof talentMessaging & {
  attach?: (id: string, file: File) => Promise<Message>;
};

function mergeMessages(previous: Message[], incoming: Message[]) {
  const messages = new Map(previous.map((message) => [message.id, message]));
  for (const message of incoming) messages.set(message.id, message);
  return [...messages.values()].sort((a, b) => a.time.localeCompare(b.time) || a.id.localeCompare(b.id));
}

function displayTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function Initials({ person, active = false, compact = false }: { person: Participant; active?: boolean; compact?: boolean }) {
  return <span className={`grid ${compact ? "size-8" : "size-9"} shrink-0 place-items-center overflow-hidden rounded-full text-xs font-medium tracking-[0.1px] ${active ? "bg-primary text-white" : "bg-track"}`}>
    {person.avatar ? <img alt="" src={person.avatar} className="size-full object-cover" /> : person.name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase()}
  </span>;
}

function MessageThread({ conversation, messaging, update, liveMessages, lastReadAt, onSent, onRead }: {
  conversation: Conversation;
  messaging: Messaging;
  update: number;
  liveMessages: EventTarget;
  lastReadAt?: string;
  onSent: (id: string, message: Message) => void;
  onRead: (id: string) => void;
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
  const loaded = messages !== null;
  const latestIncomingId = messages?.filter((message) => !message.sent).at(-1)?.id;
  const latestSentId = messages?.filter((message) => message.sent).at(-1)?.id;
  const latestMessageId = messages?.at(-1)?.id;

  useEffect(() => {
    const receive = (event: Event) => {
      const message = (event as CustomEvent<Message>).detail;
      setMessages((previous) => mergeMessages(previous ?? [], [message]));
    };
    liveMessages.addEventListener(conversation.id, receive);
    return () => liveMessages.removeEventListener(conversation.id, receive);
  }, [conversation.id, liveMessages]);

  useEffect(() => {
    const controller = new AbortController();
    messaging.history(conversation.id, controller.signal).then((result) => {
      if (controller.signal.aborted) return;
      setAccessLost(false);
      setMessages((previous) => mergeMessages(previous ?? [], result.messages));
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
      setError(authErrorMessage(err));
    });
    return () => controller.abort();
  }, [conversation.id, messaging, attempt, update]);

  useEffect(() => () => olderRequest.current?.abort(), []);

  useEffect(() => {
    if (!latestIncomingId || !conversation.unread) return;
    let cancelled = false;
    let marking = false;
    async function markVisibleThreadRead() {
      if (marking || document.visibilityState !== "visible") return;
      marking = true;
      try {
        await messaging.markRead(conversation.id);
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
  }, [latestIncomingId, conversation.id, conversation.unread, messaging, onRead]);

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [latestMessageId]);

  async function loadOlder() {
    if (!nextCursor || olderRequest.current) return;
    const controller = new AbortController();
    olderRequest.current = controller;
    setLoadingOlder(true);
    setError("");
    try {
      const result = await messaging.history(conversation.id, controller.signal, nextCursor);
      if (controller.signal.aborted) return;
      setMessages((previous) => mergeMessages(previous ?? [], result.messages));
      setNextCursor(result.nextCursor);
    } catch (err) {
      if (!controller.signal.aborted) setError(authErrorMessage(err));
    } finally {
      olderRequest.current = null;
      if (!controller.signal.aborted) setLoadingOlder(false);
    }
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || sending || !messages) return;
    setSending(true);
    setError("");
    try {
      const message = await messaging.send(conversation.id, draft.trim());
      setMessages((previous) => mergeMessages(previous ?? [], [message]));
      onSent(conversation.id, message);
      setDraft("");
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  async function attach(file: File) {
    if (!messaging.attach || sending || !messages) return;
    setSending(true);
    setError("");
    try {
      const message = await messaging.attach(conversation.id, file);
      setMessages((previous) => mergeMessages(previous ?? [], [message]));
      onSent(conversation.id, message);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setSending(false);
    }
  }

  return (
    <>
      <header className="flex shrink-0 items-center gap-2 border-b border-line bg-panel px-4 py-2">
        <Initials person={conversation.participant} active compact />
        <div><h1 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{conversation.participant.name}</h1><p className="text-[13px]/[18px] text-muted">{conversation.participant.role}</p></div>
      </header>
      <div ref={history} role="log" aria-label="Message history" className="flex min-h-0 grow flex-col gap-4 overflow-y-auto p-6">
        {messages && nextCursor && <button type="button" className={`${secondaryButton} self-center`} disabled={loadingOlder}
          onClick={() => void loadOlder()}>{loadingOlder ? "Loading…" : "Load older messages"}</button>}
        {!messages && !error && <p role="status" className="text-sm text-muted">Loading conversation…</p>}
        {error && <div role="alert" className="flex items-center gap-2 text-[13px]/[18px] text-error">
          {error}
          {!messages && !accessLost && <button type="button" onClick={() => { setError(""); setAttempt(attempt + 1); }} className={secondaryButton}>Retry</button>}
        </div>}
        {messages?.length === 0 && <p className="text-sm text-muted">No messages yet.</p>}
        {messages?.map((message) => (
          <div key={message.id} className={`flex max-w-md flex-col gap-1 rounded-md p-4 ${message.sent ? "self-end bg-primary text-white" : "self-start border border-line bg-panel"}`}>
            <p className="text-sm whitespace-pre-wrap wrap-break-word">{message.text}</p>
            <span className={`font-mono text-xs tabular-nums ${message.sent ? "self-end" : "text-muted"}`}>
              {displayTime(message.time)}
              {message.id === latestSentId && (lastReadAt && message.time <= lastReadAt ? " · Vu" : " · Envoyé")}
            </span>
          </div>
        ))}
      </div>
      <form onSubmit={send} className="flex shrink-0 items-center gap-2 border-t border-line bg-panel p-4">
        {messaging.attach ? <label className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track h-9 px-2" title="Attach file">
          <Paperclip size={16} /><input type="file" className="sr-only" aria-label="Attach file" disabled={sending || !messages} onChange={(event) => {
            const file = event.currentTarget.files?.[0];
            if (file) void attach(file);
            event.currentTarget.value = "";
          }} />
        </label> : null}
        <input className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 min-w-0 grow" aria-label="Write a message" placeholder="Write a message..." maxLength={4000} value={draft} onChange={(event) => setDraft(event.target.value)} disabled={!messages || sending} />
        <button type="submit" className="inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90 gap-1" disabled={!draft.trim() || sending || !messages}>Send <Send size={14} /></button>
      </form>
    </>
  );
}

const sidebarTabs = [
  { id: "conversations", label: "Conversations", Icon: MessageSquare },
  { id: "friends", label: "Friends", Icon: Users },
] as const;

export default function Messages({ userId, messaging = talentMessaging, initialConversationId, friends, friendshipVersion = 0 }: {
  userId: string;
  messaging?: Messaging;
  initialConversationId?: string;
  friends?: readonly Participant[];
  friendshipVersion?: number;
}) {
  const [params, setParams] = useSearchParams();
  const [sidebar, setSidebar] = useState<(typeof sidebarTabs)[number]["id"]>("conversations");
  const [conversations, setConversations] = useState<Conversation[] | null>(null);
  const [query, setQuery] = useState("");
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState("");
  const [listError, setListError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [pagesToLoad, setPagesToLoad] = useState(1);
  const [loadedPages, setLoadedPages] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [socketReady, setSocketReady] = useState(false);
  const [reconnectVersion, setReconnectVersion] = useState(0);
  const [liveMessages] = useState(() => new EventTarget());
  const knownConversations = useRef(new Set<string>());
  const readTimesKey = `talentfit-read-times-${userId}`;
  const [readTimes, setReadTimes] = useState<Record<string, string>>(() => {
    try {
      return JSON.parse(sessionStorage.getItem(readTimesKey) ?? "{}") ?? {};
    } catch {
      return {};
    }
  });
  const participantId = params.get("participant");
  const requestedId = params.get("conversation") ?? initialConversationId;
  const active = conversations?.find((item) => requestedId ? item.id === requestedId : item.participant.id === participantId);
  const filtered = conversations?.filter(({ participant, preview }) => `${participant.name} ${preview}`.toLowerCase().includes(query.trim().toLowerCase()));
  const showFriends = sidebar === "friends";

  useEffect(() => {
    try {
      sessionStorage.setItem(readTimesKey, JSON.stringify(readTimes));
    } catch {
      // Read receipts still work for the current page if storage is unavailable.
    }
  }, [readTimes, readTimesKey]);

  const updatePreview = useCallback((id: string, message: Message) => {
    setConversations((items) => {
      const conversation = items?.find((item) => item.id === id);
      if (!conversation || !items || message.time < conversation.time) return items;
      const updated = { ...conversation, preview: message.text, time: message.time, unread: conversation.unread || !message.sent };
      return [updated, ...items.filter((item) => item.id !== id)];
    });
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    setLoadingList(true);
    async function loadConversations() {
      try {
        const items = new Map<string, Conversation>();
        let cursor: string | null = null;
        let pages = 0;
        do {
          const result = await messaging.list(controller.signal, cursor ?? undefined);
          for (const conversation of result.conversations) items.set(conversation.id, conversation);
          cursor = result.nextCursor;
          pages += 1;
        } while (cursor && (pages < pagesToLoad || (requestedId && !items.has(requestedId))));
        if (controller.signal.aborted) return;
        knownConversations.current = new Set(items.keys());
        setConversations((current) => {
          const previous = new Map(current?.map((conversation) => [conversation.id, conversation]));
          return [...items.values()].map((fetched) => {
            const recent = previous.get(fetched.id);
            return recent && recent.time > fetched.time ? recent : fetched;
          }).sort((a, b) => b.time.localeCompare(a.time));
        });
        setNextCursor(cursor);
        setLoadedPages(pages);
        setListError("");
      } catch (err) {
        if (!controller.signal.aborted) setListError(authErrorMessage(err));
      } finally {
        if (!controller.signal.aborted) setLoadingList(false);
      }
    }
    void loadConversations();
    return () => controller.abort();
  }, [messaging, attempt, friendshipVersion, pagesToLoad, requestedId]);

  useEffect(() => {
    let socket: WebSocket;
    let retry: number | undefined;
    let disposed = false;
    const url = new URL("/api/chat/ws", window.location.href);
    url.protocol = url.protocol === "https:" ? "wss:" : "ws:";

    function connect() {
      socket = new WebSocket(url);
      socket.onopen = () => {
        if (disposed) return;
        setSocketReady(true);
        setReconnectVersion((version) => version + 1);
        setAttempt((version) => version + 1);
      };
      socket.onmessage = (event) => {
        if (disposed || typeof event.data !== "string") return;
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === "message.created") {
            const message = payload.message;
            if (typeof message?.conversationId !== "string" || typeof message.id !== "string" ||
              typeof message.body !== "string" || typeof message.createdAt !== "string" || typeof message.senderId !== "string") return;
            const detail: Message = {
              id: message.id, text: message.body, time: message.createdAt, sent: message.senderId === userId,
            };
            liveMessages.dispatchEvent(new CustomEvent(message.conversationId, { detail }));
            updatePreview(message.conversationId, detail);
            if (!knownConversations.current.has(message.conversationId)) setAttempt((version) => version + 1);
          } else if (payload?.type === "conversation.read" && typeof payload.conversationId === "string" && typeof payload.lastReadAt === "string") {
            const { conversationId, lastReadAt } = payload;
            setReadTimes((times) => lastReadAt > (times[conversationId] ?? "") ? { ...times, [conversationId]: lastReadAt } : times);
          }
        } catch {
          // Ignore malformed events and keep the connection open.
        }
      };
      socket.onclose = () => {
        if (disposed) return;
        setSocketReady(false);
        retry = window.setTimeout(connect, 3000);
      };
    }
    connect();
    return () => {
      disposed = true;
      window.clearTimeout(retry);
      socket.close();
    };
  }, [liveMessages, updatePreview, userId]);

  useEffect(() => {
    if (socketReady) return;
    const interval = window.setInterval(() => {
      setReconnectVersion((version) => version + 1);
      setAttempt((version) => version + 1);
    }, 2500);
    return () => window.clearInterval(interval);
  }, [socketReady]);

  const markConversationRead = useCallback((id: string) => {
    setConversations((items) => items?.map((item) => item.id === id ? { ...item, unread: false } : item) ?? null);
  }, []);

  function selectConversation(id: string) {
    setParams({ conversation: id });
  }

  async function startConversation(id: string) {
    if (starting) return;
    setStarting(true);
    setStartError("");
    try {
      const existing = conversations?.find(({ participant }) => participant.id === id);
      const conversation = existing ?? await messaging.start(id);
      knownConversations.current.add(conversation.id);
      setConversations((items) => items?.some((item) => item.id === conversation.id) ? items : [conversation, ...(items ?? [])]);
      setSidebar("conversations");
      selectConversation(conversation.id);
    } catch (err) {
      setStartError(authErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  return (
    <main className="flex flex-col p-4 md:h-[calc(100dvh-73px)] md:min-h-[480px] md:p-6" tabIndex={-1} aria-label="Messages">
      <div className="grid min-h-0 grow overflow-hidden rounded-md border border-line bg-panel md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside aria-label="Messages sidebar" className="flex min-h-0 min-w-0 flex-col border-b border-line md:border-r md:border-b-0">
          <div role="group" aria-label="Messages view" className="flex flex-wrap gap-1 border-b border-line p-2">
            {sidebarTabs.map(({ id, label, Icon }) => (
              <button key={id} type="button" aria-pressed={sidebar === id} onClick={() => setSidebar(id)}
                className="inline-flex cursor-pointer items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-muted hover:bg-inset focus-visible:outline-2 focus-visible:outline-primary aria-pressed:bg-primary-tint aria-pressed:text-on-primary-tint">
                <Icon size={16} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          {showFriends ? (
            <>
              {startError && <p role="alert" className="px-4 py-3 text-sm text-error">{startError}</p>}
              {friends === undefined ? (
                <FriendsPanel friendshipVersion={friendshipVersion} onMessage={startConversation} messageDisabled={starting} />
              ) : friends.length ? (
                <ul aria-label="Friends" className="max-h-64 divide-y divide-line overflow-y-auto md:max-h-none">
                  {friends.map((friend) => (
                    <li key={friend.id}>
                      <button type="button" aria-label={`Message ${friend.name}`} disabled={starting}
                        onClick={() => void startConversation(friend.id)}
                        className="flex w-full cursor-pointer items-center gap-3 p-4 text-left hover:bg-inset focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50">
                        <Initials person={friend} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{friend.name}</span>
                          {friend.role && <span className="block truncate text-xs text-muted">{friend.role}</span>}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="grid grow content-center justify-items-center gap-2 p-6 text-center">
                  <Users size={24} className="text-muted" aria-hidden="true" />
                  <p className="text-sm text-muted">No friends yet.</p>
                </div>
              )}
            </>
          ) : (
            <>
              <div className="shrink-0 border-b border-line p-4">
                <label className="relative flex items-center">
                  <Search size={16} className="pointer-events-none absolute left-3 text-muted" />
                  <input aria-label="Search conversations" type="search" className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 pl-9" placeholder="Search conversations..." value={query} onChange={(event) => setQuery(event.target.value)} />
                </label>
              </div>
              {listError ? <div role="alert" className="space-y-2 p-4 text-sm text-error">{listError}
                <button type="button" onClick={() => { setListError(""); setAttempt(attempt + 1); }} className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track text-ink">Retry</button>
              </div> : !conversations ? <p role="status" className="p-4 text-sm text-muted">Loading conversations…</p> : filtered?.length ? (
                <div className="max-h-64 divide-y divide-line overflow-y-auto md:max-h-none">
                  {filtered.map((item) => (
                    <button type="button" key={item.id} aria-pressed={active?.id === item.id} onClick={() => selectConversation(item.id)} className={`flex w-full cursor-pointer items-start gap-2 p-4 text-left hover:bg-inset dark:hover:bg-track ${active?.id === item.id ? "bg-primary-tint/40 dark:bg-primary/15" : ""}`}>
                      <Initials person={item.participant} active={active?.id === item.id} />
                      <div className="min-w-0 grow">
                        <div className="flex items-center justify-between gap-1"><span className="truncate text-[15px]/[22px] font-semibold tracking-[-0.1px]">{item.participant.name}</span><span className="shrink-0 font-mono text-xs text-muted">{displayTime(item.time)}</span></div>
                        <div className="mt-0.5 flex items-center justify-between gap-1"><p className="truncate text-[13px]/[18px] text-muted">{item.preview}</p>{item.unread && <span aria-label="Unread message" className="size-2 shrink-0 rounded-full bg-primary" />}</div>
                      </div>
                    </button>
                  ))}
                  {nextCursor && <div className="p-3">
                    <button type="button" className={secondaryButton} disabled={loadingList}
                      onClick={() => setPagesToLoad(loadedPages + 1)}>{loadingList ? "Loading…" : "Load more conversations"}</button>
                  </div>}
                </div>
              ) : <div className="grid grow content-center justify-items-center gap-2 p-6 text-center">
                <Mail size={24} className="text-muted" /><h1 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{query && conversations.length ? "No matching conversations" : "No messages yet"}</h1>
                {!query && <button type="button" className={secondaryButton} onClick={() => setSidebar("friends")}>View friends</button>}
              </div>}
            </>
          )}
        </aside>
        <section aria-label="Conversation" className="flex min-h-64 min-w-0 flex-col bg-canvas md:min-h-0">
          {active ? <MessageThread key={active.id} conversation={active} messaging={messaging} update={reconnectVersion} liveMessages={liveMessages} lastReadAt={readTimes[active.id]}
            onRead={markConversationRead}
            onSent={updatePreview} /> : (
            <div className="grid grow content-center justify-items-center gap-2 p-8 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-inset text-muted"><MessageSquare size={20} /></span>
              <h2 className="text-title">Select a conversation</h2>
              <p className="max-w-sm text-sm text-muted">{requestedId && !loadingList && !listError ? "This conversation is unavailable." : "Open a conversation or start one with a friend."}</p>
              {participantId && <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90" onClick={() => void startConversation(participantId)} disabled={starting}>Start conversation</button>}
              {startError && !showFriends && <p role="alert" className="text-[13px]/[18px] text-error">{startError}</p>}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
