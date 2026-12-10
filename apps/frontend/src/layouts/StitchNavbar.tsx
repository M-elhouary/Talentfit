import { Link } from "react-router";
import { BrandLink } from "../assets/components/BrandLink";
import { navbarFrame } from "../assets/components/ui";
import { Bell, BookOpen, LogOut, MessageSquare, Search, Settings, User } from "lucide-react";
import { useEffect, useRef } from "react";
import { talentRoutes } from "./talentNavigation";

type Notification = {
  id: string;
  message: string;
  createdAt: string;
  isRead: boolean;
};

type Props = {
  email: string;
  pathname: string;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
  notifications?: readonly Notification[];
};

const iconButton = "flex size-9 shrink-0 cursor-pointer items-center justify-center rounded-md border border-line bg-panel text-muted hover:bg-inset hover:text-ink focus-visible:outline-2 focus-visible:outline-primary";
const navLink = "inline-flex h-9 shrink-0 items-center gap-2 rounded-md px-2 focus-visible:outline-2 focus-visible:outline-primary md:px-3";

export default function StitchNavbar({ email, pathname, onSignOut, signingOut, signOutError, notifications }: Props) {
  const account = useRef<HTMLDetailsElement>(null);
  const notificationMenu = useRef<HTMLDetailsElement>(null);
  const activeInterview = pathname === talentRoutes.interview || pathname.startsWith("/training/");
  const hasUnread = notifications?.some(({ isRead }) => !isRead);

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
    <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-canvas">
      <div className={`${navbarFrame} flex-wrap sm:flex-nowrap`}>
        <BrandLink href={talentRoutes.dashboard} label="TalentFit dashboard" />
        <nav aria-label="Talent navigation" className="ml-auto flex items-center justify-end gap-1 text-sm font-medium sm:gap-2">
          <Link to={talentRoutes.messages} aria-current={pathname === talentRoutes.messages ? "page" : undefined}
            className={`${navLink} ${pathname === talentRoutes.messages ? "bg-primary-tint text-on-primary-tint" : "text-muted hover:bg-inset hover:text-ink"}`}>
            <MessageSquare size={16} aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Messages</span>
          </Link>
          <Link to={talentRoutes.interview} aria-current={pathname === talentRoutes.interview ? "page" : undefined}
            className={`${navLink} ${activeInterview ? "bg-primary-tint text-on-primary-tint" : "text-muted hover:bg-inset hover:text-ink"}`}>
            <BookOpen size={16} aria-hidden="true" />
            <span className="sr-only md:not-sr-only">Interview Preparation</span>
          </Link>

          <details ref={notificationMenu} className="shrink-0 md:relative">
            <summary aria-label={hasUnread ? "Notifications, unread items" : "Notifications"}
              onClick={() => { if (account.current) account.current.open = false; }}
              className={`${iconButton} relative list-none [&::-webkit-details-marker]:hidden`}>
              <Bell size={16} aria-hidden="true" />
              {hasUnread && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-red-500" aria-hidden="true" />}
            </summary>
            <section aria-label="Notifications" className="absolute top-full right-6 z-40 mt-2 max-h-[min(22rem,60dvh)] w-80 max-w-[calc(100vw-3rem)] overflow-y-auto rounded-md border border-outline bg-panel shadow-md md:right-0">
              <h2 className="border-b border-line px-4 py-3 text-sm font-semibold">Notifications</h2>
              {notifications?.length ? (
                <ul className="divide-y divide-line">
                  {notifications.map(({ id, message, createdAt, isRead }) => (
                    <li key={id} className={`px-4 py-3 text-sm ${isRead ? "" : "bg-inset"}`}>
                      <p className="wrap-anywhere">{message}</p>
                      <time dateTime={createdAt} className="mt-1 block text-xs text-muted">{new Date(createdAt).toLocaleString()}</time>
                    </li>
                  ))}
                </ul>
              ) : <p className="px-4 py-3 text-sm text-muted">No notifications yet</p>}
            </section>
          </details>

          <Link to={talentRoutes.directory} aria-label="Search Talent" aria-current={pathname === talentRoutes.directory ? "page" : undefined}
            className={`${iconButton} aria-[current=page]:bg-primary-tint aria-[current=page]:text-on-primary-tint`}>
            <Search size={16} aria-hidden="true" />
          </Link>
          <details ref={account} className="relative shrink-0">
            <summary aria-label="Open profile menu" onClick={() => { if (notificationMenu.current) notificationMenu.current.open = false; }}
              className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full border border-outline bg-primary-tint font-mono text-sm font-semibold text-on-primary-tint [&::-webkit-details-marker]:hidden">
              {Array.from(email)[0]?.toUpperCase() || <User size={16} />}
            </summary>
            <div className="absolute right-0 z-40 mt-2 w-48 rounded-md border border-outline bg-panel py-1 shadow-md">
              <Link to={talentRoutes.profile} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-inset dark:hover:bg-track"><User size={16} className="text-muted" /> My Profile</Link>
              <Link to={talentRoutes.settings} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-inset dark:hover:bg-track"><Settings size={16} className="text-muted" /> Settings</Link>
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
