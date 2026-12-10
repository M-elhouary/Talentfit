import { MessageSquare, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { secondaryButton } from "../../assets/components/ui";
import { authErrorMessage, getTalentFriends, type TalentFriend } from "../../services/api";

export default function FriendsPanel({ onMessage, messageDisabled }: {
  onMessage?: (id: string) => void;
  messageDisabled: boolean;
}) {
  const [friends, setFriends] = useState<TalentFriend[] | null>(null);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getTalentFriends(controller.signal).then((friends) => {
      if (!controller.signal.aborted) setFriends(friends);
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setError(authErrorMessage(error));
    });
    return () => controller.abort();
  }, [attempt]);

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
          <li key={id} className="flex flex-wrap items-center justify-between gap-2 p-4">
            <div className="min-w-0">
              <p className="text-sm font-medium">{name}</p>
              {profile?.professionalTitle && <p className="text-xs text-muted">{profile.professionalTitle}</p>}
            </div>
            <button type="button" className={secondaryButton} aria-label={`Message ${name}`} disabled={!onMessage || messageDisabled}
              onClick={() => onMessage?.(userId)}><MessageSquare size={16} aria-hidden="true" /> Message</button>
          </li>
        );
      })}
    </ul>
  );
}
