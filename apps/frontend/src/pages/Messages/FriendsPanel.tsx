import { MessageSquare, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { secondaryButton } from "../../assets/components/ui";
import { TalentContactLink } from "../../assets/components/TalentContactLink";
import { requestErrorMessage } from "../../services/apiClient";
import { getTalentFriends, type TalentFriend } from "../../services/friendsApi";
import { messageStyles as styles } from "./messageStyles";

// Displays the friends list and actions to start conversations.
export default function FriendsPanel({ onMessage, messageDisabled, friendshipVersion, onlineUsers }: {
  onMessage?: (id: string) => void;
  messageDisabled: boolean;
  friendshipVersion: number;
  onlineUsers: ReadonlySet<string> | null;
}) {
  const [friends, setFriends] = useState<TalentFriend[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getTalentFriends(controller.signal).then((friends) => {
      if (controller.signal.aborted) return;
      setFriends(friends);
      setError("");
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setError(requestErrorMessage(error));
    });
    return () => controller.abort();
  }, [attempt, friendshipVersion]);

  if (error) return <div className="space-y-2 p-4">
    <p role="alert" className="text-sm text-error">{error}</p>
    <button type="button" className={secondaryButton} onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Retry</button>
  </div>;
  if (!friends) return <p role="status" className="p-4 text-sm text-muted">Loading friends…</p>;
  if (!friends.length) return <div className="grid grow content-center justify-items-center gap-3 p-6 text-center">
    <span className={styles.blankIcon}><Users size={19} aria-hidden="true" /></span>
    <div className="space-y-1">
      <p className="text-sm font-semibold">Your network is waiting</p>
      <p className="text-sm text-muted">Connect with Talent to start a conversation.</p>
    </div>
  </div>;

  return (
    <ul aria-label="Friends" className={styles.list}>
      {friends.map(({ id, userId, profile }) => {
        const name = profile ? `${profile.firstName} ${profile.lastName}`.trim() || "Talent" : "Talent";
        return (
          <li key={id} className={styles.listRow}>
            <TalentContactLink userId={userId} profile={profile} online={onlineUsers?.has(userId)}
              showTitle className="grow after:absolute after:inset-0" />
            <button type="button" className={`${secondaryButton} relative z-10 min-h-10 rounded-lg`} aria-label={`Message ${name}`} disabled={!onMessage || messageDisabled}
              onClick={() => onMessage?.(userId)}><MessageSquare size={16} aria-hidden="true" /> Message</button>
          </li>
        );
      })}
    </ul>
  );
}
