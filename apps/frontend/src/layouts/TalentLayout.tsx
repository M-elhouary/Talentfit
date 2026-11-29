import { UserRound } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { MouseEvent } from "react";
import { BrandLink } from "../assets/components/BrandLink";
import ThemeButton from "../assets/components/ThemeButton";
import { card, iconButton, secondaryButton } from "../assets/components/ui";
import TalentDashboard from "../pages/TalentDashboard/TalentDashboard";
import { TalentInterview, TalentProfile } from "../pages/TalentDashboard/TalentWorkPages";
import { authErrorMessage, getSession, signOut } from "../services/api";
import { isTalentPage, talentFrame, talentPath, talentRoutes } from "./talentNavigation";
import { usePageNavigation } from "./usePageNavigation";

type SessionState = { status: "loading" } | { status: "ready"; email: string } | { status: "forbidden" } | { status: "error"; message: string };

const navigationLinks = [
  { href: talentRoutes.dashboard, label: "Dashboard" },
  { href: talentRoutes.interview, label: "Interview Preparation" },
];

export default function TalentLayout({ onToggleTheme }: { onToggleTheme: () => void }) {
  const { address, container, handleLink, navigate } = usePageNavigation(isTalentPage);
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const accountMenu = useRef<HTMLDetailsElement>(null);
  const pathname = talentPath(address.pathname);

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      if (!user) window.location.replace("/sign-in");
      else if (user.role === "TALENT") setSession({ status: "ready", email: user.email });
      else setSession({ status: "forbidden" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSession({ status: "error", message: authErrorMessage(error) });
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (accountMenu.current) accountMenu.current.open = false;
  }, [address.href]);

  function handleTalentLink(event: MouseEvent<HTMLDivElement>) {
    if (handleLink(event) && accountMenu.current) accountMenu.current.open = false;
  }

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      window.location.replace("/sign-in");
    } catch (error) {
      setSignOutError(authErrorMessage(error));
      setSigningOut(false);
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas" onClick={handleTalentLink} ref={container}>
      <header className="sticky top-0 z-30 shrink-0 border-b border-line bg-panel">
        <div className={`${talentFrame} flex min-h-15 flex-wrap items-center justify-between gap-x-4 sm:justify-start sm:gap-8`}>
          <BrandLink compact href={talentRoutes.dashboard} label="TalentFit dashboard" />
          {session.status === "ready" && (
            <nav aria-label="Talent navigation" className="order-last flex w-full items-center gap-5 text-sm font-medium sm:order-0 sm:w-auto sm:gap-6">
              {navigationLinks.map(({ href, label }) => (
                <a key={href} href={href} aria-current={pathname === href ? "page" : undefined} className={`border-b-2 py-3 sm:py-5 ${pathname === href ? "border-primary text-ink" : "border-transparent text-muted hover:text-ink"}`}>
                  {label}
                </a>
              ))}
            </nav>
          )}
          <div className="ml-auto flex min-h-15 items-center gap-2">
            <ThemeButton onToggleTheme={onToggleTheme} />
            {session.status === "ready" && (
              <details ref={accountMenu} className="relative">
                <summary aria-label="Account menu" className={`${iconButton} list-none rounded-full bg-primary-tint font-mono font-semibold text-on-primary-tint [&::-webkit-details-marker]:hidden`}>
                  {Array.from(session.email)[0]?.toUpperCase() || <UserRound size={16} aria-hidden="true" />}
                </summary>
                <div className={`${card} absolute right-0 z-10 mt-2 w-56 space-y-2 p-3 shadow-lg`}>
                  <a href={talentRoutes.profile} aria-current={pathname === talentRoutes.profile ? "page" : undefined} className={`${secondaryButton} w-full`}>Profile</a>
                  <button type="button" className={`${secondaryButton} w-full`} onClick={handleSignOut} disabled={signingOut}>
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                  {signOutError && <p role="alert" className="text-sm text-error">{signOutError}</p>}
                </div>
              </details>
            )}
          </div>
        </div>
      </header>

      <div className="grow">
        {session.status === "loading" && <main className={`${talentFrame} py-8`}><p role="status" className="text-muted">Loading…</p></main>}
        {session.status === "forbidden" && (
          <main className={`${talentFrame} space-y-4 py-8`}>
            <h1 className="text-headline">Talent access required</h1>
            <a href="/" className={secondaryButton}>Back to TalentFit</a>
          </main>
        )}
        {session.status === "error" && (
          <main className={`${talentFrame} space-y-4 py-8`}>
            <h1 className="text-headline">Could not load your session</h1>
            <p role="alert" className="text-muted">{session.message}</p>
            <button type="button" className={secondaryButton} onClick={() => {
              setSession({ status: "loading" });
              setAttempt((value) => value + 1);
            }}>Try again</button>
          </main>
        )}
        {session.status === "ready" && (
          <>
            {pathname === talentRoutes.dashboard && <TalentDashboard />}
            {pathname === talentRoutes.interview && <TalentInterview key={address.search} topicId={address.searchParams.get("topic")} />}
            {pathname === talentRoutes.profile && <TalentProfile onSaved={() => {
              if (talentPath(window.location.pathname) === talentRoutes.profile) navigate(talentRoutes.dashboard, true);
            }} />}
          </>
        )}
      </div>
    </div>
  );
}
