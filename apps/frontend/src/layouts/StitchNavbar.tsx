import { Link } from "react-router";
import { BrandLink } from "../assets/components/BrandLink";
import { LogOut, Moon, Search, Settings, Sun, User, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { talentRoutes } from "./talentNavigation";

type Props = {
  email: string;
  pathname: string;
  onToggleTheme: () => void;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
  previewAvatar?: string;
  searchResults?: { id: string; name: string; description: string }[];
};

export default function StitchNavbar({ email, pathname, onToggleTheme, onSignOut, signingOut, signOutError, previewAvatar, searchResults }: Props) {
  const account = useRef<HTMLDetailsElement>(null);
  const search = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const activeInterview = pathname === talentRoutes.interview || pathname.startsWith("/training/");
  const matchingTalent = searchResults?.filter(({ name, description }) => `${name} ${description}`.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    if (account.current) account.current.open = false;
    if (search.current?.open) search.current.close();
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
          <button type="button" aria-label="Search Talent" onClick={() => { setQuery(""); search.current?.showModal(); }} className="stitch-button stitch-secondary h-9 w-9 gap-1 px-0 md:w-auto md:px-4">
            <Search size={16} aria-hidden="true" /> <span className="hidden md:inline">Search Talent</span>
          </button>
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
              {previewAvatar ? <img src={previewAvatar} alt="" className="size-full rounded-full object-cover" /> : Array.from(email)[0]?.toUpperCase() || <User size={16} />}
            </summary>
            <div className="absolute right-0 z-40 mt-2 w-48 rounded-md border border-outline bg-panel py-1 shadow-md">
              <Link to={talentRoutes.profile} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-inset dark:hover:bg-track"><User size={16} className="text-muted" /> My Profile</Link>
              <Link to={talentRoutes.settings} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-inset dark:hover:bg-track"><Settings size={16} className="text-muted" /> Settings</Link>
              <div className="my-1 border-t border-line" />
              <button type="button" className="flex w-full cursor-pointer items-center gap-2 px-4 py-2 text-left text-sm text-error hover:bg-inset dark:hover:bg-track" onClick={onSignOut} disabled={signingOut}>
                <LogOut size={16} /> {signingOut ? "Signing out…" : "Sign Out"}
              </button>
              {signOutError && <p role="alert" className="px-4 text-stitch-small text-error">{signOutError}</p>}
            </div>
          </details>
        </div>
      </div>
      <dialog ref={search} className="stitch-dialog" aria-labelledby="talent-search-title">
        <div className="mb-4 flex items-start justify-between gap-4">
          <div><h2 id="talent-search-title" className="text-stitch-title">Search Talent</h2><p className="text-stitch-small text-muted">Find other talent by name, role, or skills.</p></div>
          <button type="button" aria-label="Close" className="cursor-pointer rounded-md p-1 text-muted hover:text-ink" onClick={() => search.current?.close()}><X size={16} /></button>
        </div>
        <label className="relative flex items-center">
          <Search size={16} className="pointer-events-none absolute left-3 text-muted" />
          <input type="search" value={query} onChange={(event) => setQuery(event.target.value)} className="stitch-field h-10 pl-9" placeholder="Search by name, role, or skill..." aria-label="Search other talent" />
        </label>
        {matchingTalent ? (
          <div className="mt-4 max-h-64 divide-y divide-line overflow-y-auto rounded-md border border-line">
            {matchingTalent.map(({ id, name, description }) => (
              <Link key={id} to={talentRoutes.publicProfile(id)} state={{ fromTalent: true }} className="block px-4 py-2 hover:bg-inset dark:hover:bg-track">
                <p className="text-stitch-title-sm">{name}</p><p className="text-stitch-small text-muted">{description}</p>
              </Link>
            ))}
            {!matchingTalent.length && <p className="px-4 py-3 text-stitch-small text-muted">No matching talent found.</p>}
          </div>
        ) : <p className="mt-4 rounded-md border border-line px-4 py-3 text-stitch-small text-muted">Talent search is unavailable.</p>}
      </dialog>
    </header>
  );
}
