# First milestone

## Goal

Deliver the Stitch remix's core Talent experience from public entry to interview practice and account management.

## Acceptance areas

### Public and authentication

- Landing page renders at `/`.
- Talent registration works at `/sign-up`.
- Sign-in works at `/sign-in`.
- Forgot and reset-password screens cover success and invalid-token states.
- Sessions use an HttpOnly cookie.
- `/talent/*` routes require an authenticated Talent session.

### Talent dashboard

- The dashboard loads profile completion and preparation status with one request.
- Loading, error, empty, and default states are implemented.
- Continue Preparation opens `/talent/interview`.
- Complete Profile opens `/talent/profile`.

### Talent profile

- Talent profile fields are editable.
- Avatar upload accepts JPG or PNG up to 2 MB.
- Resume upload accepts PDF up to 5 MB.
- Resume removal is supported.
- Profile changes persist and show success feedback.

### Interview preparation

- Talent can select a role and view tailored topics.
- Topics can be marked understood.
- Interview sessions support start, answer submission, completion, results, and retry.
- Results include score, correct/incorrect counts, strengths, improvements, and recommendations.

### Messaging

- The inbox loads conversations and unread state.
- Selecting a thread loads message history.
- Sending a message appends it to the active conversation.
- Attachments use the documented attachment endpoint.
- Empty conversation and no-messages states are handled.

### Settings

- Email change sends verification.
- Password change requires re-authentication.
- Theme preference supports light, dark, and system.
- Sign-out clears the session.
- Account deletion requires confirmation.

## Milestone demonstration

1. Open the public landing page.
2. Register a Talent account.
3. Sign in and open the dashboard.
4. Complete the profile and upload a resume.
5. Select an interview role and start a session.
6. Submit answers and view AI feedback.
7. Open a conversation, mark it read, and send a message.
8. Change theme and account settings.
9. Sign out and verify protected routes return to sign-in.
