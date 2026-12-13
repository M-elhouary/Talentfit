import { MessageSquare, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { secondaryButton } from "../../assets/components/ui";
import { TalentContactLink } from "../../assets/components/TalentContactLink";
import { authErrorMessage, getTalentFriends, type TalentFriend } from "../../services/api";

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
      if (!controller.signal.aborted) setError(authErrorMessage(error));
    });
    return () => controller.abort();
  }, [attempt, friendshipVersion]);

  if (error) return <div className="space-y-2 p-4">
    <p role="alert" className="text-sm text-error">{error}</p>
    <button type="button" className={secondaryButton} onClick={() => { setError(""); setAttempt((value) => value + 1); }}>Retry</button>
  </div>;
  if (!friends) return <p role="status" className="p-4 text-sm text-muted">Loading friends…</p>;
  if (!friends.length) return <div className="grid grow content-center justify-items-center gap-2 p-6 text-center">
    <Users size={24} className="text-muted" aria-hidden="true" />
    <p className="text-sm text-muted">No friends yet.</p>
  </div>;

  return (
    <ul aria-label="Friends" className="max-h-64 divide-y divide-line overflow-y-auto md:max-h-none">
      {friends.map(({ id, userId, profile }) => {
        const name = profile ? `${profile.firstName} ${profile.lastName}`.trim() || "Talent" : "Talent";
        return (
          <li key={id} className="relative flex flex-wrap items-center gap-2 p-4 hover:bg-inset dark:hover:bg-track">
            <TalentContactLink userId={userId} profile={profile} online={onlineUsers?.has(userId)}
              showTitle className="grow after:absolute after:inset-0" />
            <button type="button" className={`${secondaryButton} relative z-10`} aria-label={`Message ${name}`} disabled={!onMessage || messageDisabled}
              onClick={() => onMessage?.(userId)}><MessageSquare size={16} aria-hidden="true" /> Message</button>
          </li>
        );
      })}
    </ul>
  );
}
