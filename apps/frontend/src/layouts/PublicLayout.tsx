import { useRef, type ReactNode } from "react";
import { BrandLink } from "../assets/components/BrandLink";
import ThemeButton from "../assets/components/ThemeButton";
import { secondaryButton } from "../assets/components/ui";

export const publicFrame = "mx-auto w-full max-w-[100rem] px-6 lg:px-[clamp(2rem,4vw,5rem)]";

const footerLink = "rounded-sm hover:text-ink hover:underline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-primary";

type PublicLayoutProps = {
  children: ReactNode;
  onToggleTheme: () => void;
};

export default function PublicLayout({ children, onToggleTheme }: PublicLayoutProps) {
  const privacyDialog = useRef<HTMLDialogElement>(null);

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="border-b border-line bg-panel">
        <div className={publicFrame + " flex min-h-18 items-center justify-between gap-4 py-2"}>
          <BrandLink />
          <ThemeButton onToggleTheme={onToggleTheme} />
        </div>
      </header>

      {children}

      <footer className="mt-auto border-t-2 border-primary/35 bg-primary-tint dark:border-blue-400/45 dark:bg-canvas">
        <div className={publicFrame}>
          <div className="grid gap-7 py-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-12 lg:py-10">
            <div>
              <BrandLink />
              <p className="mt-2 max-w-sm text-sm leading-6 text-muted">
                Prepare for technical interviews with React, JavaScript, SQL, and Git questions. Each example includes a code snippet and an explanation you can use to check your reasoning.
              </p>
            </div>

            <nav aria-label="Footer" className="grid grid-cols-2 gap-6 pt-2 text-sm">
              <div>
                <h2 className="font-semibold text-ink">Interview prep</h2>
                <ul className="mt-3 space-y-3 text-muted">
                  <li><a href="#practice-example" className={footerLink}>Practice questions</a></li>
                  <li><a href="#practice-tips" className={footerLink}>Interview checklist</a></li>
                </ul>
              </div>
              <div>
                <h2 className="font-semibold text-ink">Site information</h2>
                <ul className="mt-3 space-y-3 text-muted">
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

          <p className="border-t border-outline py-4 text-sm text-muted">© {new Date().getFullYear()} TalentFit</p>
        </div>
      </footer>

      <dialog
        ref={privacyDialog}
        aria-labelledby="home-privacy-title"
        className="fixed inset-0 m-auto w-11/12 max-w-lg rounded-md border border-line bg-panel p-6 text-ink backdrop:bg-slate-950/65"
      >
        <h2 id="home-privacy-title" className="text-subhead">Privacy policy</h2>
        <p className="mt-3 text-sm leading-6 text-muted">
          The TalentFit Home preview contains built-in practice examples. Switching topics stays in this browser.
          Your theme preference is saved in browser storage and can be removed by clearing site data.
        </p>
        <form method="dialog" className="mt-5 flex justify-end">
          <button className={secondaryButton} type="submit">Close</button>
        </form>
      </dialog>
    </div>
  );
}
