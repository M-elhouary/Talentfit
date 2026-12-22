import { UserRoundPlus, UserRoundX } from "lucide-react";
import { useEffect, useState } from "react";
import { primaryButton, secondaryButton } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { acceptTalentFriendRequest, dismissTalentFriendRequest, getTalentFriendRequests, getTalentFriends, removeTalentFriend, sendTalentFriendRequest } from "../../services/friendsApi";
import { requestErrorMessage } from "../../services/apiClient";
import { useNavigate } from "react-router";
import { talentMessaging } from "../../services/messagesApi";

type FriendState =
  | { status: "loading" | "available" | "friends" }
  | { status: "error"; message: string }
  | { status: "incoming" | "outgoing"; requestId: string };



// Displays friendship actions and the message button for a profile.
export default function ProfileFriendAction({ talentId, friendshipVersion, onFriendshipChange }: {
  talentId: string;
  friendshipVersion: number;
  onFriendshipChange: () => void;
}) {
  const [connection, setConnection] = useState<FriendState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState("");

  useEffect(() => {
    if (submitting) return;
    const controller = new AbortController();
    const { signal } = controller;
    Promise.all([
      getTalentFriends(signal),
      getTalentFriendRequests("incoming", signal),
      getTalentFriendRequests("outgoing", signal),
    ]).then(([friends, incoming, outgoing]) => {
      if (signal.aborted) return;
      const userId = talentId.toLowerCase();
      const outgoingRequest = outgoing.find(({ recipientId }) => recipientId === userId);
      const incomingRequest = incoming.find(({ requesterId }) => requesterId === userId);
      if (friends.some((friend) => friend.userId === userId)) setConnection({ status: "friends" });
      else if (outgoingRequest) setConnection({ status: "outgoing", requestId: outgoingRequest.id });
      else if (incomingRequest) setConnection({ status: "incoming", requestId: incomingRequest.id });
      else setConnection({ status: "available" });
    }).catch((error: unknown) => {
      if (!signal.aborted) setConnection({ status: "error", message: requestErrorMessage(error) });
    });
    return () => controller.abort();
  }, [talentId, attempt, friendshipVersion, submitting]);

  // Retries checking the friendship status.
  function reload() {
    setConnection({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  // Sends, accepts, declines, cancels or removes a friendship.
  async function updateRequest(response?: "accept" | "decline") {
    if (submitting) return;
    setActionError("");
    setSubmitting(true);
    try {
      if (connection.status === "incoming" && response) {
        if (response === "accept") {
          await acceptTalentFriendRequest(connection.requestId);
          setConnection({ status: "friends" });
        } else {
          await dismissTalentFriendRequest(connection.requestId);
          setConnection({ status: "available" });
        }
      } else if (connection.status === "outgoing") {
        await dismissTalentFriendRequest(connection.requestId);
        setConnection({ status: "available" });
      } else if (connection.status === "friends") {
        await removeTalentFriend(talentId);
        setConnection({ status: "available" });
      } else if (connection.status === "available") {
        const { id } = await sendTalentFriendRequest(talentId);
        setConnection({ status: "outgoing", requestId: id });
      }
    } catch (error) {
      setActionError(requestErrorMessage(error));
      reload();
    } finally {
      setSubmitting(false);
      onFriendshipChange();
    }
  }

  const canUpdate = connection.status === "available" || connection.status === "outgoing" || connection.status === "friends";
  const label = {
    loading: "Checking friendship…",
    available: "Add Friend",
    outgoing: "Cancel Request",
    incoming: "Accept",
    friends: "Remove Friend",
    error: "Retry",
  }[connection.status];
  const Icon = connection.status === "outgoing" || connection.status === "friends" ? UserRoundX : UserRoundPlus;
  const error = connection.status === "error" ? connection.message : actionError;

  const navigate = useNavigate();
  const [openingChat, setOpeningChat] = useState(false);

  // Starts a conversation with the viewed user and opens the inbox.
  async function openConversation() {
    if(openingChat) return;

    setOpeningChat(true);
    setActionError("");

    try{
      const conversation = await talentMessaging.start(talentId);

      navigate(`${talentRoutes.messages}?conversation=${conversation.id}&focus=1`);
    }
    catch (error){
      setActionError(requestErrorMessage(error));
    }
  }

  return (
    <div className="space-y-1" aria-busy={submitting || connection.status === "loading"}>
      {connection.status === "incoming" ? (
        <div className="flex flex-wrap gap-2" role="group" aria-label="Friend request">
          <button type="button" className={primaryButton} disabled={submitting} onClick={() => void updateRequest("accept")}>{label}</button>
          <button type="button" className={secondaryButton} disabled={submitting} onClick={() => void updateRequest("decline")}>Decline</button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <button type="button" className={`${secondaryButton} whitespace-nowrap focus-visible:outline-2 focus-visible:outline-primary`}
            disabled={submitting || (!canUpdate && connection.status !== "error")}
            onClick={connection.status === "error" ? reload : () => void updateRequest()}>
            <Icon size={16} aria-hidden="true" />
            {label}
          </button>
          {connection.status === "friends" && !submitting && (
            <button 
              type="button" 
              className={primaryButton} 
              onClick={openConversation} 
              disabled={openingChat}>
                {openingChat ? "Opening..." : "Message"}
            </button>
          )}
        </div>
      )}
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
    </div>
  );
}

