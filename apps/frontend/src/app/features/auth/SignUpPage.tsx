import { useState, type FormEvent } from "react";
import { SIGN_UP_FIELDS, type AccountType } from "./authFields";
import BrandLogo from "../../../components/BrandLogo";
import "../../../styles/sign-up.css";

function Icon({ name }: { name: "mail" | "lock" | "eye" | "person" | "company" | "arrow" }) {
  const paths = {
    mail: <><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 6 9 7 9-7" /></>,
    lock: <><rect x="5" y="10" width="14" height="11" rx="2" /><path d="M8 10V7a4 4 0 0 1 8 0v3M12 14v3" /></>,
    eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    person: <><circle cx="12" cy="7" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>,
    company: <><rect x="3" y="3" width="18" height="18" rx="4" /><path d="M12 7v10M7 12h10" /></>,
    arrow: <path d="M5 12h14m-6-6 6 6-6 6" />,
  };
  return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg>;
}

export default function AuthPage({ mode }: { mode: "sign-in" | "sign-up" }) {
  const [role, setRole] = useState<AccountType>(() => new URLSearchParams(window.location.search).get("type") === "company" ? "company" : "talent");
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState("");
  const isSignIn = mode === "sign-in";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice(isSignIn
      ? "Sign in is not available yet. Authentication is still being connected."
      : "Account creation is not available yet. Authentication is still being connected.");
  }

  return (
    <main className="tf-auth">
      <header className="tf-auth-navbar">
        <a href="/" aria-label="TalentFit home"><BrandLogo /></a>
        <nav aria-label="Main navigation">
          <a className="tf-auth-nav-action" href={`/${isSignIn ? "sign-up" : "sign-in"}?type=${role}`}>{isSignIn ? "Sign up" : "Sign in"}</a>
        </nav>
      </header>
      <section className="tf-auth-story" aria-label="About TalentFit">
        <div className="tf-auth-story-copy">
          <p className="tf-auth-eyebrow">{role === "company" ? "A BETTER WAY TO DISCOVER TALENT" : "A BETTER WAY TO GROW"}</p>
          <h1>{role === "company" ? <>Discover talent<br />See their skills<br /><span>Build your team</span></> : <>Build skills<br />Prove talent<br /><span>Get noticed</span></>}</h1>
          <p className="tf-auth-description">{role === "company" ? "Create practical challenges, explore how candidates solve real problems, and connect with the people who can move your team forward." : "Practice with purpose, create meaningful work, and connect with the teams looking for what you do best."}</p>
        </div>
        <div className="tf-auth-story-footer"><span>LEARN BY DOING</span><i aria-hidden="true" /><span>GROW BY SHOWING</span></div>
      </section>

      <section className="tf-auth-form-panel" aria-labelledby="auth-heading">
        <div className="tf-auth-form-wrap">
          <header>
            <p className="tf-auth-eyebrow">FOR {role.toUpperCase()}</p>
            <h2 id="auth-heading">{isSignIn ? "Welcome back" : "Create your account"}</h2>
            <p className="tf-auth-subtitle">{isSignIn ? "Sign in to continue with TalentFit." : "Your next chapter starts with TalentFit."}</p>
          </header>

          <div className="tf-auth-roles" role="group" aria-label="Account type">
            {(["talent", "company"] as const).map((type) => (
              <button key={type} type="button" aria-pressed={role === type} className={`tf-auth-role ${role === type ? "is-selected" : ""}`} onClick={() => { setRole(type); setNotice(""); }}>
                <Icon name={type === "talent" ? "person" : "company"} />
                <span><strong>{type === "talent" ? "Talent" : "Company"}</strong><small>{type === "talent" ? "Developers & candidates" : "Recruiters & teams"}</small></span>
              </button>
            ))}
          </div>

          <form onSubmit={handleSubmit} className="tf-auth-form">
            {!isSignIn && SIGN_UP_FIELDS[role].filter(field => field.type !== "email" && field.type !== "password").map(field => (
              <label className="tf-auth-field" key={field.id} htmlFor={field.id}>{field.label}
                <span className="tf-auth-input"><input id={field.id} name={field.name} type={field.type} autoComplete={field.autoComplete} placeholder={field.placeholder} required={field.required} /></span>
              </label>
            ))}
            <label className="tf-auth-field" htmlFor="auth-email">{role === "company" ? "Work email" : "Email address"}
              <span className="tf-auth-input"><Icon name="mail" /><input id="auth-email" name="email" type="email" autoComplete="email" placeholder={role === "company" ? "you@company.com" : "you@example.com"} required /></span>
            </label>
            <label className="tf-auth-field" htmlFor="auth-password">Password
              <span className="tf-auth-input"><Icon name="lock" /><input id="auth-password" name="password" type={showPassword ? "text" : "password"} autoComplete={isSignIn ? "current-password" : "new-password"} placeholder={isSignIn ? "Enter your password" : "At least 8 characters"} minLength={isSignIn ? undefined : 8} required /><button type="button" className="tf-auth-eye" aria-label={showPassword ? "Hide password" : "Show password"} aria-pressed={showPassword} onClick={() => setShowPassword(!showPassword)}><Icon name="eye" /></button></span>
            </label>
            {isSignIn && <div className="tf-auth-options"><button type="button" onClick={() => setNotice("Password recovery is not available yet. It still needs backend integration.")}>Forgot password?</button></div>}
            {notice && <p className="tf-auth-notice" role="status">{notice}</p>}
            <button className="tf-auth-submit" type="submit">{isSignIn ? "Sign in" : role === "company" ? "Create company account" : "Create account"}<Icon name="arrow" /></button>
          </form>
          <p className="tf-auth-switch">{isSignIn ? "Don't have an account?" : "Already have an account?"} <a href={`/${isSignIn ? "sign-up" : "sign-in"}?type=${role}`}>{isSignIn ? "Create account" : "Sign in"}</a></p>
          <p className="tf-auth-footnote">{role === "company" ? "Build your team through meaningful work." : "Build your future, one skill at a time."}</p>
        </div>
      </section>
    </main>
  );
}
