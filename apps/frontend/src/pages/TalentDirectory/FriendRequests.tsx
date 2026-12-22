import { useEffect, useState } from "react";
import { TalentContactLink } from "../../assets/components/TalentContactLink";
import { primaryButton, secondaryButton } from "../../assets/components/ui";
import { acceptTalentFriendRequest, dismissTalentFriendRequest, getTalentFriendRequests, type TalentFriendRequest } from "../../services/friendsApi";
import { requestErrorMessage } from "../../services/apiClient";

// Displays incoming and outgoing friend requests.
export default function FriendRequests({ onFriendshipChange }: { onFriendshipChange?: () => void }) {
  const [requests, setRequests] = useState<{ incoming: TalentFriendRequest[]; outgoing: TalentFriendRequest[] } | null>(null);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState(true);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([getTalentFriendRequests("incoming", signal), getTalentFriendRequests("outgoing", signal)])
      .then(([incoming, outgoing]) => {
        if (!signal.aborted) setRequests({ incoming, outgoing });
      }).catch((error: unknown) => {
        if (!signal.aborted) setLoadError(requestErrorMessage(error));
      }).finally(() => {
        if (!signal.aborted) setPending(false);
      });
    return () => controller.abort();
  }, [attempt]);

  // Retries loading the incoming and outgoing request lists.
  function refresh() {
    setPending(true);
    setLoadError("");
    setAttempt((value) => value + 1);
  }

  // Accepts, declines or cancels a friend request and refreshes the lists.
  async function manage(action: "accept" | "decline" | "cancel", id: string) {
    setPending(true);
    setActionError("");
    setNotice("");
    try {
      await (action === "accept" ? acceptTalentFriendRequest(id) : dismissTalentFriendRequest(id));
      setNotice({ accept: "Friend request accepted.", decline: "Friend request declined.", cancel: "Friend request canceled." }[action]);
      onFriendshipChange?.();
    } catch (error) {
      setActionError(requestErrorMessage(error));
    } finally {
      refresh();
    }
  }

  return (
    <div className="space-y-4">
      <button type="button" className={secondaryButton} disabled={pending} onClick={refresh}>{loadError ? "Retry" : "Refresh requests"}</button>
      {pending && <p role="status" className="text-sm text-muted">{requests ? "Updating requests…" : "Loading requests…"}</p>}
      {loadError && <p role="alert" className="text-sm text-error">{loadError}</p>}
      {actionError && <p role="alert" className="text-sm text-error">{actionError}</p>}
      {notice && <p role="status" className="text-sm text-ink">{notice}</p>}
      {requests && (["incoming", "outgoing"] as const).map((direction) => (
        <section key={direction} className="rounded-md border border-line bg-panel p-4">
          <h2 className="text-title">{direction === "incoming" ? "Incoming requests" : "Outgoing requests"}</h2>
          {requests[direction].length === 0 ? <p className="mt-2 text-sm text-muted">No {direction} requests.</p> : (
            <ul className="mt-2 divide-y divide-line">
              {requests[direction].map(({ id, profile, requesterId, recipientId }) => (
                <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div className="text-sm">
                    <TalentContactLink userId={direction === "incoming" ? requesterId : recipientId} profile={profile} />
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {direction === "incoming" ? (
                      <>
                        <button type="button" className={primaryButton} disabled={pending || Boolean(loadError)} onClick={() => void manage("accept", id)}>Accept</button>
                        <button type="button" className={secondaryButton} disabled={pending || Boolean(loadError)} onClick={() => void manage("decline", id)}>Decline</button>
                      </>
                    ) : (
                      <button type="button" className={secondaryButton} disabled={pending || Boolean(loadError)} onClick={() => void manage("cancel", id)}>Cancel request</button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </div>
  );
}
