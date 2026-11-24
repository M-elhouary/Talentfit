# Authentication flow

The Stitch Remix authentication contract uses Talent-only self-registration.

## Public routes

```text
/sign-up
/sign-in
/forgot-password
/reset-password
```

## Registration

1. The user submits full name, email, password, confirmation, and terms acceptance.
2. The frontend validates required fields and password rules.
3. The backend normalizes email and validates the payload.
4. The backend creates the user with `TALENT` role and an incomplete profile.
5. The backend creates a session and sets the HttpOnly `sid` cookie.
6. The browser redirects to `/talent/dashboard`.

Career path is not required during registration.

## Sign-in

1. The user submits email and password.
2. The backend finds the account by normalized email.
3. The backend verifies the password and active status.
4. The backend creates or returns a session.
5. The backend sets `sid`.
6. The frontend redirects to `/talent/dashboard`.

## Session validation

`GET /api/v1/auth/me`:

- Returns the current user when the cookie is valid.
- Returns `401` when the session is missing, expired, revoked, or belongs to an inactive user.
- Never trusts a frontend role or route parameter.

## Protected routes

Protected Talent routes:

```text
/talent/dashboard
/talent/profile
/talent/interview
/talent/messages
/talent/settings
```

Unauthenticated access redirects to `/sign-in`.

## Password recovery

Forgot-password always returns a generic confirmation. Reset-password validates a hashed token and expiry, sets a new password, consumes the token, and invalidates existing reset tokens.

## Logout

Logout revokes the session, clears the cookie, and redirects to `/sign-in`.

## Security rules

- Store password hashes, never plaintext passwords.
- Store only session token hashes.
- Use HttpOnly, `SameSite=Lax`, and production `Secure` cookies.
- Do not expose reset or session tokens in JSON or logs.
- Apply authentication rate limits.
- Return generic authentication errors.
- Re-authenticate for password changes and account deletion.
