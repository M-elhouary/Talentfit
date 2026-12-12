import { Link, Navigate } from "react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandLink } from "../assets/components/BrandLink";
import ThemeButton from "../assets/components/ThemeButton";
import { navbarFrame, primaryButton, secondaryButton } from "../assets/components/ui";
import { authErrorMessage, getSession, signOut } from "../services/api";
import type { AuthUser } from "../services/api";
import { talentRoutes } from "./talentNavigation";
import { homeStyles } from "../pages/Home/homeStyles";

const publicFrame = "mx-auto w-full max-w-[100rem] px-6 lg:px-[clamp(2rem,4vw,5rem)]";
const footerLink = "rounded-sm hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const homeLinks = [
  { href: "#top", label: "Home" },
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
];

type PublicLayoutProps = {
  children: ReactNode;
  routeAccess?: "guest" | "not-found";
  isHome: boolean;
  onToggleTheme: () => void;
};

export default function PublicLayout({ children, routeAccess, isHome, onToggleTheme }: PublicLayoutProps) {
  const privacyDialog = useRef<HTMLDialogElement>(null);
  const [user, setUser] = useState<AuthUser | null>();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const checkingSession = (isHome || Boolean(routeAccess)) && user === undefined;

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal)
      .then((sessionUser) => {
        if (!controller.signal.aborted) setUser(sessionUser);
      })
      .catch(() => {
        if (!controller.signal.aborted) setUser(null);
      });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    function openPrivacyFromLink() {
      const dialog = privacyDialog.current;
      if (window.location.hash === "#privacy-policy" && dialog && !dialog.open) {
        dialog.showModal();
      }
    }

    openPrivacyFromLink();
    window.addEventListener("hashchange", openPrivacyFromLink);
    return () => window.removeEventListener("hashchange", openPrivacyFromLink);
  }, []);

  function closePrivacy() {
    if (window.location.hash === "#privacy-policy") {
      window.history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  }

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      setUser(null);
    } catch (error) {
      setSignOutError(authErrorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  if ((isHome || routeAccess) && user?.role === "TALENT") return <Navigate to={talentRoutes.dashboard} replace />;
  if (routeAccess === "guest" && user) return <Navigate to="/" replace />;

  const content = checkingSession ? (
    <main className="mx-auto w-full max-w-lg px-6 py-12">
      <p role="status" className="text-sm text-muted">Checking your session…</p>
    </main>
  ) : children;

  if (routeAccess === "not-found") return content;

  return (
    <div data-public-layout id={isHome ? "top" : undefined} className="flex min-h-dvh flex-col">
      <header className="border-b border-line">
        <div className={`${navbarFrame} flex-wrap justify-between`}>
          <BrandLink onClick={isHome ? () => window.scrollTo(0, 0) : undefined} />
          <div className="ml-auto flex flex-wrap items-center justify-end gap-1 sm:gap-3">
            <nav aria-label="Account" className="flex flex-wrap items-center gap-2 text-sm sm:gap-3">
              {user ? (
                <>
                  <span className="max-w-40 truncate text-muted" title={user.email}>{user.email}</span>
                  <button type="button" className={secondaryButton} disabled={signingOut} onClick={handleSignOut}>
                    {signingOut ? "Signing out…" : "Sign out"}
                  </button>
                </>
              ) : (
                <>
                  <Link to="/sign-in" className={footerLink + " inline-flex min-h-9 items-center"}>Sign in</Link>
                  <Link to="/sign-up" className={primaryButton + " max-sm:px-2"}>Create account</Link>
                </>
              )}
            </nav>
            <ThemeButton onToggleTheme={onToggleTheme} />
          </div>
        </div>
      </header>

      {signOutError && <p role="alert" className={(isHome ? homeStyles.frame : publicFrame) + " py-3 text-sm text-error"}>{signOutError}</p>}

      {content}

      {isHome && (
        <footer className={`${homeStyles.frame} ${homeStyles.theme} flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-7 text-xs text-muted`}>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
            <BrandLink onClick={() => window.scrollTo(0, 0)} />
            <p>Technical interview preparation for developers.</p>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-muted">
            <nav aria-label="On this page" className="flex flex-wrap gap-4">
              {homeLinks.map(({ href, label }) => <a key={href} href={href} className={footerLink}>{label}</a>)}
            </nav>
            <button type="button" className={footerLink + " cursor-pointer"} onClick={() => privacyDialog.current?.showModal()}>
              Privacy policy
            </button>
            <p>© {new Date().getFullYear()} TalentFit</p>
          </div>
        </footer>
      )}

      <dialog
        ref={privacyDialog}
        onClose={closePrivacy}
        aria-labelledby="home-privacy-title"
        className="fixed inset-0 m-auto w-11/12 max-w-lg rounded-md border border-line bg-panel p-6 text-ink backdrop:bg-slate-950/65"
      >
        <h2 id="home-privacy-title" className="text-subhead">Privacy policy</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          The Home page shows illustrative dashboard data.
          Your theme preference is saved in browser storage and can be removed by clearing site data.
        </p>
        <p className="mt-3 text-sm leading-6 text-muted">
          Registration uses your name, email address, and password to create your Talent account.
          TalentFit stores a password hash, sends a verification email, and uses a session cookie when you sign in.
        </p>
        <form method="dialog" className="mt-5 flex justify-end">
          <button className={secondaryButton} type="submit">Close</button>
        </form>
      </dialog>
    </div>
  );
}
