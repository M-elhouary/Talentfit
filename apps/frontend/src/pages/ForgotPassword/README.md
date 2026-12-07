# Forgot Password

`/forgot-password` opens from Sign In. The shared public recovery header contains the Home logo and theme toggle. The card switches between the email form and the generic inbox confirmation.

The component keeps the email, form error, sending flag, and confirmation flag in React state. `submit` validates the email, calls a request function when one is available, and shows the spinner while it waits. Confirmation uses the same wording for every accepted request. Use a different email clears the form. Reset links must arrive through email.

| UI Element | Method | Stitch Endpoint | Actual Endpoint | Status |
|---|---|---|---|---|
| Send Reset Link | POST | `/api/v1/auth/forgot-password` | — | Submits the email and shows the generic inbox confirmation on success. |
| Use a different email | — | — | Browser state | Working after a confirmed request. |
| Back to Sign In | — | — | `/sign-in` | Working. |
