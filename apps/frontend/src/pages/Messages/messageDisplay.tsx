import { TalentAvatar } from "../../assets/components/TalentAvatar";
import type { Conversation } from "../../services/messagesApi";

export type Participant = Conversation["participant"];

export function displayTime(timestamp: string) {
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

export function ParticipantAvatar({ person, online }: { person: Participant; online?: boolean }) {
  return <TalentAvatar name={person.name} avatarUrl={person.avatar} size="small" online={online} />;
}

