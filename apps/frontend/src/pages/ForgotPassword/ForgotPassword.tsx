import { ArrowLeft, KeyRound, LoaderCircle, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";

export default function ForgotPassword({ requestLink }: { requestLink?: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError("Please enter a valid email address.");
      return;
    }
    if (!requestLink) {
      setError("Password recovery is currently unavailable.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await requestLink(email.trim());
      setSent(true);
    } catch {
      setError("Could not request a reset link. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main tabIndex={-1} className="stitch-card mx-auto flex w-full max-w-md flex-col gap-6 p-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className={`mb-1 grid size-9 place-items-center ${sent ? "rounded-full bg-success-tint text-on-success-tint" : "rounded-md bg-primary-tint text-on-primary-tint"}`}>
          {sent ? <MailCheck size={20} /> : <KeyRound size={20} />}
        </span>
        <h1 className="text-stitch-subheading">{sent ? "Check your inbox" : "Forgot password?"}</h1>
        <p className="text-sm text-muted">{sent
          ? "If an account exists for this email address, you’ll receive a password reset link."
          : "Enter your email address and we will send you a link to reset your password."}</p>
      </div>
      {sent ? (
        <button type="button" className="cursor-pointer text-stitch-small text-primary hover:underline" onClick={() => { setEmail(""); setSent(false); }}>Use a different email</button>
      ) : (
        <>
          {error && <p role="alert" className="rounded-md border border-error/30 bg-error-tint px-4 py-2 text-stitch-small text-on-error-tint">{error}</p>}
          <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
            <label className="flex flex-col gap-1 text-stitch-label">Email address
              <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="stitch-field bg-panel" placeholder="alex@example.dev" disabled={sending} />
            </label>
            <button type="submit" disabled={sending} className="stitch-button stitch-primary">
              {sending && <LoaderCircle size={16} className="motion-safe:animate-spin" />} {sending ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        </>
      )}
      <div className="text-center"><Link to="/sign-in" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> Back to Sign In</Link></div>
    </main>
  );
}
