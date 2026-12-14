import { CircleCheck, Monitor, Moon, Settings as SettingsIcon, ShieldAlert, ShieldCheck, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { InlineNotice } from "../../assets/components/InlineNotice";
import type { Theme } from "../../assets/components/ThemeButton";
import { compactFormLabel } from "../../assets/components/ui";
import { authErrorMessage, deactivateAccount, deleteAccount, requestEmailChange, requestPasswordReset } from "../../services/api";
import { settingsStyles as styles } from "./settingsStyles";

const themes = [
  { value: "light", label: "Light mode", Icon: Sun },
  { value: "dark", label: "Dark mode", Icon: Moon },
  { value: "system", label: "System theme", Icon: Monitor },
] as const;

const accountActions = [
  {
    label: "Deactivate account",
    description: "Sign out and temporarily deactivate your account. Sign in again to reactivate it.",
    request: deactivateAccount,
  },
  {
    label: "Delete account",
    description: "Permanently delete your TalentFit account. This action cannot be undone.",
    request: deleteAccount,
  },
] as const;

type AccountAction = (typeof accountActions)[number];
type EmailChange =
  | { status: "idle" | "sending" }
  | { status: "error"; message: string }
  | { status: "sent"; email: string };

type Props = {
  email: string;
  theme: Theme;
  onThemeChange: (theme: Theme) => void;
  onSignOut: () => Promise<void>;
  signingOut: boolean;
  signOutError: string;
  onAccountClosed: () => void;
};

function SettingsHeading({ id, title, Icon, description }: { id: string; title: string; Icon: LucideIcon; description?: string }) {
  return (
    <div className={styles.heading}>
      <span className={styles.headingIcon}><Icon size={18} aria-hidden="true" /></span>
      <div className="min-w-0">
        <h2 id={id} className={styles.title}>{title}</h2>
        {description && <p className={styles.muted}>{description}</p>}
      </div>
    </div>
  );
}

export default function Settings({ email, theme, onThemeChange, onSignOut, signingOut, signOutError, onAccountClosed }: Props) {
  const [emailChange, setEmailChange] = useState<EmailChange>({ status: "idle" });
  const [passwordReset, setPasswordReset] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [notice, setNotice] = useState("");
  const accountDialog = useRef<HTMLDialogElement>(null);
  const [accountAction, setAccountAction] = useState<AccountAction | null>(null);
  const [updatingAccount, setUpdatingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    if (accountAction) accountDialog.current?.showModal();
  }, [accountAction]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(""), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  async function handleEmailChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emailChange.status === "sending" || signingOut) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const newEmail = String(fields.get("newEmail") ?? "").trim().toLowerCase();
    const currentPassword = String(fields.get("currentPassword") ?? "");
    if (newEmail === email.toLowerCase()) {
      setEmailChange({ status: "error", message: "Enter an email address different from your current one." });
      return;
    }

    setEmailChange({ status: "sending" });
    try {
      await requestEmailChange(newEmail, currentPassword);
      form.reset();
      setEmailChange({ status: "sent", email: newEmail });
    } catch (error) {
      setEmailChange({ status: "error", message: authErrorMessage(error) });
    }
  }

  function chooseTheme(nextTheme: Theme) {
    onThemeChange(nextTheme);
    setNotice("Theme updated on this device");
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

  function closeAccountDialog() {
    if (updatingAccount) return;
    accountDialog.current?.close();
    setAccountAction(null);
    setAccountError("");
  }

  async function confirmAccountAction() {
    if (!accountAction || updatingAccount) return;
    setUpdatingAccount(true);
    setAccountError("");
    try {
      await accountAction.request();
      onAccountClosed();
    } catch (error) {
      setAccountError(authErrorMessage(error));
      setUpdatingAccount(false);
    }
  }

  return (
    <main className={styles.frame} tabIndex={-1}>
      <header className={styles.hero}>
        <span className={styles.pageIcon}><SettingsIcon size={20} aria-hidden="true" /></span>
        <div className="min-w-0">
          <h1 className="text-subhead sm:text-headline">Settings</h1>
          <p className={styles.muted}>Manage your account, security, and appearance.</p>
        </div>
      </header>

      <div className={styles.grid}>
        <div className="grid min-w-0 gap-4">
          <section aria-labelledby="settings-account" className={styles.section}>
            <SettingsHeading id="settings-account" title="Account" Icon={UserRound} />
            <div className="rounded-lg border border-line bg-inset/60 px-3 py-2.5">
              <p className="text-xs font-medium text-muted">Current email address</p>
              <p className="mt-1 text-sm font-medium wrap-anywhere">{email}</p>
            </div>
            <form className="space-y-3" onSubmit={handleEmailChange}>
              <fieldset className="grid min-w-0 gap-3 sm:grid-cols-2" disabled={emailChange.status === "sending" || signingOut}>
                <label className={compactFormLabel + " min-w-0"}>
                  <span>New email address</span>
                  <input name="newEmail" type="email" required maxLength={254} autoComplete="email" className={styles.field} />
                </label>
                <label className={compactFormLabel + " min-w-0"}>
                  <span>Current password</span>
                  <input name="currentPassword" type="password" required maxLength={1024} autoComplete="current-password" className={styles.field} />
                </label>
              </fieldset>
              <p className={styles.muted}>Confirm the change using the link sent to your new email address.</p>
              {emailChange.status === "error" && <InlineNotice>{emailChange.message}</InlineNotice>}
              {emailChange.status === "sent" && (
                <div className="wrap-anywhere">
                  <InlineNotice tone="success">
                    {emailChange.email === email.toLowerCase() ? "Your email address has been updated." : `Check ${emailChange.email} for a confirmation link.`}
                  </InlineNotice>
                </div>
              )}
              <button type="submit" className={styles.action} disabled={emailChange.status === "sending" || signingOut}>
                {emailChange.status === "sending" ? "Sending…" : "Change email"}
              </button>
            </form>
          </section>

          <section aria-labelledby="settings-security" className={styles.section}>
            <SettingsHeading id="settings-security" title="Security" Icon={ShieldCheck} />
            <div className={styles.row + " border-t border-line pt-4"}>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Password</p>
                <p className={styles.muted}>Send a password reset link to your account email.</p>
              </div>
              <button type="button" className={styles.action} onClick={sendPasswordReset} disabled={passwordReset === "sending"}>
                {passwordReset === "sending" ? "Sending…" : "Change password"}
              </button>
            </div>
            {passwordReset === "sent" && <InlineNotice tone="success">Check your inbox for a password reset link.</InlineNotice>}
            {passwordReset === "error" && <InlineNotice>Could not request a reset link. Please try again.</InlineNotice>}
            <div className={styles.row + " border-t border-line pt-4"}>
              <div className="min-w-0">
                <p className="text-sm font-semibold">Session</p>
                <p className={styles.muted}>Sign out of TalentFit on this device.</p>
              </div>
              <button type="button" className={styles.action} onClick={onSignOut} disabled={signingOut}>
                {signingOut ? "Signing out…" : "Sign out"}
              </button>
            </div>
            {signOutError && <InlineNotice>{signOutError}</InlineNotice>}
          </section>
        </div>

        <div className="grid min-w-0 gap-4">
          <section aria-labelledby="settings-appearance" className={styles.section}>
            <SettingsHeading id="settings-appearance" title="Appearance" Icon={Sun} description="Choose how TalentFit looks on this device." />
            <div className="grid grid-cols-3 gap-2" role="group" aria-label="Color theme">
              {themes.map(({ value, label, Icon }) => (
                <button type="button" key={value} aria-pressed={theme === value} onClick={() => chooseTheme(value)}
                  className={`${styles.themeChoice} ${theme === value ? styles.themeSelected : styles.themeIdle}`}>
                  <Icon size={16} aria-hidden="true" /> {label}
                </button>
              ))}
            </div>
          </section>

          <section aria-labelledby="settings-controls" className={styles.section}>
            <SettingsHeading id="settings-controls" title="Account controls" Icon={ShieldAlert} />
            {accountActions.map((action) => (
              <div key={action.label} className="space-y-3 border-t border-line pt-4">
                <p className={styles.muted}>{action.description}</p>
                <button type="button" className={action.request === deleteAccount ? styles.dangerAction : styles.action}
                  disabled={signingOut} onClick={() => setAccountAction(action)}>
                  {action.label}
                </button>
              </div>
            ))}
          </section>
        </div>
      </div>

      {accountAction && (
        <dialog
          ref={accountDialog}
          aria-labelledby="account-action-title"
          aria-describedby="account-action-description"
          className={styles.dialog}
          onCancel={(event) => {
            event.preventDefault();
            closeAccountDialog();
          }}
        >
          <h2 id="account-action-title" className="text-title">{accountAction.label}?</h2>
          <p id="account-action-description" className={styles.muted + " mt-2"}>{accountAction.description}</p>
          {accountError && <p role="alert" className="mt-4 rounded-md bg-error-tint px-4 py-2 text-sm text-on-error-tint">{accountError}</p>}
          <div className="mt-6 flex flex-wrap justify-end gap-2">
            <button type="button" className={styles.action} onClick={closeAccountDialog} disabled={updatingAccount}>Cancel</button>
            <button type="button" className={styles.dangerAction} onClick={confirmAccountAction} disabled={updatingAccount}>
              {updatingAccount ? "Please wait…" : accountAction.label}
            </button>
          </div>
        </dialog>
      )}

      {notice && <div className="fixed inset-x-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-line bg-panel px-4 py-3 text-sm text-ink shadow-md sm:right-6 sm:left-auto" role="status">
        <CircleCheck size={16} className="shrink-0 text-success" aria-hidden="true" /> {notice}
      </div>}
    </main>
  );
}
