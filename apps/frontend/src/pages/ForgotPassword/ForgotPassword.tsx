import { ArrowLeft, KeyRound, LoaderCircle, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";

export default function ForgotPassword({ requestLink }: { requestLink: (email: string) => Promise<void> }) {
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
    <main tabIndex={-1} className="rounded-md border border-line bg-panel mx-auto flex w-full max-w-md flex-col gap-6 p-5 sm:p-8">
      <div className="flex flex-col items-center gap-1 text-center">
        <span className={`mb-1 grid size-9 place-items-center ${sent ? "rounded-full bg-success-tint text-on-success-tint" : "rounded-md bg-primary-tint text-on-primary-tint"}`}>
          {sent ? <MailCheck size={20} /> : <KeyRound size={20} />}
        </span>
        <h1 className="text-subhead">{sent ? "Check your inbox" : "Forgot password?"}</h1>
        <p className="text-sm text-muted">{sent
          ? "If an account exists for this email address, you’ll receive a password reset link."
          : "Enter your email address and we will send you a link to reset your password."}</p>
      </div>
      {sent ? (
        <button type="button" className="cursor-pointer text-[13px]/[18px] text-primary hover:underline" onClick={() => { setEmail(""); setSent(false); }}>Use a different email</button>
      ) : (
        <>
          {error && <p role="alert" className="rounded-md border border-error/30 bg-error-tint px-4 py-2 text-[13px]/[18px] text-on-error-tint">{error}</p>}
          <form noValidate className="flex flex-col gap-4" onSubmit={submit}>
            <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Email address
              <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel" placeholder="alex@example.dev" disabled={sending} />
            </label>
            <button type="submit" disabled={sending} className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90">
              {sending && <LoaderCircle size={16} className="motion-safe:animate-spin" />} {sending ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        </>
      )}
      <div className="text-center"><Link to="/sign-in" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> Back to Sign In</Link></div>
    </main>
  );
}
