import { Mail, MessageSquare, Search, UserPlus, Users } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router";
import { requestErrorMessage } from "../../services/apiClient";
import { talentMessaging, type ChatMessage as Message, type Conversation } from "../../services/messagesApi";
import { getPublicTalentProfile } from "../../services/profileApi";
import { primaryFormAction, secondaryButton, secondaryFormAction } from "../../assets/components/ui";
import type { ChatConnection, ChatEvent } from "../../services/useChatConnection";
import FriendsPanel from "./FriendsPanel";
import FriendRequests from "../TalentDirectory/FriendRequests";
import MessageThread from "./MessageThread";
import ConversationRow from "./ConversationRow";
import { ParticipantAvatar, type Messaging, type Participant } from "./messageDisplay";
import { messageStyles as styles } from "./messageStyles";

export type { Messaging } from "./messageDisplay";

const sidebarTabs = [
  { id: "conversations", label: "Chats", Icon: MessageSquare },
  { id: "friends", label: "Friends", Icon: Users },
  { id: "requests", label: "Requests", Icon: UserPlus },
] as const;

export default function Messages({ chat, messaging = talentMessaging, initialConversationId, friends, friendshipVersion = 0, onFriendshipChange }: {
  chat: ChatConnection;
  messaging?: Messaging;
  initialConversationId?: string;
  friends?: readonly Participant[];
  friendshipVersion?: number;
  onFriendshipChange?: () => void;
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
  const [pollVersion, setPollVersion] = useState(0);
  const { events, connected, connectionVersion, onlineUsers, updateUnread } = chat;
  const [liveMessages] = useState(() => new EventTarget());
  const knownConversations = useRef(new Set<string>());
  const [readTimes, setReadTimes] = useState<Record<string, string>>({});
  const [participantAvatars, setParticipantAvatars] = useState<Record<string, string | null>>({});
  const participants = [...(conversations ?? []).map(({ participant }) => participant), ...(friends ?? [])];
  const missingAvatarIds = [...new Set(participants
    .filter(({ id, avatar }) => avatar === undefined && !(id in participantAvatars))
    .map(({ id }) => id))].sort().join(",");

  function participantWithAvatar(person: Participant): Participant {
    return { ...person, avatar: person.avatar === undefined ? participantAvatars[person.id] : person.avatar };
  }

  const displayedConversations = conversations?.map((conversation) => ({
    ...conversation,
    participant: participantWithAvatar(conversation.participant),
  }));
  const participantId = params.get("participant");
  const requestedId = params.get("conversation") ?? initialConversationId;
  const active = displayedConversations?.find((item) => requestedId ? item.id === requestedId : item.participant.id === participantId);
  const search = query.trim().toLowerCase();
  const filtered = displayedConversations?.filter(({ participant, preview }) =>
    `${participant.name} ${preview}`.toLowerCase().includes(search),
  );
  const showFriends = sidebar === "friends";
  const showRequests = sidebar === "requests";

  useEffect(() => {
    if (!missingAvatarIds) return;
    const controller = new AbortController();

    async function loadAvatars() {
      const entries = await Promise.allSettled(missingAvatarIds.split(",").map(async (id) => {
        const profile = await getPublicTalentProfile(id, controller.signal);
        return [id, profile.avatarUrl ?? null] as const;
      }));
      if (controller.signal.aborted) return;
      const loaded = entries.flatMap((entry) => entry.status === "fulfilled" ? [entry.value] : []);
      if (loaded.length > 0) {
        setParticipantAvatars((current) => ({ ...current, ...Object.fromEntries(loaded) }));
      }
    }

    void loadAvatars();
    return () => controller.abort();
  }, [missingAvatarIds, friendshipVersion]);

  const updateReadTime = useCallback((id: string, readAt: string | null) => {
    if (!readAt) return;
    setReadTimes((times) => readAt > (times[id] ?? "") ? { ...times, [id]: readAt } : times);
  }, []);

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
        if (!controller.signal.aborted) setListError(requestErrorMessage(err));
      } finally {
        if (!controller.signal.aborted) setLoadingList(false);
      }
    }
    void loadConversations();
    return () => controller.abort();
  }, [messaging, attempt, friendshipVersion, pagesToLoad, requestedId, connectionVersion, pollVersion]);

  useEffect(() => {
    const receive = (event: Event) => {
      const chatEvent = (event as CustomEvent<ChatEvent>).detail;
      if (chatEvent.type === "read") {
        updateReadTime(chatEvent.conversationId, chatEvent.lastReadAt);
        return;
      }
      const { conversationId, message } = chatEvent;
      liveMessages.dispatchEvent(new CustomEvent(conversationId, { detail: message }));
      updatePreview(conversationId, message);
      if (!knownConversations.current.has(conversationId)) setAttempt((version) => version + 1);
    };
    events.addEventListener("chat", receive);
    return () => events.removeEventListener("chat", receive);
  }, [events, liveMessages, updatePreview, updateReadTime]);

  useEffect(() => {
    if (connected) return;
    const interval = window.setInterval(() => setPollVersion((version) => version + 1), 2500);
    return () => window.clearInterval(interval);
  }, [connected]);

  const markConversationRead = useCallback((id: string) => {
    setConversations((items) => items?.map((item) => item.id === id ? { ...item, unread: false } : item) ?? null);
    updateUnread(id, false);
  }, [updateUnread]);

  function retryConversations() {
    setListError("");
    setAttempt((value) => value + 1);
  }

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
      setStartError(requestErrorMessage(err));
    } finally {
      setStarting(false);
    }
  }

  function returnToInbox() {
    setParams((current) => {
      const next = new URLSearchParams(current);
      next.delete("conversation");
      next.delete("participant");
      return next;
    });
    setSidebar("conversations");
  }

  function renderConversations() {
    if (listError) {
      return (
        <div role="alert" className="space-y-2 p-4 text-sm text-error">
          {listError}
          <button type="button" onClick={retryConversations} className={secondaryFormAction + " text-ink"}>Retry</button>
        </div>
      );
    }

    if (!conversations) return <p role="status" className="p-4 text-sm text-muted">Loading conversations…</p>;

    if (!filtered?.length) {
      return (
        <div className="grid grow content-center justify-items-center gap-2 p-6 text-center">
          <Mail size={24} className="text-muted" />
          <h2 className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">
            {query && conversations.length ? "No matching conversations" : "No messages yet"}
          </h2>
          {!query && <button type="button" className={secondaryButton} onClick={() => setSidebar("friends")}>View friends</button>}
        </div>
      );
    }

    return (
      <div className={styles.list}>
        {filtered.map((item) => (
          <ConversationRow key={item.id} item={item} active={active?.id === item.id}
            online={onlineUsers?.has(item.participant.id)} onSelect={selectConversation} />
        ))}
        {nextCursor && <div className="p-3">
          <button type="button" className={secondaryButton} disabled={loadingList}
            onClick={() => setPagesToLoad(loadedPages + 1)}>{loadingList ? "Loading…" : "Load more conversations"}</button>
        </div>}
      </div>
    );
  }

  return (
    <main className={`${styles.frame} bg-canvas text-ink`} tabIndex={-1} aria-label="Messages">
      <header className={`${styles.hero} flex-wrap items-center justify-between gap-3 ${active ? "hidden md:flex" : "flex"}`}>
        <div className="flex min-w-0 items-center gap-3">
          <span className={styles.heroIcon}><MessageSquare size={19} aria-hidden="true" /></span>
          <div className="min-w-0 space-y-0.5">
            <h1 className="text-title sm:text-subhead">Messages</h1>
          </div>
        </div>
        <span className={styles.connection}>
          <span aria-hidden="true" className={connected ? styles.connectionDot : styles.connectionOffline} />
          {connected ? "Connected" : "Reconnecting…"}
        </span>
      </header>
      <div className={styles.workspace}>
        <aside aria-label="Messages sidebar" className={`${styles.sidebar} ${active ? "hidden md:flex" : "flex"}`}>
          <div className={styles.sidebarHeading}>
            <div className="min-w-0">
              <h2 className="text-sm font-semibold">Your inbox</h2>
              <p className="text-xs text-muted">{conversations?.length ?? 0} conversations</p>
            </div>
            <span className="grid size-8 place-items-center rounded-lg bg-primary-tint text-on-primary-tint dark:bg-blue-400/15 dark:text-blue-200">
              <Mail size={15} aria-hidden="true" />
            </span>
          </div>
          <div role="group" aria-label="Messages view" className={styles.tabGroup}>
            {sidebarTabs.map(({ id, label, Icon }) => (
              <button key={id} type="button" aria-pressed={sidebar === id} onClick={() => setSidebar(id)}
                className={styles.tab}>
                <Icon size={15} aria-hidden="true" className="shrink-0" /> <span className="truncate">{label}</span>
              </button>
            ))}
          </div>
          {showRequests ? (
            <div className="p-3">
              <FriendRequests onFriendshipChange={onFriendshipChange} />
            </div>
          ) : showFriends ? (
            <>
              {startError && <p role="alert" className="px-4 py-3 text-sm text-error">{startError}</p>}
              {friends === undefined ? (
                <FriendsPanel friendshipVersion={friendshipVersion} onMessage={startConversation}
                  messageDisabled={starting} onlineUsers={onlineUsers} />
              ) : friends.length ? (
                <ul aria-label="Friends" className={styles.list}>
                  {friends.map((friend) => (
                    <li key={friend.id}>
                      <button type="button" aria-label={`Message ${friend.name}`} disabled={starting}
                        onClick={() => void startConversation(friend.id)}
                        className="flex w-full cursor-pointer items-center gap-3 p-4 text-left hover:bg-inset focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50">
                        <ParticipantAvatar person={participantWithAvatar(friend)} online={onlineUsers?.has(friend.id)} />
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-medium">{friend.name}</span>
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
                  <input aria-label="Search conversations" type="search" className={`${styles.searchField} pl-9`} placeholder="Search conversations…" value={query} onChange={(event) => setQuery(event.target.value)} />
                </label>
              </div>
              {renderConversations()}
            </>
          )}
        </aside>
        <section aria-label="Conversation" className={`${styles.conversationPane} ${active ? "flex" : "hidden md:flex"}`}>
          {active ? <MessageThread key={active.id} conversation={active} messaging={messaging} update={connectionVersion + pollVersion}
            liveMessages={liveMessages} lastReadAt={readTimes[active.id]} online={onlineUsers?.has(active.participant.id)}
            onRead={markConversationRead}
            onPeerRead={updateReadTime}
            onSent={updatePreview}
            onBack={returnToInbox} 
            autoFocusComposer={params.get("focus") === "1"} /> : (
            <div className={styles.blankState}>
              <span className={styles.blankIcon}><MessageSquare size={20} aria-hidden="true" /></span>
              <h2 className="text-title">{requestedId && !loadingList && !listError ? "Conversation unavailable" : "Your next conversation starts here"}</h2>
              <p className="max-w-sm text-sm leading-relaxed text-muted">{requestedId && !loadingList && !listError ? "This conversation may have been removed or is no longer available." : "Choose someone from your inbox or open Friends to start a conversation."}</p>
              {participantId && <button type="button" className={primaryFormAction} onClick={() => void startConversation(participantId)} disabled={starting}>Start conversation</button>}
              {!showFriends && !participantId && <button type="button" className={secondaryButton} onClick={() => setSidebar("friends")}>Browse friends</button>}
              {startError && !showFriends && <p role="alert" className="text-[13px]/[18px] text-error">{startError}</p>}
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
