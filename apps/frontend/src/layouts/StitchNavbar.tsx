import { Link } from "react-router";
import { BrandLink } from "../assets/components/BrandLink";
import { TalentAvatar } from "../assets/components/TalentAvatar";
import { navbarCurrent, navbarFrame, primaryButton, secondaryButton, stickyNavbar } from "../assets/components/ui";
import { TalentContactLink } from "../assets/components/TalentContactLink";
import { Bell, BookOpen, LogOut, MessageSquare, Search, Settings, User } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { acceptTalentFriendRequest, authErrorMessage, dismissTalentFriendRequest, getTalentFriendRequests, type TalentFriendRequest } from "../services/api";
import { talentRoutes } from "./talentNavigation";

type Notification = {
  id: string;
  message: string;
  createdAt: string;
  isRead: boolean;
};

type Props = {
  email: string;
  avatarUrl?: string | null;
  pathname: string;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
  unreadMessages: number;
  notifications?: readonly Notification[];
  friendshipVersion: number;
  onFriendshipChange: () => void;
};

const navControl = "relative inline-flex h-10 shrink-0 items-center justify-center rounded-lg border transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const iconButton = `${navControl} size-10 cursor-pointer`;
const navLink = `${navControl} w-10 gap-2 md:w-auto md:px-3`;
const idleControl = "text-muted hover:bg-inset hover:text-ink";
const idleLink = `border-transparent ${idleControl}`;
const idleIcon = `border-line ${idleControl}`;
const accountLink = "flex items-center gap-2 px-4 py-2 text-sm hover:bg-inset aria-[current=page]:bg-primary-tint aria-[current=page]:text-on-primary-tint dark:hover:bg-track dark:aria-[current=page]:bg-blue-400/15 dark:aria-[current=page]:text-blue-200";

export default function StitchNavbar({ email, avatarUrl, pathname, onSignOut, signingOut, signOutError, unreadMessages, notifications, friendshipVersion, onFriendshipChange }: Props) {
  const account = useRef<HTMLDetailsElement>(null);
  const notificationMenu = useRef<HTMLDetailsElement>(null);
  const activeMessages = pathname === talentRoutes.messages;
  const activeInterview = pathname === talentRoutes.interview || pathname.startsWith("/training/");
  const activeDirectory = pathname === talentRoutes.directory;
  const activeAccount = pathname === talentRoutes.profile || pathname === talentRoutes.settings;
  const [requests, setRequests] = useState<TalentFriendRequest[] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [requestLoadError, setRequestLoadError] = useState("");
  const [requestActionError, setRequestActionError] = useState("");
  const [requestNotice, setRequestNotice] = useState("");
  const hasUnread = Boolean(requests?.length || notifications?.some(({ isRead }) => !isRead));

  const refreshRequests = useCallback(() => {
    setRefresh((value) => value + 1);
  }, []);

  useEffect(() => {
    function refreshVisibleRequests() {
      if (document.visibilityState !== "visible") return;
      onFriendshipChange();
    }
    const interval = window.setInterval(refreshVisibleRequests, 15_000);
    window.addEventListener("focus", refreshVisibleRequests);
    document.addEventListener("visibilitychange", refreshVisibleRequests);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisibleRequests);
      document.removeEventListener("visibilitychange", refreshVisibleRequests);
    };
  }, [onFriendshipChange]);

  useEffect(() => {
    if (pendingRequestId) return;
    const controller = new AbortController();
    getTalentFriendRequests("incoming", controller.signal).then((incoming) => {
      if (controller.signal.aborted) return;
      setRequests(incoming);
      setRequestLoadError("");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setRequestLoadError(authErrorMessage(error));
    });
    return () => controller.abort();
  }, [refresh, pendingRequestId, friendshipVersion]);

  async function respondToRequest(requestId: string, accept: boolean) {
    if (pendingRequestId) return;
    setRequestActionError("");
    setRequestNotice("");
    setPendingRequestId(requestId);
    try {
      if (accept) await acceptTalentFriendRequest(requestId);
      else await dismissTalentFriendRequest(requestId);
      setRequests((incoming) => incoming?.filter(({ id }) => id !== requestId) ?? null);
      setRequestNotice(accept ? "Friend request accepted." : "Friend request declined.");
    } catch (error) {
      setRequestActionError(authErrorMessage(error));
    } finally {
      setPendingRequestId(null);
      onFriendshipChange();
    }
  }

  useEffect(() => {
    if (account.current) account.current.open = false;
    if (notificationMenu.current) notificationMenu.current.open = false;
  }, [pathname]);

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      for (const menu of [account.current, notificationMenu.current]) {
        if (menu?.open && event.target instanceof Node && !menu.contains(event.target)) menu.open = false;
      }
    }

    function closeOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      for (const menu of [account.current, notificationMenu.current]) {
        if (!menu?.open) continue;
        menu.open = false;
        menu.querySelector("summary")?.focus();
      }
    }

    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, []);

  return (
    <header className={stickyNavbar}>
      <div className={`${navbarFrame} flex-wrap max-sm:px-3 sm:flex-nowrap`}>
        <BrandLink href={talentRoutes.dashboard} label="TalentFit dashboard" />
        <nav aria-label="Talent navigation" className="ml-auto flex items-center justify-end gap-1 text-sm font-medium sm:gap-2">
          <Link to={talentRoutes.messages} aria-current={activeMessages ? "page" : undefined}
            aria-label={unreadMessages ? `Messages, ${unreadMessages} unread ${unreadMessages === 1 ? "conversation" : "conversations"}` : "Messages"}
            className={`${navLink} ${activeMessages ? navbarCurrent : idleLink}`}>
            <MessageSquare size={16} aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Messages</span>
            {unreadMessages > 0 && (
              <span aria-hidden="true" className="absolute -top-1 -right-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-semibold tabular-nums text-white md:static md:h-5 md:min-w-5">
                {unreadMessages > 99 ? "99+" : unreadMessages}
              </span>
            )}
          </Link>
          <Link to={talentRoutes.interview} aria-current={pathname === talentRoutes.interview ? "page" : activeInterview ? "location" : undefined}
            className={`${navLink} ${activeInterview ? navbarCurrent : idleLink}`}>
            <BookOpen size={16} aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Interview Preparation</span>
          </Link>

          <details ref={notificationMenu} className="group shrink-0 md:relative" onToggle={(event) => {
            if (event.currentTarget.open) refreshRequests();
          }}>
            <summary aria-label={hasUnread ? "Notifications, unread items" : "Notifications"}
              onClick={() => { if (account.current) account.current.open = false; }}
              className={`${iconButton} ${idleIcon} list-none group-open:bg-inset [&::-webkit-details-marker]:hidden`}>
              <Bell size={16} aria-hidden="true" />
              {hasUnread && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500" aria-hidden="true" />}
            </summary>
            <section aria-label="Notifications" className="absolute top-full right-6 z-40 mt-2 max-h-[min(22rem,60dvh)] w-80 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-md border border-outline bg-panel shadow-md md:right-0">
              <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Notifications</h2>
              {requestLoadError && (
                <div className="space-y-2 px-4 py-3">
                  <p role="alert" className="text-sm text-error">{requestLoadError}</p>
                  <button type="button" className={secondaryButton} onClick={refreshRequests}>Retry</button>
                </div>
              )}
              {requestActionError && <p role="alert" className="px-4 py-2 text-sm text-error">{requestActionError}</p>}
              {requestNotice && <p role="status" className="px-4 py-2 text-sm text-muted">{requestNotice}</p>}
              {requests?.length ? (
                <ul aria-label="Friend requests" className="divide-y divide-line">
                  {requests.map(({ id, requesterId, profile, createdAt }) => (
                    <li key={id} className="space-y-2 bg-inset px-4 py-3 text-sm">
                      <p className="text-xs text-muted">Friend request</p>
                      <TalentContactLink userId={requesterId} profile={profile} />
                      <time dateTime={createdAt} className="block text-xs text-muted">{new Date(createdAt).toLocaleString()}</time>
                      <div className="flex flex-wrap gap-2" aria-busy={pendingRequestId === id}>
                        <button type="button" className={primaryButton} disabled={Boolean(pendingRequestId)}
                          onClick={() => void respondToRequest(id, true)}>Accept</button>
                        <button type="button" className={secondaryButton} disabled={Boolean(pendingRequestId)}
                          onClick={() => void respondToRequest(id, false)}>Decline</button>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : null}
              {notifications?.length ? (
                <ul className="divide-y divide-line">
                  {notifications.map(({ id, message, createdAt, isRead }) => (
                    <li key={id} className={`px-4 py-3 text-sm ${isRead ? "" : "bg-inset"}`}>
                      <p className="wrap-anywhere">{message}</p>
                      <time dateTime={createdAt} className="mt-1 block text-xs text-muted">{new Date(createdAt).toLocaleString()}</time>
                    </li>
                  ))}
                </ul>
              ) : !requestLoadError && (requests === null
                ? <p role="status" className="px-4 py-3 text-sm text-muted">Loading notifications…</p>
                : requests.length === 0 && <p className="px-4 py-3 text-sm text-muted">No notifications yet</p>)}
            </section>
          </details>

          <Link to={talentRoutes.directory} aria-label="Search Talent" aria-current={activeDirectory ? "page" : undefined}
            className={`${iconButton} ${activeDirectory ? navbarCurrent : idleIcon}`}>
            <Search size={16} aria-hidden="true" />
          </Link>
          <details ref={account} className="group relative shrink-0">
            <summary aria-label="Open profile menu" onClick={() => { if (notificationMenu.current) notificationMenu.current.open = false; }}
              className={`${iconButton} ${activeAccount ? navbarCurrent : idleIcon + " group-open:bg-inset"} list-none [&::-webkit-details-marker]:hidden`}>
              <TalentAvatar name={email} avatarUrl={avatarUrl} size="small" />
            </summary>
            <div className="absolute right-0 z-40 mt-2 w-48 rounded-md border border-outline bg-panel py-1 shadow-md">
              <Link to={talentRoutes.profile} aria-current={pathname === talentRoutes.profile ? "page" : undefined}
                className={accountLink}><User size={16} aria-hidden="true" /> My Profile</Link>
              <Link to={talentRoutes.settings} aria-current={pathname === talentRoutes.settings ? "page" : undefined}
                className={accountLink}><Settings size={16} aria-hidden="true" /> Settings</Link>
              <div className="my-1 border-t border-line" />
              <button type="button" className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-error hover:bg-inset dark:hover:bg-track" onClick={onSignOut} disabled={signingOut}>
                <LogOut size={16} /> {signingOut ? "Signing out…" : "Sign Out"}
              </button>
              {signOutError && <p role="alert" className="px-4 text-[13px]/[18px] text-error">{signOutError}</p>}
            </div>
          </details>
        </nav>
      </div>
    </header>
  );
}
