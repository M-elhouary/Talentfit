# Settings

`/talent/settings` is accessible from the Talent profile menu. Its JSX is organized in the same order as Stitch: Account, Security, Appearance, and Danger zone.

The Talent layout supplies the email and sign-out handler. `chooseTheme` calls the same theme setter as the rest of the app. Change password requests a reset link using the signed-in account email and shows the result in Security. Email changes, deactivation, and deletion remain unavailable.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Email field | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me` and `/api/v1/users/me/settings`. |
| Change email | PATCH | `/api/v1/users/me/email` | Submit email form | Missing. |
| Change password | POST | `/api/v1/auth/forgot-password` | Select Change password | Requests a reset link for the signed-in account. |
| Sign out | POST | `/api/v1/auth/logout` | Select Sign out | Connected. Redirects after success and shows errors on failure. |
| Light, Dark, System | PATCH | `/api/v1/users/me/settings` | Select theme | Missing. Existing global preference is stored on this device. |
| Désactiver | PATCH | `/api/v1/users/me/deactivate` | Confirm deactivation | Missing. |
| Delete account | DELETE | `/api/v1/users/me` | Confirm deletion | Missing. |
