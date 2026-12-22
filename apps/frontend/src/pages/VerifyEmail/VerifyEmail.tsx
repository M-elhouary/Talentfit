import { Link } from "react-router";
import { useState } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { authPageFrame, primaryButton, textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { requestErrorMessage } from "../../services/apiClient";
import { confirmEmailChange, verifyEmail } from "../../services/authApi";

// Removes the verification token and purpose from the browser URL.
function clearVerificationLink(changingEmail: boolean) {
  const url = new URL(window.location.href);
  url.searchParams.delete("token");
  if (changingEmail) url.searchParams.delete("purpose");
  window.history.replaceState(window.history.state, "", url);
}

// Displays email verification and email change confirmation.
export default function VerifyEmail() {
  const [params] = useState(() => new URLSearchParams(window.location.search));
  const tokens = params.getAll("token");
  const token = tokens.length === 1 ? tokens[0] : "";
  const validToken = /^[A-Za-z0-9_-]{43}$/.test(token);
  const changingEmail = params.get("purpose") === "email-change";
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  // Verifies the email token and displays the result.
  async function handleVerify() {
    if (!validToken || submitting) return;
    setError("");
    setSubmitting(true);

    try {
      if (changingEmail) await confirmEmailChange(token);
      else await verifyEmail(token);
      setVerified(true);
      clearVerificationLink(changingEmail);
    } catch (requestError) {
      setError(requestErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className={authPageFrame}>
      <AuthCard>
        {verified ? (
          <div role="status">
            <h1 className="text-headline">{changingEmail ? "Email address changed" : "Email verified"}</h1>
            <p className="mt-2 text-sm text-muted">
              {changingEmail ? "Use your new email address the next time you sign in." : "You can now sign in with your email address and password."}
            </p>
            <Link to={changingEmail ? talentRoutes.settings : "/sign-in"} className={primaryButton + " mt-5 min-h-11"}>
              {changingEmail ? "Continue" : "Sign in"}
            </Link>
          </div>
        ) : (
          <div>
            <h1 className="text-headline">{changingEmail ? "Confirm your email change" : "Verify your email address"}</h1>
            {validToken ? (
              <>
                <p className="mt-2 text-sm text-muted">
                  {changingEmail ? "Confirm that you want to use this email address for your TalentFit account." : "Confirm that this email address belongs to you."}
                </p>
                {error && <div className="mt-4"><InlineNotice>{error}</InlineNotice></div>}
                <button type="button" onClick={handleVerify} disabled={submitting} className={primaryButton + " mt-5 min-h-11"}>
                  {submitting ? "Verifying…" : changingEmail ? "Confirm email change" : "Verify email"}
                </button>
              </>
            ) : (
              <p role="alert" className="mt-2 text-sm text-muted">{tokens.length ? "This verification link is invalid." : "This link is missing a verification token."} Open the full link from your email.</p>
            )}
            <p className="mt-4 text-sm"><Link to="/sign-in" className={textLink}>Back to sign in</Link></p>
          </div>
        )}
      </AuthCard>
    </main>
  );
}
