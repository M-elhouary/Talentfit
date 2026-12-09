import { Link } from "react-router";
import { BrandLink } from "../assets/components/BrandLink";
import { LogOut, Moon, Search, Settings, Sun, User } from "lucide-react";
import { useEffect, useRef } from "react";
import { talentRoutes } from "./talentNavigation";

type Props = {
  email: string;
  pathname: string;
  onToggleTheme: () => void;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
};

export default function StitchNavbar({ email, pathname, onToggleTheme, onSignOut, signingOut, signOutError }: Props) {
  const account = useRef<HTMLDetailsElement>(null);
  const activeInterview = pathname === talentRoutes.interview || pathname.startsWith("/training/");

  useEffect(() => {
    if (account.current) account.current.open = false;
  }, [pathname]);

  useEffect(() => {
    function closeMenu(event: PointerEvent) {
      if (account.current && event.target instanceof Node && !account.current.contains(event.target)) {
        account.current.open = false;
      }
    }
    document.addEventListener("pointerdown", closeMenu);
    return () => document.removeEventListener("pointerdown", closeMenu);
  }, []);

  return (
    <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-canvas px-4 sm:px-6">
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-3 md:flex-nowrap md:gap-4">
        <BrandLink href={talentRoutes.dashboard} label="TalentFit dashboard" />
        <nav aria-label="Talent navigation" className="order-last flex w-full flex-wrap items-center gap-1 pb-2 text-sm font-medium md:order-none md:w-auto md:gap-2 md:pb-0">
          <Link to={talentRoutes.messages} aria-current={pathname === talentRoutes.messages ? "page" : undefined}
            className={`rounded-md px-2 py-2 md:px-4 md:py-1 ${pathname === talentRoutes.messages ? "bg-primary-tint text-on-primary-tint" : "text-muted hover:bg-inset hover:text-ink"}`}>
            Messages
          </Link>
          <Link to={talentRoutes.interview} aria-current={pathname === talentRoutes.interview ? "page" : undefined}
            className={`rounded-md px-2 py-2 md:px-4 md:py-1 ${activeInterview ? "bg-primary-tint text-on-primary-tint" : "text-muted hover:bg-inset hover:text-ink"}`}>
            Interview Preparation
          </Link>
        </nav>
        <div className="flex shrink-0 items-center gap-2 py-2 md:py-0">
          <Link to={talentRoutes.directory} aria-label="Search Talent" aria-current={pathname === talentRoutes.directory ? "page" : undefined} className="inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track h-9 w-9 gap-1 px-0 aria-[current=page]:bg-primary-tint aria-[current=page]:text-on-primary-tint md:w-auto md:px-4">
            <Search size={16} aria-hidden="true" /> <span className="hidden md:inline">Search Talent</span>
          </Link>
          <button type="button" aria-label="Toggle theme" onClick={onToggleTheme} className="flex size-9 cursor-pointer items-center justify-center rounded-md border border-line bg-panel text-muted hover:text-ink">
            <Sun size={16} className="dark:hidden" /><Moon size={16} className="hidden dark:block" />
          </button>
          <details ref={account} className="relative shrink-0" onKeyDown={(event) => {
            if (event.key === "Escape" && account.current?.open) {
              account.current.open = false;
              account.current.querySelector("summary")?.focus();
            }
          }}>
            <summary aria-label="Open profile menu" className="flex size-8 cursor-pointer list-none items-center justify-center rounded-full border border-outline bg-primary-tint font-mono text-sm font-semibold text-on-primary-tint [&::-webkit-details-marker]:hidden">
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
        </div>
      </div>
    </header>
  );
}
