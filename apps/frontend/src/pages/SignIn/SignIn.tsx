import { Link, useNavigate, useSearchParams } from "react-router";
import { useState } from "react";
import type { FormEvent } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { AuthMethodDivider, GoogleAuthButton } from "../../assets/components/GoogleAuthButton";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { authFieldLabel, authPageFrame, field, primaryButton, textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { requestErrorMessage } from "../../services/apiClient";
import { signIn } from "../../services/authApi";
import { isValidEmail } from "../../services/formValidation";
import SignUpTerms from "../SignUp/SignUpTerms";

// Converts a Google callback error code into readable text.
function googleOAuthErrorMessage(code: string | null) {
  if (code === "cancelled") return "Google sign-in was cancelled. You can try again.";
  if (code === "account_exists") return "An account already exists with this email. Sign in using your existing credentials.";
  if (code) return "Google sign-in failed. Please try again.";
  return "";
}

// Displays the password and Google sign-in form.
export default function SignIn() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [submitting, setSubmitting] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [error, setError] = useState(() => googleOAuthErrorMessage(params.get("googleOAuthError")));

  // Submits the sign-in form and opens the dashboard on success.
  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const values = new FormData(event.currentTarget);
    const email = String(values.get("email") ?? "").trim();
    if (!isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    setError("");
    setSubmitting(true);

    try {
      await signIn({
        email,
        password: String(values.get("password")),
      });
      navigate(talentRoutes.dashboard, { replace: true });
    } catch (requestError) {
      setError(requestErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={authPageFrame}>
      <AuthCard>
        <div>
          <h1 className="text-headline">Sign in</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Use the email address you verified when you created your account.</p>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <label className={authFieldLabel}>
            Email address
            <input className={field} name="email" type="email" autoComplete="email" required />
          </label>
          <label className={authFieldLabel}>
            Password
            <input className={field} name="password" type="password" autoComplete="current-password" required />
          </label>
          <Link to="/forgot-password" className={textLink + " justify-self-end text-sm"}>Forgot password?</Link>
          {error && <InlineNotice>{error}</InlineNotice>}
          <button type="submit" className={primaryButton + " min-h-11"} disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <div className="space-y-3">
          <AuthMethodDivider />
          <SignUpTerms id="google-sign-in-terms" accepted={acceptedTerms} onAcceptChange={(event) => setAcceptedTerms(event.target.checked)} />
          <GoogleAuthButton disabled={submitting || !acceptedTerms} />
        </div>
        <p className="text-sm text-muted">New to TalentFit? <Link to="/sign-up" className={textLink}>Create an account</Link></p>
      </AuthCard>
    </main>
  );
}
