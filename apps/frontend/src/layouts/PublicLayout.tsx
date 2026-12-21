import { Link, Navigate, useLocation } from "react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { LegalLinks } from "../assets/components/LegalLinks";
import { BrandLink } from "../assets/components/BrandLink";
import ThemeButton from "../assets/components/ThemeButton";
import { navbarCurrent, navbarFrame, primaryButton, secondaryButton, stickyNavbar } from "../assets/components/ui";
import { requestErrorMessage } from "../services/apiClient";
import { getSession, signOut, type AuthUser } from "../services/authApi";
import { talentRoutes } from "./talentNavigation";
import { homeStyles } from "../pages/Home/homeStyles";

const publicFrame = "mx-auto w-full max-w-[100rem] px-6 lg:px-[clamp(2rem,4vw,5rem)]";
const navigationLink = "rounded-sm hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";
const headerLink = "inline-flex min-h-9 items-center rounded-lg border px-2.5 font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const idleHeaderLink = "border-transparent text-muted hover:bg-inset hover:text-ink";
const homeSectionLinks = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How It Works" },
];
const footerHomeLinks = [{ href: "#top", label: "Home" }, ...homeSectionLinks];

// Displays the home page footer and legal links.
function HomeFooter() {
  return (
    <footer className={`${homeStyles.frame} ${homeStyles.theme} ${homeStyles.fadeFromAccent} ${homeStyles.shortFade} flex flex-wrap items-center justify-between gap-x-6 gap-y-4 py-7 text-xs text-muted`}>
      <div data-home-reveal="pending" className={`${homeStyles.scrollReveal} flex flex-wrap items-center gap-x-4 gap-y-1`}>
        <BrandLink onClick={() => window.scrollTo(0, 0)} />
        <p>Technical interview preparation for developers.</p>
      </div>
      <div data-home-reveal="pending" className={`${homeStyles.scrollReveal} flex flex-wrap items-center gap-4 text-muted`} style={{ animationDelay: "90ms" }}>
        <nav aria-label="On this page" className="flex flex-wrap gap-4">
          {footerHomeLinks.map(({ href, label }) => <a key={href} href={href} className={navigationLink}>{label}</a>)}
        </nav>
        <LegalLinks />
        <p>© {new Date().getFullYear()} TalentFit</p>
      </div>
    </footer>
  );
}

type PublicLayoutProps = {
  children: ReactNode;
  routeAccess?: "guest" | "not-found";
  isHome: boolean;
  onToggleTheme: () => void;
};

// Displays public pages and redirects signed-in users to their dashboard.
export default function PublicLayout({ children, routeAccess, isHome, onToggleTheme }: PublicLayoutProps) {
  const { hash, pathname } = useLocation();
  const [user, setUser] = useState<AuthUser | null>();
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const checkingSession = (isHome || Boolean(routeAccess)) && user === undefined;
  const layout = useRef<HTMLDivElement>(null);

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
    if (!isHome || checkingSession || !layout.current) return;
    const items = layout.current.querySelectorAll("[data-home-reveal='pending']");

    if (typeof IntersectionObserver === "undefined") {
      items.forEach((item) => item.removeAttribute("data-home-reveal"));
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.setAttribute("data-home-reveal", "visible");
        observer.unobserve(entry.target);
      }
    });

    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [isHome, checkingSession]);

  // Signs the user out and updates the public navigation.
  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      setUser(null);
    } catch (error) {
      setSignOutError(requestErrorMessage(error));
    } finally {
      setSigningOut(false);
    }
  }

  if ((isHome || routeAccess) && user) return <Navigate to={talentRoutes.dashboard} replace />;

  const content = checkingSession ? (
    <main className="mx-auto w-full max-w-lg px-6 py-12">
      <p role="status" className="text-sm text-muted">Checking your session…</p>
    </main>
  ) : children;

  if (routeAccess === "not-found") return content;

  return (
    <div ref={layout} data-public-layout id={isHome ? "top" : undefined} className="flex min-h-dvh flex-col [&>footer]:mt-auto">
      <header className={stickyNavbar}>
        <div className={`${navbarFrame} flex-wrap justify-between ${isHome && !checkingSession ? "lg:grid lg:grid-cols-[1fr_auto_1fr]" : ""}`}>
          {isHome ? (
            <div className="shrink-0 motion-safe:animate-home-reveal focus-within:animate-none!">
              <BrandLink onClick={() => window.scrollTo(0, 0)} />
            </div>
          ) : <BrandLink />}
          {isHome && !checkingSession && (
            <nav aria-label="Home sections" className="order-last flex w-full flex-wrap justify-center gap-x-1 text-sm text-ink/80 lg:order-none lg:w-auto lg:gap-x-3 motion-safe:animate-home-reveal motion-safe:[animation-delay:70ms] focus-within:animate-none!">
              {homeSectionLinks.map(({ href, label }) => (
                <a key={href} href={href} aria-current={hash === href ? "location" : undefined}
                  className={`${headerLink} ${hash === href ? navbarCurrent : idleHeaderLink}`}>{label}</a>
              ))}
            </nav>
          )}
          <div className={`ml-auto flex flex-wrap items-center justify-end gap-1 sm:gap-3 ${isHome ? "motion-safe:animate-home-reveal motion-safe:[animation-delay:120ms] focus-within:animate-none!" : ""}`}>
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
                  <Link to="/sign-in" aria-current={pathname === "/sign-in" ? "page" : undefined}
                    className={`${headerLink} ${pathname === "/sign-in" ? navbarCurrent : idleHeaderLink} max-sm:px-1.5`}>Sign in</Link>
                  <Link to="/sign-up" aria-current={pathname === "/sign-up" ? "page" : undefined}
                    className={primaryButton + " max-sm:px-2"}>Create account</Link>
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
        <HomeFooter />
      )}
    </div>
  );
}
