# Public Talent Profile

`/talent/:id` uses the URL parameter to identify another Talent account. The JSX divides the screen into the identity and About card, the skills and background card, and the resume card. Back restores the directory filters when the profile was opened from the directory and falls back to the directory on direct visits.

The page shows unavailable details until a profile source is connected. `socialLink` allows HTTPS URLs on the named social network. `copyProfileLink` copies the route for the selected ID.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me`. |
| Public profile details | GET | `/api/v1/talent/:id/profile` | Open a profile | Missing. |
| Search Talent | — | — | Search by name, role, skill, or location | Directory UI shows an empty state until connected. |
| Message | POST | `/api/v1/talent/conversations` | Select Message | Unavailable pending the conversation endpoint. |
| Download PDF | GET | `/api/v1/talent/:id/resume` | Select Download PDF | Missing. |
| Copy link | — | Clipboard API | Select Copy link | Working on HTTPS or localhost. |
