# Architecture decisions

The architecture follows the Stitch Remix product specification.

## ADR-001: React and TypeScript frontend

The frontend uses React, TypeScript, and Vite.

It owns:

- Landing, auth, dashboard, profile, interview, messages, and settings screens
- Browser routing
- Form validation and loading/error states
- Light, dark, and system theme behavior
- Shared API client usage
- Authorization UX only

Frontend validation is not a substitute for backend authorization.

## ADR-002: Node.js and Express backend

The backend uses Node.js, Express, TypeScript, Prisma, and PostgreSQL.

It owns:

- Authentication and sessions
- Profile and file authorization
- Interview session and answer workflows
- AI response generation
- Conversation membership and message authorization
- Account settings and deletion
- Password recovery

Use a modular structure:

```text
auth/
talent/
interview/
messages/
files/
settings/
common/
```

## ADR-003: Talent terminology

The public role is `Talent`, and the API/database role is `TALENT`.

Do not use `TALENT` for new UI, routes, types, or API contracts. Existing `TALENT` data can remain temporarily behind a migration compatibility layer.

## ADR-004: Stitch routes are canonical

```text
/sign-in
/sign-up
/forgot-password
/reset-password
/talent/dashboard
/talent/profile
/talent/interview
/talent/messages
/talent/settings
```

## ADR-005: UI state contract

Every remote-view should support:

- Default
- Loading
- Empty
- Validation/error
- Success

Messaging and dashboard views must provide retry behavior for recoverable API failures.

## ADR-006: File handling

- Resume uploads are PDF and max 5 MB.
- Avatar uploads are JPG/PNG and max 2 MB.
- Files are stored outside the web root.
- Upload, download, and delete actions verify the Talent's ownership.
- Conversation attachments use the same authorization principles.

## ADR-007: AI feedback

AI feedback is advisory. It must be:

- Tied to a specific interview session
- Structured and explainable
- Visible with strengths and areas for improvement
- Clearly separate from certified or hiring decisions
