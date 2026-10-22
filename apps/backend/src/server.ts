// ============================================================================
// SCAFFOLD / TEST ONLY — placeholder backend entrypoint.
//
// Purpose: prove that the prod and dev Docker stacks build, start and pass
// their healthchecks. It only exposes GET /api/health.
//
// OWNER: backend module team(s).
// Replace this with the real Express server (routes, auth, DB access, etc.).
// Keep a /api/health route returning 200 — both compose files depend on it.
// ============================================================================
import express from "express";

const app = express();

app.disable("x-powered-by");

app.get("/api/health", (_req, res) => {
  res.status(200).json({
    status: "ok",
    scaffold: true,
    service: "backend",
    timestamp: new Date().toISOString(),
  });
});

// SCAFFOLD: a single placeholder route for the frontend to talk to.
app.get("/api/scaffold/ping", (_req, res) => {
  res.status(200).json({ pong: true, scaffold: true });
});

const port = Number(process.env.PORT ?? 3000);

app.listen(port, "0.0.0.0", () => {
  console.log(`[scaffold] backend listening on port ${port}`);
});
