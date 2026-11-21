import { authRequest } from "./authApi";
import { useState, type FormEvent } from "react";
import { FormInput, PasswordInput, RegistrationFields } from "./FormFields";

type Props = {
  onConnect: () => void;
  initialRole?: "talent" | "company";
  initialSignup?: boolean;
};

export default function ConnectForm({ onConnect, initialRole = "talent", initialSignup = false }: Props) {
  const [signup, setSignup] = useState(initialSignup);
  const [role, setRole] = useState(initialRole);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const title = signup ? "Create an account" : "Sign in";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const path = signup ? `register/${role}` : "login";
    setError("");
    setBusy(true);

    try {
      const user = await authRequest(path, data);
      if (!user) throw new Error("Please sign in again.");
      form.reset();
      onConnect();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unable to connect.");
    } finally {
      setBusy(false);
    }
  }

  function switchForm() {
    setSignup(!signup);
    setError("");
  }

  return (
    <section className="w-full max-w-md">
      <h1 className="text-center text-3xl font-semibold">{title}</h1>
      <p className="mt-2 text-center text-sm text-gray-500">Welcome to TalentFit.</p>
      <form onSubmit={submit} className="mt-7">
        <fieldset disabled={busy} className="space-y-5 disabled:opacity-60">
          {signup && (
            <>
              <label className="block text-sm">
                Account type
                <select value={role} onChange={event => { setRole(event.target.value as "talent" | "company"); setError(""); }} className="mt-2 w-full rounded-md border border-gray-300 p-3 dark:border-gray-700 dark:bg-gray-900">
                  <option value="talent">Talent</option>
                  <option value="company">Company</option>
                </select>
              </label>
              <RegistrationFields key={role} role={role} />
            </>
          )}
          <FormInput label="Email address" name="email" type="email" autoComplete="email" />
          <PasswordInput key={String(signup)} signup={signup} />
          {error && <p role="alert" className="text-sm text-red-600 dark:text-red-400">{error}</p>}
          <button type="submit" className="w-full rounded-md bg-primary p-3 text-sm text-white hover:bg-indigo-700">
            {busy ? "Connecting…" : title}
          </button>
        </fieldset>
      </form>
      <p className="mt-6 text-center text-sm text-gray-500">
        {signup ? "Already have an account?" : "New to TalentFit?"}{" "}
        <button disabled={busy} onClick={switchForm} className="text-primary hover:underline dark:text-indigo-300">
          {signup ? "Sign in" : "Create an account"}
        </button>
      </p>
    </section>
  );
}
