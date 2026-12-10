import { Mail, MessageSquare, Paperclip, Search, Send, UserPlus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { authErrorMessage } from "../../services/api";

type Participant = { id: string; name: string; role: string; avatar?: string };
type Conversation = { id: string; participant: Participant; preview: string; time: string; unread: boolean };
type Message = { id: string; text: string; time: string; sent: boolean };

export type Messaging = {
  list: (signal: AbortSignal) => Promise<Conversation[]>;
  history: (id: string, signal: AbortSignal) => Promise<Message[]>;
  send: (id: string, text: string) => Promise<Message>;
  find: (query: string, signal: AbortSignal) => Promise<Participant[]>;
  start: (participantId: string) => Promise<Conversation>;
  markRead?: (id: string) => Promise<void>;
  attach?: (id: string, file: File) => Promise<Message>;
};

function Initials({ person, active = false, compact = false }: { person: Participant; active?: boolean; compact?: boolean }) {
  return <span className={`grid ${compact ? "size-8" : "size-9"} shrink-0 place-items-center overflow-hidden rounded-full text-xs font-medium tracking-[0.1px] ${active ? "bg-primary text-white" : "bg-track"}`}>
    {person.avatar ? <img alt="" src={person.avatar} className="size-full object-cover" /> : person.name.split(/\s+/).slice(0, 2).map((part) => part[0] ?? "").join("").toUpperCase()}
  </span>;
}

function MessageThread({ conversation, messaging, onSent, onRead }: {
  conversation: Conversation;
  messaging: Messaging;
  onSent: (id: string, message: Message) => void;
  onRead: (id: string) => void;
}) {
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const history = useRef<HTMLDivElement>(null);
  const loaded = messages !== null;

  useEffect(() => {
    const controller = new AbortController();
    messaging.history(conversation.id, controller.signal).then((result) => {
      if (!controller.signal.aborted) setMessages(result);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setError(authErrorMessage(err));
    });
    return () => controller.abort();
  }, [conversation.id, messaging, attempt]);

  useEffect(() => {
    if (!loaded || !conversation.unread || !messaging.markRead) return;
    let cancelled = false;
    messaging.markRead(conversation.id).then(() => {
      if (!cancelled) onRead(conversation.id);
    }).catch(() => {
      // An unread indicator stays visible until the server confirms it was read.
    });
    return () => { cancelled = true; };
  }, [loaded, conversation.id, conversation.unread, messaging, onRead]);

  useEffect(() => {
    if (history.current) history.current.scrollTop = history.current.scrollHeight;
  }, [messages]);

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft.trim() || sending || !messages) return;
    setSending(true);
    setError("");
    try {
      const message = await messaging.send(conversation.id, draft.trim());
      setMessages((previous) => [...(previous ?? []), message]);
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
      setMessages((previous) => [...(previous ?? []), message]);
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
        {!messages && !error && <p role="status" className="text-sm text-muted">Loading conversation…</p>}
        {error && <div role="alert" className="flex items-center gap-2 text-[13px]/[18px] text-error">
          {error}
          {!messages && <button type="button" onClick={() => { setError(""); setAttempt(attempt + 1); }} className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track text-ink">Retry</button>}
        </div>}
        {messages?.length === 0 && <p className="text-sm text-muted">No messages yet.</p>}
        {messages?.map((message) => (
          <div key={message.id} className={`flex max-w-md flex-col gap-1 rounded-md p-4 ${message.sent ? "self-end bg-primary text-white" : "self-start border border-line bg-panel"}`}>
            <p className="text-sm whitespace-pre-wrap wrap-break-word">{message.text}</p>
            <span className={`font-mono text-xs tabular-nums ${message.sent ? "self-end" : "text-muted"}`}>{message.time}</span>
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
        </label> : <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track h-9 px-2" aria-label="Attach file" disabled><Paperclip size={16} /></button>}
        <input className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 min-w-0 grow" aria-label="Write a message" placeholder="Write a message..." value={draft} onChange={(event) => setDraft(event.target.value)} disabled={!messages || sending} />
        <button type="submit" className="inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90 gap-1" disabled={!draft.trim() || sending || !messages}>Send <Send size={14} /></button>
      </form>
    </>
  );
}

export default function Messages({ messaging, initialConversationId }: { messaging?: Messaging; initialConversationId?: string }) {
  const [params, setParams] = useSearchParams();
  const [conversations, setConversations] = useState<Conversation[] | null>(messaging ? null : []);
  const [query, setQuery] = useState("");
  const [findQuery, setFindQuery] = useState("");
  const [people, setPeople] = useState<Participant[]>([]);
  const [finding, setFinding] = useState(false);
  const [starting, setStarting] = useState(false);
  const [findError, setFindError] = useState("");
  const [listError, setListError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [findOpen, setFindOpen] = useState(false);
  const findDialog = useRef<HTMLDialogElement>(null);
  const participantId = params.get("participant");
  const requestedId = params.get("conversation") ?? initialConversationId;
  const active = conversations?.find((item) => requestedId ? item.id === requestedId : item.participant.id === participantId);
  const filtered = conversations?.filter(({ participant, preview }) => `${participant.name} ${preview}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (!messaging) return;
    const controller = new AbortController();
    messaging.list(controller.signal).then((result) => {
      if (!controller.signal.aborted) setConversations(result);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setListError(authErrorMessage(err));
    });
    return () => controller.abort();
  }, [messaging, attempt]);

  useEffect(() => {
    if (!messaging || !findOpen) return;
    const controller = new AbortController();
    setFinding(true);
    setFindError("");
    messaging.find(findQuery.trim(), controller.signal).then((result) => {
      if (!controller.signal.aborted) setPeople(result);
    }).catch((err: unknown) => {
      if (!controller.signal.aborted) setFindError(authErrorMessage(err));
    }).finally(() => {
      if (!controller.signal.aborted) setFinding(false);
    });
    return () => controller.abort();
  }, [findQuery, findOpen, messaging]);

  const markConversationRead = useCallback((id: string) => {
    setConversations((items) => items?.map((item) => item.id === id ? { ...item, unread: false } : item) ?? null);
  }, []);

  function selectConversation(id: string) {
    setParams({ conversation: id });
  }

  async function startConversation(id: string) {
    if (!messaging || starting) return;
    setStarting(true);
    setFindError("");
    try {
      const existing = conversations?.find(({ participant }) => participant.id === id);
      const conversation = existing ?? await messaging.start(id);
      setConversations((items) => items?.some((item) => item.id === conversation.id) ? items : [conversation, ...(items ?? [])]);
      selectConversation(conversation.id);
      findDialog.current?.close();
    } catch (err) {
      setFindError(authErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  return (
    <main className="flex flex-col p-4 md:h-[calc(100dvh-73px)] md:min-h-[480px] md:p-6" tabIndex={-1} aria-label="Messages">
      <div className="grid min-h-0 grow overflow-hidden rounded-md border border-line bg-panel md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <aside aria-label="Conversations" className="flex min-h-0 min-w-0 flex-col border-b border-line md:border-r md:border-b-0">
          <div className="flex shrink-0 items-center gap-2 border-b border-line p-4">
            <label className="relative flex min-w-0 grow items-center">
              <Search size={16} className="pointer-events-none absolute left-3 text-muted" />
              <input aria-label="Search conversations" type="search" className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 pl-9" placeholder="Search conversations..." value={query} onChange={(event) => setQuery(event.target.value)} />
            </label>
            <button type="button" aria-label="Find users" title="Find users" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track h-9 px-2" onClick={() => {
              setFindQuery(""); setPeople([]); setFindError(""); setFindOpen(true); findDialog.current?.showModal();
            }}><UserPlus size={16} /></button>
          </div>
          {listError ? <div role="alert" className="space-y-2 p-4 text-sm text-error">{listError}
            <button type="button" onClick={() => { setListError(""); setAttempt(attempt + 1); }} className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track text-ink">Retry</button>
          </div> : !conversations ? <p role="status" className="p-4 text-sm text-muted">Loading conversations…</p> : filtered?.length ? (
            <div className="max-h-64 divide-y divide-line overflow-y-auto md:max-h-none">
              {filtered.map((item) => (
                <button type="button" key={item.id} aria-pressed={active?.id === item.id} onClick={() => selectConversation(item.id)} className={`flex w-full cursor-pointer items-start gap-2 p-4 text-left hover:bg-inset dark:hover:bg-track ${active?.id === item.id ? "bg-primary-tint/40 dark:bg-primary/15" : ""}`}>
                  <Initials person={item.participant} active={active?.id === item.id} />
                  <div className="min-w-0 grow">
                    <div className="flex items-center justify-between gap-1"><span className="truncate text-[15px]/[22px] font-semibold tracking-[-0.1px]">{item.participant.name}</span><span className="shrink-0 font-mono text-xs text-muted">{item.time}</span></div>
                    <div className="mt-0.5 flex items-center justify-between gap-1"><p className="truncate text-[13px]/[18px] text-muted">{item.preview}</p>{item.unread && <span aria-label="Unread message" className="size-2 shrink-0 rounded-full bg-primary" />}</div>
                  </div>
                </button>
              ))}
            </div>
          ) : <div className="grid grow content-center justify-items-center gap-2 p-6 text-center">
            <Mail size={24} className="text-muted" /><h1 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{query && conversations.length ? "No matching conversations" : "No messages yet"}</h1>
            <p className="text-[13px]/[18px] text-muted">{messaging ? "Messages from hiring teams will appear here." : "Messaging is unavailable."}</p>
          </div>}
        </aside>
        <section aria-label="Conversation" className="flex min-h-64 min-w-0 flex-col bg-canvas md:min-h-0">
          {active && messaging ? <MessageThread key={active.id} conversation={active} messaging={messaging}
            onRead={markConversationRead}
            onSent={(id, message) => setConversations((items) => items?.map((item) => item.id === id ? { ...item, preview: message.text, time: message.time } : item) ?? null)} /> : (
            <div className="grid grow content-center justify-items-center gap-2 p-8 text-center">
              <span className="grid size-10 place-items-center rounded-full bg-inset text-muted"><MessageSquare size={20} /></span>
              <h2 className="text-title">Select a conversation</h2>
              <p className="max-w-sm text-sm text-muted">{participantId && !messaging ? "Conversations with this Talent user are unavailable." : "Choose a company thread to read your message history or reply."}</p>
              {participantId && messaging && conversations && <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90" onClick={() => startConversation(participantId)} disabled={starting}>Start conversation</button>}
              {findError && !findOpen && <p role="alert" className="text-[13px]/[18px] text-error">{findError}</p>}
            </div>
          )}
        </section>
      </div>
      <dialog ref={findDialog} className="m-auto w-full max-w-md rounded-md border border-outline bg-panel p-6 text-ink backdrop:bg-slate-900/60" aria-labelledby="find-users-title" onClose={() => setFindOpen(false)}>
        <div className="mb-4 flex items-start justify-between gap-4">
          <div><h2 id="find-users-title" className="text-title">Find users</h2><p className="text-[13px]/[18px] text-muted">Search engineers and hiring contacts to start a conversation.</p></div>
          <button type="button" aria-label="Close" onClick={() => findDialog.current?.close()} className="cursor-pointer p-1 text-muted hover:text-ink"><X size={16} /></button>
        </div>
        <input aria-label="Search users" type="search" className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" placeholder="Search by name or company..." value={findQuery} onChange={(event) => setFindQuery(event.target.value)} />
        {!messaging ? <p className="mt-4 text-[13px]/[18px] text-muted">User search is unavailable.</p> : finding ? <p role="status" className="mt-4 text-[13px]/[18px] text-muted">Searching…</p> : findError ? <p role="alert" className="mt-4 text-[13px]/[18px] text-error">{findError}</p> : people.length ? (
          <ul className="mt-4 max-h-64 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {people.map((person) => <li key={person.id} className="flex items-center gap-2 px-4 py-2">
              <Initials person={person} /><div className="min-w-0 grow"><p className="truncate text-[15px]/[22px] font-semibold tracking-[-0.1px]">{person.name}</p><p className="truncate text-[13px]/[18px] text-muted">{person.role}</p></div>
              <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90 px-2 py-1 text-xs font-medium tracking-[0.1px]" disabled={starting} onClick={() => startConversation(person.id)}>Message</button>
            </li>)}
          </ul>
        ) : <p className="mt-4 text-[13px]/[18px] text-muted">No matching users found.</p>}
      </dialog>
    </main>
  );
}
