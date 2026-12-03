import { ArrowLeft, Check, CircleCheck, LoaderCircle, Lock, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";

export default function ResetPassword({ reset }: { reset?: (token: string, password: string) => Promise<"updated" | "invalid"> }) {
  const [params] = useSearchParams();
  const tokens = params.getAll("token");
  const token = tokens.length === 1 && tokens[0].trim() ? tokens[0] : "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [status, setStatus] = useState<"form" | "saving" | "updated" | "invalid">("form");
  const [error, setError] = useState("");
  const invalid = !token || status === "invalid";
  const updated = status === "updated";
  const requirements = [
    { label: "At least 8 characters", met: password.length >= 8 },
    { label: "One letter", met: /[A-Za-z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
  ];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalid || status === "saving") return;
    if (requirements.some(({ met }) => !met) || password !== confirm) {
      setError(requirements.some(({ met }) => !met) ? "Please check your password." : "Passwords do not match.");
      return;
    }
    if (!reset) {
      setError("Password reset is currently unavailable.");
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
    <main tabIndex={-1} className="stitch-card relative mx-auto flex w-full max-w-md flex-col gap-6 p-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className={`mb-1 grid size-9 place-items-center ${invalid ? "rounded-full bg-error-tint text-on-error-tint" : updated ? "rounded-full bg-success-tint text-on-success-tint" : "rounded-md bg-primary-tint text-on-primary-tint"}`}>
          {invalid ? <TriangleAlert size={20} /> : updated ? <Check size={20} /> : <Lock size={20} />}
        </span>
        <h1 className="text-stitch-subheading">{invalid ? "Reset link expired" : updated ? "Password updated" : "Set new password"}</h1>
        <p className="text-sm text-muted">{invalid
          ? "This password reset token is invalid or has expired. Request a new link to continue."
          : updated ? "Your password has been reset. You can now sign in with your new credentials."
          : "Choose a strong password for your TalentFit account."}</p>
      </div>
      {invalid && <Link to="/forgot-password" className="stitch-button stitch-primary">Request New Link</Link>}
      {!invalid && !updated && (
        <>
          {error && <p role="alert" className="rounded-md border border-error/30 bg-error-tint px-4 py-2 text-stitch-small text-on-error-tint">{error}</p>}
          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-stitch-label">New password
              <input type="password" autoComplete="new-password" required className="stitch-field bg-panel" placeholder="Enter new password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={status === "saving"} />
            </label>
            <label className="flex flex-col gap-1 text-stitch-label">Confirm new password
              <input type="password" autoComplete="new-password" required className="stitch-field bg-panel" placeholder="Re-enter new password" value={confirm} onChange={(event) => setConfirm(event.target.value)} disabled={status === "saving"} />
            </label>
            <div className="flex flex-col gap-1 rounded-md bg-inset p-4">
              <p className="mb-1 text-stitch-label">Password requirements</p>
              {requirements.map(({ label, met }) => (
                <p className={`flex items-center gap-1 text-stitch-small ${met ? "text-success" : "text-muted"}`} key={label}>
                  <CircleCheck size={14} /> {label}
                  <span className="sr-only">{met ? "Met" : "Not met"}</span>
                </p>
              ))}
            </div>
            <button type="submit" disabled={status === "saving"} className="stitch-button stitch-primary">
              {status === "saving" && <LoaderCircle size={16} className="motion-safe:animate-spin" />} {status === "saving" ? "Updating…" : "Reset Password"}
            </button>
          </form>
        </>
      )}
      <Link to="/sign-in" className={updated ? "stitch-button stitch-primary" : "absolute top-full left-1/2 mt-4 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap text-sm font-medium text-muted hover:text-ink"}>
        {!updated && <ArrowLeft size={16} />} Back to Sign In
      </Link>
    </main>
  );
}
