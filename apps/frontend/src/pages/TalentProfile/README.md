# My Profile

`/talent/profile` opens in view mode with the signed-in Talent user's saved profile details. **Edit Profile** opens the form, including the profile picture and resume areas.

Save returns to view mode with the profile returned by the API. Cancel returns to the last saved profile. A save error keeps the form open with the current edits.

Edit mode exposes separate first and last names, career path, and the account's other profile fields. Clearing an optional title, location, experience, or link sends `null`. Avatar and resume upload controls are unavailable. Dashboard completion uses the updated profile on return.

Availability is a local preference saved per account on this device. It appears in the My Profile overview. The profile API currently has no availability field in its request or response.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Load profile | GET | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for the signed-in user. |
| Save Changes | PATCH in Stitch, PUT in app | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for name, biography, career path, skills, education, title, location, experience, and profile links. |
| Avatar | POST | `/api/v1/talent/profile/avatar` | — | Missing. |
| Remove resume | DELETE | `/api/v1/talent/profile/resume` | — | Missing. |
| Resume PDF | POST | `/api/v1/talent/profile/resume` | — | Missing. |
