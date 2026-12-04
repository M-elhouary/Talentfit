# Messages

`/talent/messages` uses the full area below the Talent navbar. The left column has search, Find Users, and conversation summaries. The right column contains the selected participant, messages, and composer. With the current backend it shows the unavailable and empty states. A supported conversation can be addressed by `?conversation=ID`. The public profile action links here with `?participant=ID` when authorized public profile data is available.

`Messages` keeps the conversations, list error, and retry count. It tracks the two search inputs, Find Users dialog visibility, found people, status flags, and modal errors. The list and search effects cancel on exit. `selectConversation` puts the conversation ID in the URL. `startConversation` reuses a matching participant ID or asks the messaging provider to open a thread. `Initials` shows a supplied photo or initials.

`MessageThread` is keyed by conversation ID. Each thread loads its own messages. It holds the message history, draft, sending flag, error, and retry count. Effects load history, update read status when confirmed, and scroll down when messages change. `send` and `attach` update the displayed thread and list preview only after confirmation. A failed send keeps the draft.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Conversation list | GET | `/api/v1/talent/conversations` | — | Missing. |
| Conversation history | GET | `/api/v1/talent/conversations/:id/messages` | — | Missing. |
| Send message | POST | `/api/v1/talent/conversations/:id/messages` | — | Missing. |
| Read indicator | PATCH | `/api/v1/talent/conversations/:id/read` | — | Missing. |
| Attachment | POST | `/api/v1/talent/conversations/:id/attachments` | — | Missing. |
| Find users | — | Unspecified | — | Missing. |
| Start or open a thread | POST | `/api/v1/talent/conversations` | — | Missing. |
