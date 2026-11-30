# Talent Dashboard

`/talent/dashboard` is the Talent sign-in landing page and the destination of the shared logo. The JSX contains a welcome heading, profile and preparation cards, and a topic list.

`state` is loading, ready, forbidden, or error. `attempt` runs the fetch again when Retry is pressed. The effect aborts a pending request when you leave. `DashboardLoading` draws the placeholders. `ProfileStatus` and `PreparationStatus` display the API values. `TopicStatus` counts topics by progress and shows an empty message when none are present. `ProgressBar` draws the accessible percentage bars.

Returning from My Profile or Interview Preparation reloads the dashboard data. Topic links keep the existing quiz route. The underlying API measures practice sessions and scores, and marks a practice topic complete when the score reaches 100%. The Understood label reads the separate device-local preference shared with Interview Preparation and Topic Training.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Welcome, progress, and topic list | GET | `/api/v1/talent/dashboard` | `/api/v1/talent/dashboard` | Connected. Data describes existing quizzes. |
| Retry | GET | `/api/v1/talent/dashboard` | `/api/v1/talent/dashboard` | Connected. |
| Existing quiz | GET, POST | — | `/api/v1/talent/practice/:topicId` | Connected through the legacy interview query route. |
