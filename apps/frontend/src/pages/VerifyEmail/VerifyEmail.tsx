import { Link } from "react-router";
import { useState } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { primaryButton, textLink } from "../../assets/components/ui";
import { authErrorMessage, verifyEmail } from "../../services/api";

export default function VerifyEmail() {
  const [token] = useState(() => new URLSearchParams(window.location.search).get("token") ?? "");
  const [submitting, setSubmitting] = useState(false);
  const [verified, setVerified] = useState(false);
  const [error, setError] = useState("");

  async function handleVerify() {
    setError("");
    setSubmitting(true);

    try {
      await verifyEmail(token);
      setVerified(true);
      const url = new URL(window.location.href);
      url.searchParams.delete("token");
      window.history.replaceState(null, "", url);
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-12 lg:py-16">
      <AuthCard>
        {verified ? (
          <div role="status">
            <h1 className="text-headline">Email verified</h1>
            <p className="mt-2 text-sm text-muted">You can now sign in with your email address and password.</p>
            <Link to="/sign-in" className={primaryButton + " mt-5 min-h-11"}>Sign in</Link>
          </div>
        ) : (
          <div>
            <h1 className="text-headline">Verify your email address</h1>
            {token ? (
              <>
                <p className="mt-2 text-sm text-muted">Confirm that this email address belongs to you.</p>
                {error && <p role="alert" className="mt-4 rounded-md bg-error-tint p-3 text-sm text-on-error-tint">{error}</p>}
                <button type="button" onClick={handleVerify} disabled={submitting} className={primaryButton + " mt-5 min-h-11"}>
                  {submitting ? "Verifying…" : "Verify email"}
                </button>
              </>
            ) : (
              <p role="alert" className="mt-2 text-sm text-muted">This link is missing a verification token. Open the full link from your email.</p>
            )}
            <p className="mt-4 text-sm"><Link to="/sign-in" className={textLink}>Back to sign in</Link></p>
          </div>
        )}
      </AuthCard>
    </main>
  );
}
