import { CircleCheck, FileText, Monitor, Moon, Settings as SettingsIcon, ShieldAlert, ShieldCheck, Sun } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { LegalLinks } from "../../assets/components/LegalLinks";
import type { Theme } from "../../assets/components/ThemeButton";
import { requestErrorMessage } from "../../services/apiClient";
import { deactivateAccount, deleteAccount, requestPasswordReset } from "../../services/authApi";
import AccountEmail from "./AccountEmail";
import SettingsHeading from "./SettingsHeading";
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

// Displays account, security, appearance and legal settings.
export default function Settings({ email, theme, onThemeChange, onSignOut, signingOut, signOutError, onAccountClosed }: Props) {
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

  // Changes the selected theme and displays a confirmation.
  function chooseTheme(nextTheme: Theme) {
    onThemeChange(nextTheme);
    setNotice("Theme updated on this device");
  }

  // Requests a password reset email for the signed-in user.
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

  // Closes the account confirmation dialog and clears errors.
  function closeAccountDialog() {
    if (updatingAccount) return;
    accountDialog.current?.close();
    setAccountAction(null);
    setAccountError("");
  }

  // Submits the confirmed account deactivation or deletion.
  async function confirmAccountAction() {
    if (!accountAction || updatingAccount) return;
    setUpdatingAccount(true);
    setAccountError("");
    try {
      await accountAction.request();
      onAccountClosed();
    } catch (error) {
      setAccountError(requestErrorMessage(error));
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
          <AccountEmail email={email} signingOut={signingOut} />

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

      <section aria-labelledby="settings-legal" className={styles.section}>
        <SettingsHeading id="settings-legal" title="Legal documents" Icon={FileText} />
        <LegalLinks />
      </section>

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
