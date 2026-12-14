import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { talentAvatarUrl, type Conversation, type talentMessaging, type ChatMessage } from "../../services/api";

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

