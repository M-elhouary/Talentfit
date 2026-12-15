import { Link } from "react-router";
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { authFieldLabel, authPageFrame, field, primaryButton, textLink } from "../../assets/components/ui";
import { authErrorMessage, signUp } from "../../services/api";

const minimumPasswordLength = 8;
const passwordPattern = "(?=.*[A-Z])(?=.*[0-9]).*";
const passwordRequirements = "Use at least 8 characters, including an uppercase letter and a number.";
const validPasswordPattern = new RegExp(`^${passwordPattern}$`);

export default function SignUp() {
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formValid, setFormValid] = useState(false);
  const [showTermsError, setShowTermsError] = useState(false);
  const [error, setError] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");

  function handleFormChange(event: FormEvent<HTMLFormElement>) {
    setFormValid(event.currentTarget.matches(":valid"));
  }

  function handleTermsChange(event: ChangeEvent<HTMLInputElement>) {
    const checked = event.currentTarget.checked;
    setAcceptedTerms(checked);
    if (checked) setShowTermsError(false);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!acceptedTerms) {
      setShowTermsError(true);
      return;
    }

    const values = new FormData(event.currentTarget);
    const password = String(values.get("password") ?? "");
    if (password.length < minimumPasswordLength || !validPasswordPattern.test(password)) {
      setError(passwordRequirements);
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const result = await signUp({
        firstName: String(values.get("firstName")).trim(),
        lastName: String(values.get("lastName")).trim(),
        email: String(values.get("email")).trim(),
        password,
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
    <main className={authPageFrame}>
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
            <form
              onSubmit={handleSubmit}
              onChange={handleFormChange}
              className="grid gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={authFieldLabel}>
                  First name
                  <input className={field} name="firstName" autoComplete="given-name" required maxLength={100} />
                </label>
                <label className={authFieldLabel}>
                  Last name
                  <input className={field} name="lastName" autoComplete="family-name" required maxLength={100} />
                </label>
              </div>
              <label className={authFieldLabel}>
                Email address
                <input className={field} name="email" type="email" autoComplete="email" required />
              </label>
              <label className={authFieldLabel}>
                Password
                <input
                  className={field}
                  name="password"
                  type="password"
                  autoComplete="new-password"
                  minLength={minimumPasswordLength}
                  pattern={passwordPattern}
                  required
                  aria-describedby="sign-up-password-help"
                />
              </label>
              <p id="sign-up-password-help" className="-mt-2 text-xs text-muted">{passwordRequirements}</p>
              {error && <InlineNotice>{error}</InlineNotice>}
              <div>
                <div className="flex items-start gap-2">
                  <input
                    id="sign-up-terms"
                    type="checkbox"
                    checked={acceptedTerms}
                    required
                    onChange={handleTermsChange}
                    onInvalid={() => setShowTermsError(true)}
                    aria-invalid={showTermsError || undefined}
                    aria-describedby={showTermsError ? "sign-up-terms-error" : undefined}
                    className="mt-0.5 size-4 shrink-0 accent-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                  />
                  <label htmlFor="sign-up-terms" className="text-xs leading-5 text-muted">
                    I agree to the{" "}
                    <Link to="/terms" target="_blank" rel="noopener noreferrer" className={textLink + " underline"}>Terms of Service</Link>
                    {" "}and acknowledge the{" "}
                    <Link to="/privacy" target="_blank" rel="noopener noreferrer" className={textLink + " underline"}>Privacy Policy</Link>.
                  </label>
                </div>
                {showTermsError && <p id="sign-up-terms-error" role="alert" className="mt-1 text-xs text-error">
                  Agree to the Terms of Service and acknowledge the Privacy Policy to create your account.
                </p>}
              </div>
              <button type="submit" className={primaryButton + " min-h-11"} disabled={submitting || !acceptedTerms || !formValid}>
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
