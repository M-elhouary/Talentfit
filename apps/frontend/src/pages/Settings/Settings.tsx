import { CircleAlert, CircleCheck, Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { Theme } from "../../assets/components/ThemeButton";

const themes = [
  { value: "light", label: "Light mode", Icon: Sun },
  { value: "dark", label: "Dark mode", Icon: Moon },
  { value: "system", label: "System theme", Icon: Monitor },
] as const;

const accountActions = {
  password: {
    title: "Change password",
    description: "Password changes are unavailable.",
    confirm: "Change password",
  },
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
  const [action, setAction] = useState<keyof typeof accountActions>("password");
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

  return (
    <main className="stitch-page" tabIndex={-1}>
      <div>
        <h1 className="text-stitch-heading">Settings</h1>
        <p className="text-sm text-muted">Manage your account, security, and appearance.</p>
      </div>
      <section className="stitch-card flex flex-col gap-4">
        <h2 className="text-stitch-title">Account</h2>
        <form className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4" onSubmit={(event) => {
          event.preventDefault();
          setNotice({ text: "Email changes are unavailable.", error: true });
        }}>
          <label className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="text-stitch-label">Email address</span>
            <input type="email" required defaultValue={email} autoComplete="email" className="stitch-field" />
          </label>
          <button type="submit" className="stitch-button stitch-secondary self-start sm:self-auto">Change email</button>
        </form>
      </section>

      <section className="stitch-card flex flex-col gap-4">
        <h2 className="text-stitch-title">Security</h2>
        <div className="flex flex-col items-start gap-3 py-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-stitch-title-sm">Password</p><p className="text-stitch-small text-muted">Update your password to keep your account secure.</p></div>
          <button type="button" className="stitch-button stitch-secondary" onClick={() => openDialog("password")}>Change password</button>
        </div>
        <div className="flex flex-col items-start gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-stitch-title-sm">Session</p><p className="text-stitch-small text-muted">Sign out of TalentFit on this device.</p></div>
          <button type="button" className="stitch-button stitch-secondary" onClick={onSignOut} disabled={signingOut}>{signingOut ? "Signing out…" : "Sign out"}</button>
        </div>
        {signOutError && <p role="alert" className="text-stitch-small text-error">{signOutError}</p>}
      </section>

      <section className="stitch-card flex flex-col gap-4">
        <div><h2 className="text-stitch-title">Appearance</h2><p className="text-stitch-small text-muted">Choose how TalentFit looks on this device.</p></div>
        <div className="flex flex-wrap gap-2">
          {themes.map(({ value, label, Icon }) => (
            <button type="button" key={value} aria-pressed={theme === value} onClick={() => chooseTheme(value)}
              className={`stitch-button flex-1 gap-1 border ${theme === value ? "border-primary bg-primary-tint text-on-primary-tint" : "border-line text-muted hover:border-primary"}`}>
              <Icon size={16} /> {label}
            </button>
          ))}
        </div>
      </section>

      <section className="stitch-card flex flex-col gap-4 border-error/40">
        <h2 className="text-stitch-title text-on-error-tint dark:text-error">Danger zone</h2>
        <div className="flex flex-col items-start gap-3 py-1 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-stitch-title-sm">Désactiver temporairement le compte</p><p className="text-stitch-small text-muted">Hide your profile and pause notifications until you sign back in.</p></div>
          <button type="button" className="stitch-button border border-warning/30 bg-warning-tint text-on-warning-tint hover:opacity-90" onClick={() => openDialog("deactivate")}>Désactiver</button>
        </div>
        <div className="flex flex-col items-start gap-3 border-t border-line pt-4 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div><p className="text-stitch-title-sm">Delete account</p><p className="text-stitch-small text-muted">Permanently delete your account, interview history, and messages.</p></div>
          <button type="button" className="stitch-button border border-error/30 bg-error-tint text-on-error-tint hover:bg-error hover:text-neutral-950" onClick={() => openDialog("delete")}>Delete account</button>
        </div>
      </section>

      <dialog ref={dialog} role={action === "password" ? "dialog" : "alertdialog"} className="stitch-dialog" aria-labelledby="account-dialog-title" aria-describedby="account-dialog-description">
        <h2 id="account-dialog-title" className="mb-4 text-stitch-title">{selectedAction.title}</h2>
        <p id="account-dialog-description" className="mb-4 text-sm text-muted">{selectedAction.description}</p>
        {confirmationError && <p role="alert" className="mb-4 rounded-md bg-error-tint p-2 text-stitch-small text-on-error-tint">{confirmationError}</p>}
        <div className="flex justify-end gap-2">
          <button type="button" className="stitch-button stitch-secondary" onClick={() => dialog.current?.close()}>{action === "password" ? "Close" : "Cancel"}</button>
          {action !== "password" && (
            <button type="button" className={`stitch-button ${action === "delete" ? "bg-error text-neutral-950" : "bg-warning text-neutral-950"}`} onClick={() => {
              setConfirmationError(action === "delete" ? "Account deletion is unavailable. Your account was not deleted." : "Deactivation is unavailable. Your account is still active.");
            }}>
              {selectedAction.confirm}
            </button>
          )}
        </div>
      </dialog>

      {notice && <div className="stitch-toast" role={notice.error ? "alert" : "status"}>
        {notice.error ? <CircleAlert size={16} className="text-error" /> : <CircleCheck size={16} className="text-success" />} {notice.text}
      </div>}
    </main>
  );
}
