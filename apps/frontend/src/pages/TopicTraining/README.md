# Topic Training

`/training/:topicId` is reached from Start Training in Interview Preparation. Its JSX has a topic header, a prompt strip, the chat history, and a composer. The topic title comes from the real practice catalog. Back returns to the selected role, and the understood button shares the Interview Preparation state on this device.

The component tracks the topic title, chat history, draft, loading state, and errors. One effect looks up the title using the topic ID. Another loads history when a mentor provider is available. The scroll effect brings the last message into view. `sendMessage` handles quick prompts and typed messages. Enter submits and Shift + Enter inserts a line break. Messages are rendered as text, with fenced sections shown in code blocks.

The standalone AI service has an internal `POST /v1/ask` route. The frontend gateway has no authenticated topic-chat endpoint, and that internal route has no topic history or streaming contract. The production page reports the missing integration and leaves drafts intact when sending is unavailable.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me`. |
| Topic title | GET | `/api/v1/talent/dashboard` | Find the route's topic ID | Connected. |
| Chat history | GET | `/api/v1/interview/topics/:id/training` | Open a topic | Missing. |
| Send or quick prompt | POST | `/api/v1/interview/topics/:id/training/messages` | Submit text | Missing. |
| Mark as understood | PATCH | `/api/v1/interview/topics/:id/status` | Toggle topic mastery | Missing. Shared local state works across the two pages. |
