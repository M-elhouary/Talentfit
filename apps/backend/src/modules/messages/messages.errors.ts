export class MessageConversationNotFoundError extends Error {
  constructor() {
    super("The conversation was not found.");
    this.name = "MessageConversationNotFoundError";
  }
}

export class MessageParticipantNotFoundError extends Error {
  constructor() {
    super("The requested user was not found or is inactive.");
    this.name = "MessageParticipantNotFoundError";
  }
}

export class SelfConversationError extends Error {
  constructor() {
    super("You cannot start a conversation with yourself.");
    this.name = "SelfConversationError";
  }
}
