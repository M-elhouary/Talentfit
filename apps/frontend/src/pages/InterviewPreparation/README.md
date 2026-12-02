# Interview Preparation

`/talent/interview` shows overall progress, role cards, topics, the interview setup controls, and previous results. Links open `/training/:topicId` with the topic's ID. The existing `/talent/interview?topic=…` quiz still works and still records quiz scores.

The component loads progress in `useEffect`. State holds the selected role, topic, difficulty, and any load error. `topicsForRole` groups the current backend catalog using its real IDs. The catalog has no DevOps topics, so that role can be empty. The shared Talent layout handles the understood buttons and saves them on this device for the current account.

`openConfiguration` opens the topic and difficulty dialog. `startInterview`, `submitAnswer`, `nextQuestion`, and `endInterview` drive the setup, active, and results JSX when an assessment provider supplies data. The application has no such provider today. Start shows an unavailable message and history has an empty state. Quiz scores stay separate from interview assessment results.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me`. |
| Progress and topics | GET | `/api/v1/talent/dashboard` | Page entry or retry | Connected. Stitch's `/api/v1/interview/progress` and `/api/v1/interview/topics` are absent. Role filtering happens in the browser. |
| Topic mastery | PATCH | `/api/v1/interview/topics/:id/status` | Toggle understood | Missing. Stored on this device. |
| Start Interview | POST | `/api/v1/interview/sessions` | Start with topic and difficulty | Missing. |
| Previous results | GET | `/api/v1/interview/sessions` | Page entry | Missing. |
| Current question | GET | `/api/v1/interview/sessions/:id` | Start or resume | Missing. |
| Submit Answer | POST | `/api/v1/interview/sessions/:id/answers` | Submit written answer | Missing. |
| End Interview | POST | `/api/v1/interview/sessions/:id/complete` | End session | Missing. |
| Session Results | GET | `/api/v1/interview/sessions/:id/results` | Open results or wait for evaluation | Missing. |
| Existing quiz | GET, POST | `/api/v1/talent/practice/:topicId` | Open or submit the existing multiple-choice quiz | Connected via the existing quiz route. |
