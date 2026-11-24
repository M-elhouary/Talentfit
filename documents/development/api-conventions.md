# API conventions

## Base URL

All application endpoints use `/api/v1`.

## Routes

Authentication and Talent routes follow the [Stitch Remix Product Specification](../product/stitch-remix-spec.md).

## JSON envelope

Successful resources use a direct resource or a small data envelope. Avoid inconsistent nested shapes.

Errors use:

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid.",
    "requestId": "uuid"
  }
}
```

## HTTP methods

- `GET`: read
- `POST`: create or action
- `PATCH`: partial update
- `DELETE`: remove

## Authentication

Browser authentication uses the `sid` HttpOnly cookie. API clients may use `Authorization: Bearer` only where explicitly configured.

Protected endpoints return `401` for missing or invalid sessions and `403` for authenticated-but-forbidden access.

## Validation

- Validate before database access.
- Reject unknown fields.
- Trim names and normalized email values.
- Never accept a frontend role as authorization.
- Revalidate file MIME type and size on upload.
- Return field details only for safe validation errors.

## State endpoints

Dashboard and history endpoints should support explicit empty data. The UI must handle loading, error, retry, empty, and success states.

## Interview API

Session answers and results should use immutable session IDs. The backend must reject answers for sessions owned by another Talent or already completed.

## Messaging API

Conversation list, history, read, send, and attachment endpoints must verify membership. Send operations must not accept a sender ID from the request body.

## Account API

Email, password, theme settings, and account deletion must:

- Authenticate the current user
- Re-authenticate for sensitive password or deletion actions
- Confirm or revoke sessions as required
- Never expose private account data in generic responses
