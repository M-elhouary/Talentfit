# Public Talent Profile

`/talent/:id` uses the URL parameter to identify another Talent account. The JSX divides the screen into the identity and About card, the skills and background card, and the resume card. Back restores the directory filters when the profile was opened from the directory and falls back to the directory on direct visits.

`socialLink` allows HTTPS URLs on the named social network.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me`. |
| Public profile details | GET | `/api/v1/talent/profiles/:userId` | Open a profile | Connected. |
| Search Talent | GET | `/api/v1/talent/directory` | Search by name, skill, or location | Connected. |
| Message | POST | `/api/v1/talent/conversations` | Select Message and start a conversation | Available for accepted friends. |
| Download PDF | HEAD, GET | `/api/v1/talent/profiles/:userId/resume` | Open a profile or select Download PDF | The API checks access and file availability before the download link is shown. |
| Friendship status | GET | `/api/v1/talent/friends`, `/api/v1/talent/friends/requests/incoming`, `/api/v1/talent/friends/requests/outgoing` | Open another Talent's profile | Restores the current relationship. |
| Add Friend | POST | `/api/v1/talent/friends/requests` | Select Add Friend | Creates an outgoing request for the selected Talent. |
| Cancel Request | DELETE | `/api/v1/talent/friends/requests/:requestId` | Select Cancel Request | Cancels the current outgoing request. |
| Remove Friend | DELETE | `/api/v1/talent/friends/:friendId` | Select Remove Friend | Removes an accepted friendship. |

Incoming requests can be accepted or declined from the sender's profile or the Notifications menu. Both views update after a response. Accepted friends appear in the Friends tab in Messages.
