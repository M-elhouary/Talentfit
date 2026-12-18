import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { talentAvatarUrl } from "../../services/profileApi";
import type { Conversation, talentMessaging, ChatMessage } from "../../services/messagesApi";

export type Participant = Conversation["participant"];
export type Messaging = typeof talentMessaging & {
  attach?: (id: string, file: File) => Promise<ChatMessage>;
};

export function displayTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function ParticipantAvatar({ person, online }: { person: Participant; online?: boolean }) {
  return <TalentAvatar name={person.name} avatarUrl={person.avatar || talentAvatarUrl(person.id)} size="small" online={online} />;
}

