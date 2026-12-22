import { ArrowLeft, KeyRound, LoaderCircle, MailCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { Link } from "react-router";
import { compactFormLabel, primaryFormAction } from "../../../assets/components/ui";
import { recoveryStyles } from "../../../layouts/recoveryStyles";
import { isValidEmail } from "../../../services/formValidation";

// Displays the form for requesting a password reset link.
export default function ForgotPassword({ requestLink }: { requestLink: (email: string) => Promise<void> }) {
  const [email, setEmail] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  // Clears the email and returns to the request form.
  function useDifferentEmail() {
    setEmail("");
    setSent(false);
  }

  // Validates the email and requests a password reset link.
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const address = email.trim();
    if (!isValidEmail(address)) {
      setError("Please enter a valid email address.");
      return;
    }
    setSending(true);
    setError("");
    try {
      await requestLink(address);
      setSent(true);
    } catch {
      setError("Could not request a reset link. Please try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <main tabIndex={-1} className={recoveryStyles.card}>
      <div className={recoveryStyles.heading}>
        <span className={`${recoveryStyles.statusIcon} ${sent ? "rounded-full bg-success-tint text-on-success-tint" : "rounded-md bg-primary-tint text-on-primary-tint"}`}>
          {sent ? <MailCheck size={20} /> : <KeyRound size={20} />}
        </span>
        <h1 className="text-subhead">{sent ? "Check your inbox" : "Forgot password?"}</h1>
        <p className="text-sm text-muted">{sent
          ? "If an account exists for this email address, you’ll receive a password reset link."
          : "Enter your email address and we will send you a link to reset your password."}</p>
      </div>
      {sent ? (
        <button type="button" className="cursor-pointer text-[13px]/[18px] text-primary hover:underline" onClick={useDifferentEmail}>Use a different email</button>
      ) : (
        <>
          {error && <p role="alert" className={recoveryStyles.error}>{error}</p>}
          <form noValidate className={recoveryStyles.form} onSubmit={submit}>
            <label className={compactFormLabel}>Email address
              <input type="email" required autoComplete="email" value={email} onChange={(event) => setEmail(event.target.value)} className={recoveryStyles.field} placeholder="alex@example.dev" disabled={sending} />
            </label>
            <button type="submit" disabled={sending} className={primaryFormAction}>
              {sending && <LoaderCircle size={16} className="motion-safe:animate-spin" />} {sending ? "Sending…" : "Send Reset Link"}
            </button>
          </form>
        </>
      )}
      <div className="text-center"><Link to="/sign-in" className="inline-flex items-center gap-1 text-sm font-medium text-muted hover:text-ink"><ArrowLeft size={16} /> Back to Sign In</Link></div>
    </main>
  );
}
