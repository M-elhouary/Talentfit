import { UserRound } from "lucide-react";
import { useState, type FormEvent } from "react";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { compactFormLabel } from "../../assets/components/ui";
import { requestErrorMessage } from "../../services/apiClient";
import { requestEmailChange } from "../../services/authApi";
import { isValidEmail } from "../../services/formValidation";
import SettingsHeading from "./SettingsHeading";
import { settingsStyles as styles } from "./settingsStyles";

type EmailChange =
  | { status: "idle" | "sending" }
  | { status: "error"; message: string }
  | { status: "sent"; email: string };

// Displays the current email and the email change form.
export default function AccountEmail({ email, signingOut }: { email: string; signingOut: boolean }) {
  const [emailChange, setEmailChange] = useState<EmailChange>({ status: "idle" });

  // Requests verification of a new email address.
  async function handleEmailChange(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (emailChange.status === "sending" || signingOut) return;

    const form = event.currentTarget;
    const fields = new FormData(form);
    const newEmail = String(fields.get("newEmail") ?? "").trim().toLowerCase();
    const currentPassword = String(fields.get("currentPassword") ?? "");
    if (!isValidEmail(newEmail) || newEmail.length > 254) {
      setEmailChange({ status: "error", message: "Enter a valid email address of at most 254 characters." });
      return;
    }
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
      setEmailChange({ status: "error", message: requestErrorMessage(error) });
    }
  }

  return (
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
  );
}
