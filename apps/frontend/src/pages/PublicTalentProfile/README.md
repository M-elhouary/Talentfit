# Public Talent Profile

`/talent/:id` uses the URL parameter to identify another Talent account. The JSX divides the screen into the identity and About card, the skills and background card, and the resume card. Back uses Talent navigation history when available and falls back to the dashboard.

There is no authorized public-profile endpoint in this checkout. The page shows empty sections, and messaging and downloads are unavailable. It never reads the signed-in user's private profile as a substitute. The view can render approved profile fields when a provider supplies them. `socialLink` only allows HTTPS URLs on the named social network. `copyProfileLink` copies the route for the selected ID. The only React state is its temporary success or error message.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me`. |
| Public profile details | GET | `/api/v1/talent/:id/profile` | Open a profile | Missing. |
| Search Talent | — | Search endpoint unspecified by Stitch | Search by name, role, or skill | Shared modal works. Live results require a backend search endpoint. Supplied result IDs link to this page. |
| Message | POST | `/api/v1/talent/conversations` | Select Message | Missing. The Messages page accepts a participant ID from an authorized profile, but there is no conversation backend. |
| Download PDF | GET | `/api/v1/talent/:id/resume` | Select Download PDF | Missing. |
| Copy link | — | Clipboard API | Select Copy link | Working on HTTPS or localhost. |
