import { useState, type FormEvent } from 'react';

export default function AuthPage() {
  const params = new URLSearchParams(window.location.search);
  const path = window.location.pathname;
  const [mode, setMode] = useState(path.startsWith('/sign-up') || params.get('mode') === 'sign-up' ? 'sign-up' : 'sign-in');
  const [role, setRole] = useState(path.endsWith('/company') || params.get('type') === 'company' ? 'company' : 'talent');
  const [notice, setNotice] = useState('');
  const isSignIn = mode === 'sign-in';

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setNotice('Authentication is not connected yet. Your information has not been sent.');
  }

  return (
    <section className="auth">
      <h1>{isSignIn ? 'Sign in' : 'Create an account'}</h1>
      <div className="actions">
        <button type="button" className="secondary" aria-pressed={isSignIn} onClick={() => { setMode('sign-in'); setNotice(''); }}>Sign in</button>
        <button type="button" className="secondary" aria-pressed={!isSignIn} onClick={() => { setMode('sign-up'); setNotice(''); }}>Register</button>
      </div>
      <form onSubmit={submit}>
        {!isSignIn && (
          <>
            <label>Account type
              <select value={role} onChange={event => setRole(event.target.value)}>
                <option value="talent">Talent</option>
                <option value="company">Company</option>
              </select>
            </label>
            <label>Full name<input name="name" autoComplete="name" required /></label>
            {role === 'company' && <label>Company name<input name="companyName" autoComplete="organization" required /></label>}
          </>
        )}
        <label>{!isSignIn && role === 'company' ? 'Work email' : 'Email address'}<input type="email" name="email" autoComplete="email" required /></label>
        <label>Password<input type="password" name="password" autoComplete={isSignIn ? 'current-password' : 'new-password'} minLength={isSignIn ? undefined : 8} required /></label>
        <button type="submit">{isSignIn ? 'Sign in' : 'Create account'}</button>
        {notice && <p role="status">{notice}</p>}
      </form>
    </section>
  );
}
