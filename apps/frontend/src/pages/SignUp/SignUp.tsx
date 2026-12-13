import { Link } from "react-router";
import { useState } from "react";
import type { FormEvent } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { field, primaryButton, textLink } from "../../assets/components/ui";
import { authErrorMessage, signUp } from "../../services/api";

export default function SignUp() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError("");
    setSubmitting(true);

    try {
      const result = await signUp({
        firstName: String(values.get("firstName")).trim(),
        lastName: String(values.get("lastName")).trim(),
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
      });
      if (result.emailVerificationRequired !== true || !result.user?.email) {
        throw new Error("TalentFit returned an unexpected registration response. Try again in a moment.");
      }
      setRegisteredEmail(result.user.email);
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-12 lg:py-16">
      <AuthCard>
        {registeredEmail ? (
          <div role="status">
            <h1 className="text-headline">Check your email</h1>
            <p className="mt-3 text-sm leading-6 text-muted">
              A verification email was requested for <strong className="break-all">{registeredEmail}</strong>.
              Open the link in the email, then sign in.
            </p>
            <Link to="/sign-in" className={primaryButton + " mt-5 min-h-11"}>Go to sign in</Link>
          </div>
        ) : (
          <>
            <div>
              <h1 className="text-headline">Create an account</h1>
              <p className="mt-2 text-sm leading-6 text-muted">Verify your email address to finish setting up your Talent account.</p>
            </div>
            <form onSubmit={handleSubmit} className="grid gap-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="grid gap-1.5 text-sm font-medium">
                  First name
                  <input className={field} name="firstName" autoComplete="given-name" required maxLength={100} />
                </label>
                <label className="grid gap-1.5 text-sm font-medium">
                  Last name
                  <input className={field} name="lastName" autoComplete="family-name" required maxLength={100} />
                </label>
              </div>
              <label className="grid gap-1.5 text-sm font-medium">
                Email address
                <input className={field} name="email" type="email" autoComplete="email" required />
              </label>
              <label className="grid gap-1.5 text-sm font-medium">
                Password
                <input
                  className={field}
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  aria-describedby="sign-up-password-help"
                />
              </label>
              <p id="sign-up-password-help" className="-mt-2 text-xs text-muted">Use at least 8 characters, including a letter and a number.</p>
              {error && <p role="alert" className="rounded-md bg-error-tint p-3 text-sm text-on-error-tint">{error}</p>}
              <p className="text-xs leading-5 text-muted">
                Review the{" "}
                <Link to="/terms" target="_blank" rel="noopener noreferrer" className={textLink}>Terms of Service</Link>
                {" "}and{" "}
                <Link to="/privacy" target="_blank" rel="noopener noreferrer" className={textLink}>Privacy Policy</Link>.
                {" "}Both links open in a new tab.
              </p>
              <button type="submit" className={primaryButton + " min-h-11"} disabled={submitting}>
                {submitting ? "Creating account…" : "Create account"}
              </button>
            </form>
            <p className="text-sm text-muted">Already have an account? <Link to="/sign-in" className={textLink}>Sign in</Link></p>
          </>
        )}
      </AuthCard>
    </main>
  );
}
