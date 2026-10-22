// ============================================================================
// SCAFFOLD / TEST ONLY — placeholder frontend entrypoint.
//
// OWNER: frontend module team(s).
// Replace App with the real application shell/routing.
// ============================================================================
import React from "react";
import { createRoot } from "react-dom/client";
import App from "./App";

const container = document.getElementById("root");

if (!container) {
  throw new Error("Missing #root element");
}

createRoot(container).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
