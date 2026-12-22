import { ArrowLeft, Check, CircleCheck, LoaderCircle, Lock, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";
import { compactFormLabel, primaryFormAction } from "../../assets/components/ui";
import { recoveryStyles } from "../../layouts/recoveryStyles";

// Displays the form for setting a new password.
export default function ResetPassword({ reset }: { reset: (token: string, password: string) => Promise<"updated" | "invalid"> }) {
  const [params] = useSearchParams();
  const tokens = params.getAll("token");
  const token = tokens.length === 1 ? tokens[0].trim() : "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"form" | "saving" | "updated" | "invalid">("form");
  const [error, setError] = useState("");
  const invalid = !token || token.length > 4096 || status === "invalid";
  const updated = status === "updated";
  const requirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
  ];

  let heading = "Set new password";
  let description = "Choose a strong password for your TalentFit account.";
  let iconStyle = "rounded-md bg-primary-tint text-on-primary-tint";
  let Icon = Lock;

  if (invalid) {
    heading = "Reset link expired";
    description = "This password reset token is invalid or has expired. Request a new link to continue.";
    iconStyle = "rounded-full bg-error-tint text-on-error-tint";
    Icon = TriangleAlert;
  } else if (updated) {
    heading = "Password updated";
    description = "Your password has been reset. You can now sign in with your new credentials.";
    iconStyle = "rounded-full bg-success-tint text-on-success-tint";
    Icon = Check;
  }

  // Validates the new password and submits the reset request.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalid || status === "saving") return;
    if (requirements.some(({ met }) => !met)) {
      setError("Please check your password.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }
    setStatus("saving");
    setError("");
    try {
      setStatus(await reset(token, password));
      setPassword("");
      setConfirm("");
    } catch {
      setStatus("form");
      setError("Could not reset your password. Please try again.");
    }
  }

  return (
    <main tabIndex={-1} className={recoveryStyles.card + " relative"}>
      <div className={recoveryStyles.heading}>
        <span className={`${recoveryStyles.statusIcon} ${iconStyle}`}><Icon size={20} /></span>
        <h1 className="text-subhead">{heading}</h1>
        <p className="text-sm text-muted">{description}</p>
      </div>
      {invalid && <Link to="/forgot-password" className={primaryFormAction}>Request New Link</Link>}
      {!invalid && !updated && (
        <>
          {error && <p role="alert" className={recoveryStyles.error}>{error}</p>}
          <form noValidate onSubmit={submit} className={recoveryStyles.form}>
            <label className={compactFormLabel}>New password
              <input type="password" autoComplete="new-password" required className={recoveryStyles.field} placeholder="Enter new password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={status === "saving"} />
            </label>
            <label className={compactFormLabel}>Confirm new password
              <input type="password" autoComplete="new-password" required className={recoveryStyles.field} placeholder="Re-enter new password" value={confirm} onChange={(event) => setConfirm(event.target.value)} disabled={status === "saving"} />
            </label>
            <div className="flex flex-col gap-1 rounded-md bg-inset p-4">
              <p className="mb-1 text-xs font-medium tracking-[0.1px]">Password requirements</p>
              {requirements.map(({ label, met }) => (
                <p className={`flex items-center gap-1 text-[13px]/[18px] ${met ? "text-success" : "text-muted"}`} key={label}>
                  <CircleCheck size={14} /> {label}
                  <span className="sr-only">{met ? "Met" : "Not met"}</span>
                </p>
              ))}
            </div>
            <button type="submit" disabled={status === "saving"} className={primaryFormAction}>
              {status === "saving" && <LoaderCircle size={16} className="motion-safe:animate-spin" />} {status === "saving" ? "Updating…" : "Reset Password"}
            </button>
          </form>
        </>
      )}
      <Link to="/sign-in" className={updated ? primaryFormAction : "absolute top-full left-1/2 mt-4 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap text-sm font-medium text-muted hover:text-ink"}>
        {!updated && <ArrowLeft size={16} />} Back to Sign In
      </Link>
    </main>
  );
}
