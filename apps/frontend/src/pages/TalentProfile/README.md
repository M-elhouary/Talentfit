# My Profile

`/talent/profile` opens in view mode with the signed-in Talent user's saved profile details. **Edit Profile** opens the form, including the profile picture and resume areas.

Save returns to view mode with the profile returned by the API. Cancel returns to the last saved profile. A save error keeps the form open with the current edits.

Edit mode exposes separate first and last names, career path, and the account's other profile fields. Clearing an optional title, location, experience, link, or availability sends `null`. Dashboard completion uses the updated profile on return.

Availability is saved with the profile. Profile picture and resume changes save immediately.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Load profile | GET | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for the signed-in user. |
| Save Changes | PATCH in Stitch, PUT in app | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for profile details and availability. |
| Avatar | POST, DELETE | `/api/v1/talent/profile/avatar` | `/api/v1/talent/profile/avatar` | Upload, replace, or remove the profile picture. |
| Resume PDF | POST, DELETE | `/api/v1/talent/profile/resume` | `/api/v1/talent/profile/resume` | Upload, replace, or remove the resume. |
| Download PDF | HEAD, GET | — | `/api/v1/talent/profiles/:userId/resume` | Checks whether a resume exists and downloads it for the profile owner. |
