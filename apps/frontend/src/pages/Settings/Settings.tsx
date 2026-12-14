import { CircleAlert, CircleCheck, Monitor, Moon, Settings as SettingsIcon, ShieldAlert, ShieldCheck, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { InlineNotice } from "../../assets/components/InlineNotice";
import type { Theme } from "../../assets/components/ThemeButton";
import { compactFormLabel } from "../../assets/components/ui";
import { authErrorMessage, deactivateAccount, deleteAccount, requestPasswordReset } from "../../services/api";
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
  const [passwordReset, setPasswordReset] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [notice, setNotice] = useState<{ text: string; error: boolean } | null>(null);
  const accountDialog = useRef<HTMLDialogElement>(null);
  const [accountAction, setAccountAction] = useState<AccountAction | null>(null);
  const [updatingAccount, setUpdatingAccount] = useState(false);
  const [accountError, setAccountError] = useState("");

  useEffect(() => {
    if (accountAction) accountDialog.current?.showModal();
  }, [accountAction]);

  useEffect(() => {
    if (!notice) return;
    const timeout = window.setTimeout(() => setNotice(null), 4000);
    return () => window.clearTimeout(timeout);
  }, [notice]);

  function handleEmailChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice({ text: "Email changes are unavailable.", error: true });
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
            <form className="flex min-w-0 flex-col gap-3 sm:flex-row sm:items-end" onSubmit={handleEmailChange}>
              <label className={compactFormLabel + " min-w-0 flex-1"}>
                <span>Email address</span>
                <input type="email" required defaultValue={email} autoComplete="email" className={styles.field} />
              </label>
              <button type="submit" className={styles.action + " self-start sm:self-auto"}>Change email</button>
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

      {notice && <div className="fixed inset-x-4 bottom-4 z-50 flex items-center gap-2 rounded-lg border border-line bg-panel px-4 py-3 text-sm text-ink shadow-md sm:right-6 sm:left-auto" role={notice.error ? "alert" : "status"}>
        {notice.error ? <CircleAlert size={16} className="shrink-0 text-error" aria-hidden="true" /> : <CircleCheck size={16} className="shrink-0 text-success" aria-hidden="true" />} {notice.text}
      </div>}
    </main>
  );
}
