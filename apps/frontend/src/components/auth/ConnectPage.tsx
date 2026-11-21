import { useEffect, useState } from "react";
import { authRequest } from "./authApi";
import ConnectHeader from "./ConnectHeader";
import ConnectForm from "./ConnectForm";

type Props = {
  theme: "light" | "dark";
  setTheme: (theme: "light" | "dark") => void;
  initialRole?: "talent" | "company";
  initialSignup?: boolean;
  onConnect: () => void;
};

export default function ConnectPage({ theme, setTheme, initialRole, initialSignup, onConnect }: Props) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    window.scrollTo(0, 0);
    let active = true;
    authRequest("session")
      .then(user => { if (active && user) onConnect(); })
      .catch(() => { if (active) setError("Couldn't check your session. Please sign in again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [onConnect]);

  return (
    <div className="flex min-h-screen flex-col bg-white text-gray-700 dark:bg-gray-950 dark:text-white">
      <ConnectHeader theme={theme} setTheme={setTheme} />
      <main className="flex flex-1 items-center justify-center p-5 py-12">
        {loading ? <p role="status">Checking your session…</p> : (
          <div className="w-full max-w-md">
            {error && <p role="alert" className="mb-4 text-sm text-red-600">{error}</p>}
            <ConnectForm initialRole={initialRole} initialSignup={initialSignup} onConnect={onConnect} />
          </div>
        )}
      </main>
    </div>
  );
}
