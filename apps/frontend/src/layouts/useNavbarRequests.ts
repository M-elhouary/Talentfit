import { useEffect, useState } from "react";
import { acceptTalentFriendRequest, dismissTalentFriendRequest, getTalentFriendRequests, type TalentFriendRequest } from "../services/friendsApi";
import { requestErrorMessage } from "../services/apiClient";

// Loads friend requests and manages their actions in the navbar.
export function useNavbarRequests(friendshipVersion: number, onFriendshipChange: () => void) {
  const [requests, setRequests] = useState<TalentFriendRequest[] | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [pendingRequestId, setPendingRequestId] = useState<string | null>(null);
  const [requestLoadError, setRequestLoadError] = useState("");
  const [requestActionError, setRequestActionError] = useState("");
  const [requestNotice, setRequestNotice] = useState("");

  // Triggers another request for incoming invitations.
  function refreshRequests() {
    setRefresh((value) => value + 1);
  }

  useEffect(() => {
    // Refreshes friendship data while the page is visible.
    function refreshVisibleRequests() {
      if (document.visibilityState !== "visible") return;
      onFriendshipChange();
    }
    const interval = window.setInterval(refreshVisibleRequests, 15_000);
    window.addEventListener("focus", refreshVisibleRequests);
    document.addEventListener("visibilitychange", refreshVisibleRequests);
    return () => {
      window.clearInterval(interval);
      window.removeEventListener("focus", refreshVisibleRequests);
      document.removeEventListener("visibilitychange", refreshVisibleRequests);
    };
  }, [onFriendshipChange]);

  useEffect(() => {
    if (pendingRequestId) return;
    const controller = new AbortController();
    getTalentFriendRequests("incoming", controller.signal).then((incoming) => {
      if (controller.signal.aborted) return;
      setRequests(incoming);
      setRequestLoadError("");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setRequestLoadError(requestErrorMessage(error));
    });
    return () => controller.abort();
  }, [refresh, pendingRequestId, friendshipVersion]);

  // Accepts or declines an incoming friend request.
  async function respondToRequest(requestId: string, accept: boolean) {
    if (pendingRequestId) return;
    setRequestActionError("");
    setRequestNotice("");
    setPendingRequestId(requestId);
    try {
      if (accept) await acceptTalentFriendRequest(requestId);
      else await dismissTalentFriendRequest(requestId);
      setRequests((incoming) => incoming?.filter(({ id }) => id !== requestId) ?? null);
      setRequestNotice(accept ? "Friend request accepted." : "Friend request declined.");
    } catch (error) {
      setRequestActionError(requestErrorMessage(error));
    } finally {
      setPendingRequestId(null);
      onFriendshipChange();
    }
  }

  return { requests, pendingRequestId, requestLoadError, requestActionError, requestNotice, refreshRequests, respondToRequest };
}
