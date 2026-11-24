# Sign-in and sign-up contract

This contract follows the Stitch Remix product specification.

## Core rules

- The canonical account role is `TALENT`.
- Registration must not require a career path.
- The canonical Talent routes are `/talent/dashboard`, `/talent/profile`, `/talent/interview`, `/talent/messages`, and `/talent/settings`.
- `/talent` may be a compatibility redirect only.
- Sign-in establishes an HttpOnly session cookie.
- Frontend role checks never replace backend authorization.

## Registration

`POST /api/v1/auth/register`

```json
{
  "role": "TALENT",
  "fullName": "Alex Morgan",
  "email": "alex@example.dev",
  "password": "StrongPass123"
}
```

Validation:

- Full name and email are required.
- Email is trimmed and normalized.
- Password is at least 8 characters.
- Password and confirmation must match in the UI.
- Terms of Service and Privacy Policy must be accepted.
- Successful registration sets an authenticated session and redirects to `/talent/dashboard`.

## Sign-in

`POST /api/v1/auth/login`

```json
{
  "email": "alex@example.dev",
  "password": "StrongPass123"
}
```

Success sets `sid` and redirects a Talent to `/talent/dashboard`.

The cookie should be:

- HttpOnly
- `SameSite=Lax`
- Scoped to `/api/v1`
- Secure in production
- Limited to the session lifetime

## Current session

`GET /api/v1/auth/me`

The authenticated user is resolved server-side. The frontend must redirect unauthenticated users to `/sign-in` and must not infer route access from UI state.

## Forgot password

`POST /api/v1/auth/forgot-password`

```json
{
  "email": "alex@example.dev"
}
```

Always return the generic confirmation view, regardless of whether the email exists.

## Reset password

`POST /api/v1/auth/reset-password`

```json
{
  "token": "reset-token",
  "newPassword": "StrongPass123"
}
```

Password requirements:

- At least 8 characters
- At least one uppercase letter
- At least one number
- Password and confirmation match

## Sign-out

`POST /api/v1/auth/logout`

Revoke the server session, clear the cookie, and navigate to `/sign-in`.
