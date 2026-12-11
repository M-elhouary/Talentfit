# Messages

`/talent/messages` shows direct conversations between accepted friends. Open a conversation by `?conversation=ID`, or start one from the Friends tab or a friend's profile.

The conversation list and message history support cursor pagination. The `/api/chat/ws` connection stays open across signed-in Talent pages. It updates incoming messages, read receipts, and the Online or Offline status shown in the Friends tab and conversation header. HTTP refreshes keep the chat current while the client reconnects.

The latest outgoing message shows **Envoyé** or **Vu**. Message history supplies `peerReadAt` when a conversation opens. WebSocket read receipts update that time while the conversation is open.

Text messages appear after the send succeeds. A failed send keeps the draft.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Conversation list | GET | `/api/v1/talent/conversations` | `/api/v1/talent/conversations` | Connected. |
| Conversation history | GET | `/api/v1/talent/conversations/:id/messages` | `/api/v1/talent/conversations/:id/messages` | Connected. |
| Send message | POST | `/api/v1/talent/conversations/:id/messages` | `/api/v1/talent/conversations/:id/messages` | Connected. |
| Read indicator | PATCH | `/api/v1/talent/conversations/:id/read` | `/api/v1/talent/conversations/:id/read` | Connected. |
| Attachment | POST | `/api/v1/talent/conversations/:id/attachments` | — | Missing. |
| Start or open a thread | POST | `/api/v1/talent/conversations` | `/api/v1/talent/conversations` | Connected. |
