import { CircleAlert, CircleCheck, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Theme } from "../../assets/components/ThemeButton";
import { requestPasswordReset } from "../../services/api";

const themes = [
  { value: "light", label: "Light mode", Icon: Sun },
  { value: "dark", label: "Dark mode", Icon: Moon },
  { value: "system", label: "System theme", Icon: Monitor },
] as const;

const accountActions = {
  deactivate: {
    title: "Désactiver temporairement le compte ?",
    description: "Your profile will be hidden from search and notifications will pause. You can reactivate anytime by signing back in.",
    confirm: "Désactiver",
  },
  delete: {
    title: "Delete account?",
    description: "This permanently deletes your TalentFit profile, interview history, and company messages. This action cannot be undone.",
    confirm: "Delete account",
  },
};

type Props = {
  email: string;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
};

export default function Settings({ email, theme, onThemeChange, onSignOut, signingOut, signOutError }: Props) {
  const [action, setAction] = useState<keyof typeof accountActions>("deactivate");
  const [passwordReset, setPasswordReset] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [confirmationError, setConfirmationError] = useState("");
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const selectedAction = accountActions[action];

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function openDialog(nextAction: keyof typeof accountActions) {
    setAction(nextAction);
    setConfirmationError("");
    dialog.current?.showModal();
  }

  function chooseTheme(nextTheme: Theme) {
    onThemeChange(nextTheme);
    setNotice({ text: "Theme updated on this device", error: false });
  }

  async function sendPasswordReset() {
    if (passwordReset === "sending") return;
    setPasswordReset("sending");
    try {
      await requestPasswordReset(email);
      setPasswordReset("sent");
    } catch {
      setPasswordReset("error");
    }
  }

  return (
    <main className="flex min-w-0 flex-col gap-6 px-6 py-8" tabIndex={-1}>
      <div>
        <h1 className="text-headline">Settings</h1>
        <p className="text-sm text-muted">Manage your account, security, and appearance.</p>
      </div>
      <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-4">
        <h2 className="text-title">Account</h2>
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4" onSubmit={(event) => {
          event.preventDefault();
          setNotice({ text: "Email changes are unavailable.", error: true });
        }}>
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-xs font-medium tracking-[0.1px]">Email address</span>
            <input type="email" required defaultValue={email} autoComplete="email" className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20" />
          </label>
          <button type="submit" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track self-start sm:self-auto">Change email</button>
        </form>
      </section>

      <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-4">
        <h2 className="text-title">Security</h2>
        <div className="flex flex-col items-start gap-3 py-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">Password</p><p className="text-[13px]/[18px] text-muted">Send a password reset link to your account email.</p></div>
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" onClick={sendPasswordReset} disabled={passwordReset === "sending"}>
            {passwordReset === "sending" ? "Sending…" : "Change password"}
          </button>
        </div>
        {passwordReset === "sent" && <p role="status" className="rounded-md bg-success-tint px-4 py-2 text-sm text-on-success-tint">Check your inbox for a password reset link.</p>}
        {passwordReset === "error" && <p role="alert" className="rounded-md bg-error-tint px-4 py-2 text-sm text-on-error-tint">Could not request a reset link. Please try again.</p>}
        <div className="flex flex-col items-start gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">Session</p><p className="text-[13px]/[18px] text-muted">Sign out of TalentFit on this device.</p></div>
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" onClick={onSignOut} disabled={signingOut}>{signingOut ? "Signing out…" : "Sign out"}</button>
        </div>
        {signOutError && <p role="alert" className="text-[13px]/[18px] text-error">{signOutError}</p>}
      </section>

      <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-4">
        <div><h2 className="text-title">Appearance</h2><p className="text-[13px]/[18px] text-muted">Choose how TalentFit looks on this device.</p></div>
        <div className="flex flex-wrap gap-2">
          {themes.map(({ value, label, Icon }) => (
            <button type="button" key={value} aria-pressed={theme === value} onClick={() => chooseTheme(value)}
              className={`inline-flex shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 flex-1 gap-1 border ${theme === value ? "border-primary bg-primary-tint text-on-primary-tint" : "border-line text-muted hover:border-primary"}`}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      </section>

      <section className="rounded-md border bg-panel p-6 flex flex-col gap-4 border-error/40">
        <h2 className="text-title text-on-error-tint dark:text-error">Danger zone</h2>
        <div className="flex flex-col items-start gap-3 py-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">Désactiver temporairement le compte</p><p className="text-[13px]/[18px] text-muted">Hide your profile and pause notifications until you sign back in.</p></div>
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-warning/30 bg-warning-tint text-on-warning-tint hover:opacity-90" onClick={() => openDialog("deactivate")}>Désactiver</button>
        </div>
        <div className="flex flex-col items-start gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">Delete account</p><p className="text-[13px]/[18px] text-muted">Permanently delete your account, interview history, and messages.</p></div>
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-error/30 bg-error-tint text-on-error-tint hover:bg-error hover:text-neutral-950" onClick={() => openDialog("delete")}>Delete account</button>
        </div>
      </section>

      <dialog ref={dialog} role="alertdialog" className="m-auto w-full max-w-md rounded-md border border-outline bg-panel p-6 text-ink backdrop:bg-slate-900/60" aria-labelledby="account-dialog-title" aria-describedby="account-dialog-description">
        <h2 id="account-dialog-title" className="mb-4 text-title">{selectedAction.title}</h2>
        <p id="account-dialog-description" className="mb-4 text-sm text-muted">{selectedAction.description}</p>
        {confirmationError && <p role="alert" className="mb-4 rounded-md bg-error-tint p-2 text-[13px]/[18px] text-on-error-tint">{confirmationError}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" onClick={() => dialog.current?.close()}>Cancel</button>
          <button type="button" className={`inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 ${action === "delete" ? "bg-error text-neutral-950" : "bg-warning text-neutral-950"}`} onClick={() => {
            setConfirmationError(action === "delete" ? "Account deletion is unavailable. Your account was not deleted." : "Deactivation is unavailable. Your account is still active.");
          }}>
            {selectedAction.confirm}
          </button>
        </div>
      </dialog>

      {notice && <div className="fixed right-6 bottom-6 z-50 flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-[13px]/[18px] text-canvas shadow-md dark:bg-track dark:text-ink" role={notice.error ? "alert" : "status"}>
        {notice.error ? <CircleAlert size={16} className="text-error" /> : <CircleCheck size={16} className="text-success" />} {notice.text}
      </div>}
    </main>
  );
}
