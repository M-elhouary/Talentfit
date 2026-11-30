import { Link } from "react-router";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BrandLink } from "../assets/components/BrandLink";
import ThemeButton from "../assets/components/ThemeButton";
import { primaryButton, secondaryButton } from "../assets/components/ui";
import { authErrorMessage, getSession, signOut } from "../services/api";
import type { AuthUser } from "../services/api";

export const publicFrame = "mx-auto w-full max-w-[100rem] px-6 lg:px-[clamp(2rem,4vw,5rem)]";

const footerLink = "rounded-sm hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

type PublicLayoutProps = {
  children: ReactNode;
  isHome: boolean;
  onToggleTheme: () => void;
};

export default function PublicLayout({ children, isHome, onToggleTheme }: PublicLayoutProps) {
  const privacyDialog = useRef<HTMLDialogElement>(null);
  const [user, setUser] = useState<AuthUser | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal)
      .then((sessionUser) => {
        if (!controller.signal.aborted) setUser(sessionUser);
      })
      .catch(() => {
        // Keep public navigation available when the session endpoint is unavailable.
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

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-panel">
        <div className={publicFrame + " flex min-h-14 items-center justify-between gap-2 py-1.5 sm:gap-4"}>
          <BrandLink />
          <div className="flex flex-wrap items-center justify-end gap-2 sm:gap-3">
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
                  <Link to="/sign-in" className={footerLink}>Sign in</Link>
                  <Link to="/sign-up" className={primaryButton}>Create account</Link>
                </>
              )}
            </nav>
            <ThemeButton onToggleTheme={onToggleTheme} />
          </div>
        </div>
      </header>

      {signOutError && <p role="alert" className={publicFrame + " py-3 text-sm text-error"}>{signOutError}</p>}

      {children}

      {isHome && (
        <footer className="mt-auto border-t-2 border-primary/35 bg-primary-tint dark:border-blue-400/45 dark:bg-canvas">
          <div className={publicFrame}>
            <div className="grid gap-5 py-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10 lg:py-6">
              <div>
                <BrandLink compact />
                <p className="mt-2 max-w-xs text-sm leading-5 text-muted">
                  Practice technical interview questions with code examples and explanations.
                </p>
              </div>

              <nav aria-label="Footer" className="grid grid-cols-2 gap-4 pt-1 text-sm">
                <div>
                  <h2 className="font-semibold text-ink">Interview prep</h2>
                  <ul className="mt-2 space-y-2 text-muted">
                    <li><a href="#practice-example" className={footerLink}>Practice questions</a></li>
                    <li><a href="#practice-tips" className={footerLink}>Interview checklist</a></li>
                  </ul>
                </div>
                <div>
                  <h2 className="font-semibold text-ink">Site information</h2>
                  <ul className="mt-2 space-y-2 text-muted">
                    <li>
                      <button
                        type="button"
                        className={footerLink + " cursor-pointer text-left"}
                        onClick={() => privacyDialog.current?.showModal()}
                      >
                        Privacy policy
                      </button>
                    </li>
                  </ul>
                </div>
              </nav>
            </div>

            <p className="border-t border-outline py-2.5 text-xs text-muted">© {new Date().getFullYear()} TalentFit</p>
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
          The TalentFit Home preview contains built-in practice examples. Switching topics stays in this browser.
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
