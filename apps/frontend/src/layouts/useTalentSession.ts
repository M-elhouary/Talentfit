import { useCallback, useEffect, useState } from "react";
import { requestErrorMessage } from "../services/apiClient";
import { getSession, signOut } from "../services/authApi";

type SessionState = { status: "loading" | "signed-out" } | { status: "ready"; email: string; id: string } | { status: "error"; message: string };

// Loads the current session and handles sign-out and retry.
export function useTalentSession(refreshAccountOnFocus: boolean, onSessionReady: (userId: string) => void) {
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const userId = session.status === "ready" ? session.id : null;

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      if (!user) {
        setSession({ status: "signed-out" });
        return;
      }
      onSessionReady(user.id);
      setSession({ status: "ready", email: user.email, id: user.id });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSession({ status: "error", message: requestErrorMessage(error) });
    });
    return () => controller.abort();
  }, [attempt, onSessionReady]);

  useEffect(() => {
    if (!userId || !refreshAccountOnFocus) return;
    let request: AbortController | undefined;

    // Refreshes the displayed email from the current session.
    function refreshAccountEmail() {
      request?.abort();
      const controller = new AbortController();
      request = controller;

      void getSession(controller.signal).then((user) => {
        if (!user || user.id !== userId || controller.signal.aborted) return;
        setSession((current) => current.status === "ready" && current.id === user.id && current.email !== user.email
          ? { ...current, email: user.email }
          : current);
      }).catch(() => {
        // Keep the last known address available if the session refresh fails.
      });
    }

    refreshAccountEmail();
    window.addEventListener("focus", refreshAccountEmail);
    return () => {
      request?.abort();
      window.removeEventListener("focus", refreshAccountEmail);
    };
  }, [refreshAccountOnFocus, userId]);

  // Marks the client session as signed out.
  const closeSession = useCallback(() => {
    setSession({ status: "signed-out" });
  }, []);

  // Ends the backend session and updates the client state.
  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      closeSession();
    } catch (error) {
      setSignOutError(requestErrorMessage(error));
      setSigningOut(false);
    }
  }

  // Retries loading the current session.
  function retrySession() {
    setSession({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  return { session, userId, handleSignOut, signingOut, signOutError, closeSession, retrySession };
}
