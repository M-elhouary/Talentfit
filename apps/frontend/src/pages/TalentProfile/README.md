# My Profile

`/talent/profile` is the signed-in Talent user's own profile. The Personal Information card contains name, picture, title, location, and biography. The Professional Information card contains skills, experience, education, links, and the PDF drop area.

React stores the last saved profile, whether the form is being edited or saved, load and save errors, a success notice, and a retry count. The load effect fills the cards and aborts if you leave. `setEditMode` switches modes and clears notices. `save` reads the form, validates the list of skills, and stores the profile returned by the API. An error keeps the current form and its edits. Cancel rebuilds the form from the last saved data.

Edit mode exposes separate first and last names, career path, and the account's other profile fields. Clearing an optional title, location, experience, or link sends `null`. Avatar and resume upload controls are unavailable. Dashboard completion uses the updated profile on return.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Load profile | GET | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for the signed-in user. |
| Save Changes | PATCH in Stitch, PUT in app | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for name, biography, career path, skills, education, title, location, experience, and profile links. |
| Avatar | POST | `/api/v1/talent/profile/avatar` | — | Missing. |
| Remove resume | DELETE | `/api/v1/talent/profile/resume` | — | Missing. |
| Resume PDF | POST | `/api/v1/talent/profile/resume` | — | Missing. |
