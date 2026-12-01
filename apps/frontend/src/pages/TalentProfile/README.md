# My Profile

`/talent/profile` is the signed-in Talent user's own profile. The Personal Information card contains name, picture, title, location, and biography. The Professional Information card contains skills, experience, education, links, and the PDF drop area.

React stores the last saved profile, whether the form is being edited or saved, load and save errors, a success notice, and a retry count. The load effect fills the cards and aborts if you leave. `setEditMode` switches modes and clears notices. `save` reads the form, validates the list of skills, and stores the profile returned by the API. An error keeps the current form and its edits. Cancel rebuilds the form from the last saved data.

The edit mode uses separate first and last name fields to preserve the backend fields. Career path is also editable because the dashboard uses it for completion. The other fields keep their reference positions. Unavailable profile fields and uploads are read-only. The PDF area shows Stitch's 5 MB hint, which is a design specification only. There is no upload endpoint or backend limit to verify. Dashboard completion uses the updated fields on return. Public profile data requires a separate authorized endpoint.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Talent session | GET | `/api/v1/auth/me` | `/api/v1/auth/session` | Connected. |
| Load profile | GET | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for the signed-in user. |
| Save Changes | PATCH in Stitch, PUT in app | `/api/v1/talent/profile` | `/api/v1/talent/profile` | Connected for name, biography, career path, skills, and education. |
| Avatar | POST | `/api/v1/talent/profile/avatar` | — | Missing. |
| Remove resume | DELETE | `/api/v1/talent/profile/resume` | — | Missing. |
| Resume PDF | POST | `/api/v1/talent/profile/resume` | — | Missing. |
