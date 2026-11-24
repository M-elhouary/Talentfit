# TalentFit Stitch Remix Product Specification

**Source of truth:** `stitch_remix_of_talentfit_interview_platform/`

The Stitch remix defines the implemented product direction for documentation and UI work. It takes precedence over older lab, workspace, opportunity, submission, and company-dashboard specifications.

## Product scope

TalentFit is a focused interview-preparation platform for technical talent.

The confirmed first-release experience includes:

- Public home page
- Talent account sign-up and sign-in
- Forgot-password and reset-password flows
- Talent dashboard
- Talent profile and resume management
- Role-based interview preparation
- Interview sessions, answers, results, and AI feedback
- Talent-to-hiring-team and talent-to-talent messaging
- Account security and appearance settings
- Light, dark, and system themes

The public and authenticated navigation must use sentence case and the TalentFit visual language:

- Inter for interface copy
- JetBrains Mono for technical values and metrics
- Electric blue `#2563EB` as the primary action color
- Violet `#8B5CF6` for AI feedback
- Emerald `#10B981` for completion and success
- 8px base controls and cards
- Hairline borders rather than heavy shadows
- 56px compact desktop navigation

## Confirmed personas

### Talent

The primary authenticated persona. A talent can:

- Register and sign in
- Complete a profile
- Upload an avatar and PDF resume
- Practice interview topics
- View preparation progress
- Participate in interview sessions
- Review AI-generated feedback
- Search and message other talent or hiring contacts
- Change email and password
- Change appearance preferences
- Delete their account

### Hiring team / company contact

A secondary conversation participant. The Stitch remix includes company and hiring-team identities in messaging, but does not define company account, company dashboard, opportunity, lab, or organization screens.

## Routes

| Route | Purpose |
|---|---|
| `/` | Public home |
| `/sign-in` | Sign-in |
| `/sign-up` | Talent registration |
| `/forgot-password` | Request password reset |
| `/reset-password` | Reset password using a token |
| `/talent/dashboard` | Preparation overview |
| `/talent/profile` | Talent profile and resume |
| `/talent/interview` | Topic selection and interview session |
| `/talent/messages` | Conversation inbox |
| `/talent/settings` | Account, security, and appearance |

`/talent` is not the canonical route. A compatibility redirect may be implemented temporarily, but all new UI and API work uses Talent terminology.

## UI states

Each screen should cover:

- Default
- Loading
- Empty
- Validation/error
- Success
- Responsive behavior

Message and dashboard views must handle API failures without hiding recovery actions.

## API contract

| Method | Endpoint | Purpose |
|---|---|---|
| `POST` | `/api/v1/auth/register` | Register a Talent |
| `POST` | `/api/v1/auth/login` | Start a Talent session |
| `GET` | `/api/v1/auth/me` | Return the current session and user |
| `POST` | `/api/v1/auth/logout` | End the current session |
| `POST` | `/api/v1/auth/forgot-password` | Request a generic reset confirmation |
| `POST` | `/api/v1/auth/reset-password` | Reset a password with a token |
| `GET` | `/api/v1/talent/dashboard` | Dashboard profile and preparation data |
| `GET`, `PATCH` | `/api/v1/talent/profile` | Read or update Talent profile |
| `POST` | `/api/v1/talent/profile/avatar` | Upload a JPG or PNG avatar |
| `POST`, `DELETE` | `/api/v1/talent/profile/resume` | Upload or remove a PDF resume |
| `GET`, `POST` | `/api/v1/interview/sessions` | List or start interview sessions |
| `POST` | `/api/v1/interview/sessions/:id/complete` | Complete a session |
| `POST` | `/api/v1/interview/sessions/:id/answers` | Record an answer |
| `GET` | `/api/v1/interview/sessions/:id/results` | Return session score and feedback |
| `GET` | `/api/v1/talent/conversations` | Load the Talent inbox |
| `GET` | `/api/v1/talent/conversations/:id/messages` | Load a conversation |
| `PATCH` | `/api/v1/talent/conversations/:id/read` | Clear unread state |
| `POST` | `/api/v1/talent/conversations/:id/messages` | Send a message |
| `POST` | `/api/v1/talent/conversations/:id/attachments` | Upload a conversation attachment |
| `PATCH` | `/api/v1/users/me/email` | Change email |
| `POST` | `/api/v1/users/me/change-password` | Re-authenticate and change password |
| `PATCH` | `/api/v1/users/me/settings` | Persist appearance preferences |
| `DELETE` | `/api/v1/users/me` | Delete account and private data |

Registration and profile payloads must use the `TALENT` role internally. They must not require a legacy `TALENT` enum or career path during account creation.

## Explicitly deferred

The following are not required by the Stitch first-release direction:

- Company registration and company dashboards
- Opportunity and application management
- Labs and lab editing
- Candidate workspaces and submissions
- Company verification workflows
- Organization management
- Candidate analytics dashboards
- Real-time messaging implementation beyond the documented contract
