# Settings

`/talent/settings` is accessible from the Talent profile menu. Its JSX is organized in the same order as Stitch: Account, Security, Appearance, and Danger zone.

The Talent layout supplies the email and sign-out handler. `chooseTheme` calls the same theme setter as the rest of the app. `openDialog` selects a confirmation and clears previous errors. React state holds the selected dialog, any confirmation error, and a short-lived notification. Email changes report that the feature is unavailable. Password changes open a dialog with the same status. Confirming deactivation or deletion reports that nothing changed. Account data stays in the current session.

| UI Element | HTTP Method | Endpoint | Trigger | Implementation Status |
|---|---|---|---|---|
| Email field | GET | `/api/v1/auth/session` | Page entry | Connected. Stitch refers to `/api/v1/auth/me` and `/api/v1/users/me/settings`. |
| Change email | PATCH | `/api/v1/users/me/email` | Submit email form | Missing. |
| Change password | POST | `/api/v1/users/me/change-password` | Open password controls | Missing. |
| Sign out | POST | `/api/v1/auth/logout` | Select Sign out | Connected. Redirects after success and shows errors on failure. |
| Light, Dark, System | PATCH | `/api/v1/users/me/settings` | Select theme | Missing. Existing global preference is stored on this device. |
| Désactiver | PATCH | `/api/v1/users/me/deactivate` | Confirm deactivation | Missing. |
| Delete account | DELETE | `/api/v1/users/me` | Confirm deletion | Missing. |
