import { Link, useNavigate } from "react-router";
import { useState } from "react";
import type { FormEvent } from "react";
import AuthCard from "../../assets/components/AuthCard";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { field, primaryButton, textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { authErrorMessage, signIn } from "../../services/api";

export default function SignIn() {
  const navigate = useNavigate();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    setError("");
    setSubmitting(true);

    try {
      const user = await signIn({
        email: String(values.get("email")).trim(),
        password: String(values.get("password")),
      });
      navigate(user.role === "TALENT" ? talentRoutes.dashboard : "/", { replace: true });
    } catch (requestError) {
      setError(authErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-lg px-6 py-12 lg:py-16">
      <AuthCard>
        <div>
          <h1 className="text-headline">Sign in</h1>
          <p className="mt-2 text-sm leading-6 text-muted">Use the email address you verified when you created your account.</p>
        </div>
        <form onSubmit={handleSubmit} className="grid gap-4">
          <label className="grid gap-1.5 text-sm font-medium">
            Email address
            <input className={field} name="email" type="email" autoComplete="email" required />
          </label>
          <label className="grid gap-1.5 text-sm font-medium">
            Password
            <input className={field} name="password" type="password" autoComplete="current-password" required />
          </label>
          <Link to="/forgot-password" className={textLink + " justify-self-end text-sm"}>Forgot password?</Link>
          {error && <InlineNotice>{error}</InlineNotice>}
          <button type="submit" className={primaryButton + " min-h-11"} disabled={submitting}>
            {submitting ? "Signing in…" : "Sign in"}
          </button>
        </form>
        <p className="text-sm text-muted">New to TalentFit? <Link to="/sign-up" className={textLink}>Create an account</Link></p>
      </AuthCard>
    </main>
  );
}
