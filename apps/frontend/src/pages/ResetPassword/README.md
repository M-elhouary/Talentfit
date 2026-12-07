# Reset Password

`/reset-password?token=…` opens from an authorized recovery email. The card shows the form, expired-link view, or confirmed success. React Router reads the token from the URL. The token remains in the route and is never copied to browser storage.

React state holds the two password fields, the current status, and an error message. The checklist is derived from the new password. `submit` checks the token and password fields before calling a reset function. Its result selects the success or invalid view. An error keeps the form available. The registration policy currently requires eight characters, an ASCII letter, and a number. Stitch's uppercase-only rule is stricter, and a reset policy cannot be verified until the endpoint exists.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Reset Password | POST | `/api/v1/auth/reset-password` | — | Submits the token and new password. An invalid or expired token opens the request-new-link view. |
| Password checklist and matching | — | — | Browser validation | Working. |
| Request New Link | — | — | `/forgot-password` | Working. |
| Back to Sign In | — | — | `/sign-in` | Working. |
