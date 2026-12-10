# Messages

`/talent/messages` uses the full area below the Talent navbar. The left column has Conversations and Friends tabs. Conversations includes search and summaries. Friends can show a supplied list and open a thread through the messaging provider. The right column contains the selected participant, messages, and composer. The current backend has no friends or messaging endpoints, so the tabs show unavailable states. A supported conversation can be addressed by `?conversation=ID`. The public profile action links here with `?participant=ID` when authorized public profile data is available.

`Messages` tracks the conversation query, list loading, and errors. The list request cancels on exit. `selectConversation` puts the conversation ID in the URL. `startConversation` reuses a matching participant ID or asks the messaging provider to open a thread. `Initials` shows a supplied photo or initials.

`MessageThread` is keyed by conversation ID. Each thread loads its own messages. It holds the message history, draft, sending flag, error, and retry count. Effects load history, update read status when confirmed, and scroll down when messages change. `send` and `attach` update the displayed thread and list preview only after confirmation. A failed send keeps the draft.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Conversation list | GET | `/api/v1/talent/conversations` | — | Missing. |
| Conversation history | GET | `/api/v1/talent/conversations/:id/messages` | — | Missing. |
| Send message | POST | `/api/v1/talent/conversations/:id/messages` | — | Missing. |
| Read indicator | PATCH | `/api/v1/talent/conversations/:id/read` | — | Missing. |
| Attachment | POST | `/api/v1/talent/conversations/:id/attachments` | — | Missing. |
| Start or open a thread | POST | `/api/v1/talent/conversations` | — | Missing. |
