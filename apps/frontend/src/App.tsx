// ============================================================================
// SCAFFOLD / TEST ONLY — placeholder page.
//
// It calls the backend through the nginx proxy (/api/health) so you can see
// at a glance whether frontend + backend + proxy are wired correctly.
//
// OWNER: frontend module team(s). Delete this file and build the real UI.
// ============================================================================
import { useEffect, useState } from "react";

type HealthResponse = {
  status: string;
  scaffold?: boolean;
  service?: string;
  timestamp?: string;
};

export default function App() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<HealthResponse>;
      })
      .then(setHealth)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : String(err)));
  }, []);

  return (
    <main
      style={{
        fontFamily: "system-ui, sans-serif",
        maxWidth: 560,
        margin: "80px auto",
        padding: "0 24px",
        lineHeight: 1.5,
      }}
    >
      <h1 style={{ marginBottom: 8 }}>Talentfit — scaffold</h1>
      <p style={{ marginTop: 0, color: "#555" }}>
        Placeholder page used to verify the Docker setup. Replace it with the real app.
      </p>

      <section
        style={{
          marginTop: 24,
          padding: 16,
          border: "1px solid #ddd",
          borderRadius: 8,
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: 16 }}>Backend health via /api/health</h2>

        {health && (
          <p style={{ margin: 0, color: "green" }}>
            ✅ Backend responded: <code>{health.status}</code>
            {health.service ? <> ({health.service})</> : null}
          </p>
        )}

        {error && (
          <p style={{ margin: 0, color: "crimson" }}>
            ❌ Could not reach the backend: <code>{error}</code>
          </p>
        )}

        {!health && !error && <p style={{ margin: 0 }}>Checking…</p>}
      </section>
    </main>
  );
}
