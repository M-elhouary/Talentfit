import { Link } from "react-router";
import { talentRoutes } from "../../layouts/talentNavigation";
import type { Conversation } from "../../services/messagesApi";
import { displayTime, ParticipantAvatar } from "./messageDisplay";
import { messageStyles as styles } from "./messageStyles";

// Displays a conversation, participant and latest message.
export default function ConversationRow({ item, active, online, onSelect }: {
  item: Conversation;
  active: boolean;
  online?: boolean;
  onSelect: (id: string) => void;
}) {
  return (
    <div className={`${styles.listRow} ${active ? styles.listRowActive : ""}`}>
      <button type="button" aria-label={`Open conversation with ${item.participant.name}`} aria-pressed={active}
        onClick={() => onSelect(item.id)} className="absolute inset-0 z-10 cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-primary" />
      <ParticipantAvatar person={item.participant} online={online} />
      <div className="min-w-0 grow">
        <div className="flex items-center justify-between gap-1">
          <Link to={talentRoutes.publicProfile(item.participant.id)} state={{ fromTalent: true }}
            className={`relative z-20 rounded-sm focus-visible:outline-2 focus-visible:outline-primary ${styles.conversationName}`}>
            {item.participant.name}
          </Link>
          <span className={styles.conversationTime}>{displayTime(item.time)}</span>
        </div>
        <div className="mt-1 flex items-center justify-between gap-2"><p className={styles.preview}>{item.preview}</p>{item.unread && <span aria-label="Unread message" className="size-2 shrink-0 rounded-full bg-primary" />}</div>
      </div>
    </div>
  );
}
