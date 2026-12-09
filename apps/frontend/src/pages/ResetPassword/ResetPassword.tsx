import { ArrowLeft, Check, CircleCheck, LoaderCircle, Lock, TriangleAlert } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router";

export default function ResetPassword({ reset }: { reset: (token: string, password: string) => Promise<"updated" | "invalid"> }) {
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
    { label: "One uppercase letter", met: /[A-Z]/.test(password) },
    { label: "One number", met: /[0-9]/.test(password) },
  ];

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (invalid || status === "saving") return;
    if (requirements.some(({ met }) => !met) || password !== confirm) {
      setError(requirements.some(({ met }) => !met) ? "Please check your password." : "Passwords do not match.");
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
    <main tabIndex={-1} className="rounded-md border border-line bg-panel relative mx-auto flex w-full max-w-md flex-col gap-6 p-5 sm:p-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className={`mb-1 grid size-9 place-items-center ${invalid ? "rounded-full bg-error-tint text-on-error-tint" : updated ? "rounded-full bg-success-tint text-on-success-tint" : "rounded-md bg-primary-tint text-on-primary-tint"}`}>
          {invalid ? <TriangleAlert size={20} /> : updated ? <Check size={20} /> : <Lock size={20} />}
        </span>
        <h1 className="text-subhead">{invalid ? "Reset link expired" : updated ? "Password updated" : "Set new password"}</h1>
        <p className="text-sm text-muted">{invalid
          ? "This password reset token is invalid or has expired. Request a new link to continue."
          : updated ? "Your password has been reset. You can now sign in with your new credentials."
          : "Choose a strong password for your TalentFit account."}</p>
      </div>
      {invalid && <Link to="/forgot-password" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90">Request New Link</Link>}
      {!invalid && !updated && (
        <>
          {error && <p role="alert" className="rounded-md border border-error/30 bg-error-tint px-4 py-2 text-[13px]/[18px] text-on-error-tint">{error}</p>}
          <form noValidate onSubmit={submit} className="flex flex-col gap-4">
            <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">New password
              <input type="password" autoComplete="new-password" required className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel" placeholder="Enter new password" value={password} onChange={(event) => setPassword(event.target.value)} disabled={status === "saving"} />
            </label>
            <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Confirm new password
              <input type="password" autoComplete="new-password" required className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel" placeholder="Re-enter new password" value={confirm} onChange={(event) => setConfirm(event.target.value)} disabled={status === "saving"} />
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
            <button type="submit" disabled={status === "saving"} className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90">
              {status === "saving" && <LoaderCircle size={16} className="motion-safe:animate-spin" />} {status === "saving" ? "Updating…" : "Reset Password"}
            </button>
          </form>
        </>
      )}
      <Link to="/sign-in" className={updated ? "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90" : "absolute top-full left-1/2 mt-4 inline-flex -translate-x-1/2 items-center gap-1 whitespace-nowrap text-sm font-medium text-muted hover:text-ink"}>
        {!updated && <ArrowLeft size={16} />} Back to Sign In
      </Link>
    </main>
  );
}
