import { Link } from "react-router";
import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { AuthMethodDivider, GoogleAuthButton } from "../../assets/components/GoogleAuthButton";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { authFieldLabel, authPageFrame, field, primaryButton, textLink } from "../../assets/components/ui";
import { requestErrorMessage } from "../../services/apiClient";
import { signUp } from "../../services/authApi";
import { emailPattern, isValidEmail, isValidName } from "../../services/formValidation";
import SignUpTerms from "./SignUpTerms";

const minimumPasswordLength = 8;
const passwordPattern = "(?=.*[A-Z])(?=.*[0-9]).*";
const passwordRequirements = "Use at least 8 characters, including an uppercase letter and a number.";
const validPasswordPattern = new RegExp(`^${passwordPattern}$`);

// Checks the password length, uppercase letter and number rules.
function isValidPassword(password: string) {
  return password.length >= minimumPasswordLength && validPasswordPattern.test(password);
}

// Displays the registration form and manages its validation.
export default function SignUp() {
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [formValid, setFormValid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [validationError, setValidationError] = useState("");
  const [showTermsError, setShowTermsError] = useState(false);
  const [error, setError] = useState("");
  const [registeredEmail, setRegisteredEmail] = useState("");

  // Refreshes the registration form validation state.
  function handleFormChange(event: FormEvent<HTMLFormElement>) {
    const form = event.currentTarget;
    const values = new FormData(form);
    const firstName = String(values.get("firstName") ?? "");
    const lastName = String(values.get("lastName") ?? "");
    const email = String(values.get("email") ?? "");
    if ((firstName && !isValidName(firstName)) || (lastName && !isValidName(lastName))) {
      setValidationError("Enter a valid first and last name.");
    } else if (email && !isValidEmail(email)) {
      setValidationError("Enter a valid email address.");
    } else {
      setValidationError("");
    }
    setFormValid(form.matches(":valid") && isValidName(firstName) && isValidName(lastName) && isValidEmail(email));
  }

  // Updates the password and its validation feedback.
  function handlePasswordChange(event: ChangeEvent<HTMLInputElement>) {
    const password = event.currentTarget.value;
    setPasswordInvalid(password !== "" && !isValidPassword(password));
  }

  // Updates whether the user has accepted the legal terms.
  function handleTermsChange(event: ChangeEvent<HTMLInputElement>) {
    const checked = event.currentTarget.checked;
    setAcceptedTerms(checked);
    if (checked) setShowTermsError(false);
  }

  // Validates the registration form and creates an account.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!acceptedTerms) {
      setShowTermsError(true);
      return;
    }

    const values = new FormData(event.currentTarget);
    const firstName = String(values.get("firstName") ?? "").trim();
    const lastName = String(values.get("lastName") ?? "").trim();
    const email = String(values.get("email") ?? "").trim();
    const password = String(values.get("password") ?? "");
    if (!isValidName(firstName) || !isValidName(lastName)) {
      setValidationError("Enter a valid first and last name.");
      return;
    }
    if (!isValidEmail(email)) {
      setValidationError("Enter a valid email address.");
      return;
    }
    if (!isValidPassword(password)) {
      setPasswordInvalid(true);
      setError(passwordRequirements);
      return;
    }

    setError("");
    setSubmitting(true);

    try {
      const result = await signUp({
        firstName,
        lastName,
        email,
        password,
      });
      if (result.emailVerificationRequired !== true || !result.user?.email) {
        throw new Error("TalentFit returned an unexpected registration response. Try again in a moment.");
      }
      setRegisteredEmail(result.user.email);
    } catch (requestError) {
      setError(requestErrorMessage(requestError));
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
              <p className="mt-2 text-sm leading-6 text-muted">Verify your email address to finish setting up your account.</p>
            </div>
            <form
              onSubmit={handleSubmit}
              onChange={handleFormChange}
              className="grid gap-4"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <label className={authFieldLabel}>
                  First name
                  <input className={field} name="firstName" autoComplete="given-name" required maxLength={100} pattern=".*\S.*" />
                </label>
                <label className={authFieldLabel}>
                  Last name
                  <input className={field} name="lastName" autoComplete="family-name" required maxLength={100} pattern=".*\S.*" />
                </label>
              </div>
              <label className={authFieldLabel}>
                Email address
                <input className={field} name="email" type="email" autoComplete="email" required pattern={emailPattern.source} />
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
                  onChange={handlePasswordChange}
                  aria-invalid={passwordInvalid || undefined}
                  aria-describedby="sign-up-password-help"
                />
              </label>
              <p id="sign-up-password-help" className={`-mt-2 text-xs ${passwordInvalid ? "text-on-error-tint dark:text-red-400" : "text-muted"}`}>
                {passwordRequirements}
              </p>
              {(validationError || error) && <InlineNotice>{validationError || error}</InlineNotice>}
              <SignUpTerms accepted={acceptedTerms} showError={showTermsError}
                onAcceptChange={handleTermsChange} onInvalid={() => setShowTermsError(true)} />
              <button type="submit" className={primaryButton + " min-h-11"} disabled={submitting || !acceptedTerms || !formValid}>
                {submitting ? "Creating account…" : "Create account"}
              </button>
            </form>
            <div className="space-y-3">
              <AuthMethodDivider />
              <GoogleAuthButton disabled={submitting || !acceptedTerms} />
            </div>
            <p className="text-sm text-muted">Already have an account? <Link to="/sign-in" className={textLink}>Sign in</Link></p>
          </>
        )}
      </AuthCard>
    </main>
  );
}
