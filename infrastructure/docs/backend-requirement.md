# Email delivery configuration in Docker Compose

## Overview

The changes to `compose.dev.yaml` and `compose.yaml` wire the backend to the
email-delivery configuration used for account-verification messages and the
encrypted email outbox.

The development stack gets a local SMTP sink, Mailpit, so developers can
exercise the email flow without sending real mail. The regular Compose stack
receives the same set of backend configuration variables but does not add a
Mailpit service; it is intended to use an SMTP provider supplied through the
environment.

These changes configure the backend container. They do not change the email
message implementation, database schema, or SMTP provider itself.

## Changes in `compose.dev.yaml`

### Backend email environment

The backend service now receives these environment variables:

| Variable | Development default | Purpose |
| --- | --- | --- |
| `SMTP_HOST` | `mailpit` | Hostname of the SMTP server. `mailpit` resolves to the Mailpit service over the Compose network. |
| `SMTP_PORT` | `1025` | SMTP listener port. Mailpit listens on this port inside the Compose network. |
| `SMTP_SECURE` | `false` | Controls whether the backend uses a secure SMTP connection. The local Mailpit connection is not configured for implicit TLS. |
| `SMTP_USER` | Empty | Optional SMTP username for providers that require authentication. |
| `SMTP_PASS` | Empty | Optional SMTP password. The backend expects the username and password to be either both set or both empty. |
| `EMAIL_FROM` | `Talentfit <no-reply@talentfit.local>` | Sender name and address used in outgoing email. The local default is suitable for development, not for production delivery. |
| `APP_PUBLIC_URL` | `http://localhost:${RV_PRX_HTTP_HOST_PORT}` | Public-facing application base URL used when constructing links in verification email. It points to the host-accessible development app URL. |
| `EMAIL_OUTBOX_ENCRYPTION_KEY` | Empty | Key used by the backend to encrypt email payloads stored in the outbox. A valid key is required when email delivery is enabled. |

Compose's `${NAME:-default}` form uses the default when the variable is unset
or empty. Developers can therefore use Mailpit with no SMTP credentials by
default, while still overriding the values in their `.env` file when needed.
The host and port are container-to-container settings: the backend must use
`mailpit:1025`, not `localhost:1025`, because `localhost` inside the backend
container refers to that container itself.

The empty development default for `EMAIL_OUTBOX_ENCRYPTION_KEY` is a
placeholder, not a usable key. Mailpit can start with the stack, but the
backend's email worker will not be configured successfully until a valid key
is supplied. Set one before testing flows that enqueue verification email.

### Mailpit service

A `mailpit` service runs `axllent/mailpit:v1.27` and joins
`talentfit-app-net`, the same internal network used by the backend. This gives
the backend access to Mailpit's SMTP listener without publishing that listener
to the host.

Only the Mailpit web interface is published, bound to the host loopback
address as `127.0.0.1:8025:8025`. Developers can open
`http://localhost:8025` to inspect captured messages. Binding to `127.0.0.1`
keeps this development interface from being exposed on every host network
interface. Mailpit is not a real mail relay: it captures messages for local
inspection rather than delivering them to recipients.

### Startup dependency

The backend now depends on `mailpit` with the condition `service_started`.
Compose starts Mailpit before starting the backend, avoiding a common race in
which the backend begins its email worker before the local SMTP container has
started. This is a startup-order condition, not a readiness check; Mailpit
does not have a health check in this change.

## Changes in `compose.yaml`

The regular Compose backend receives the same eight email variables, but its
defaults are intentionally empty except for `SMTP_PORT` (`587`) and
`SMTP_SECURE` (`false`). No Mailpit service or Mailpit startup dependency is
added to this stack. The deployment operator must supply the actual SMTP
hostname, sender, application URL, and encryption key, and provide credentials
when the chosen provider requires them.

This separation prevents the production-oriented stack from silently sending
messages to a development-only mail catcher or relying on a development sender
and URL. The Compose file passes configuration through; it does not provision
an SMTP account or verify that the supplied provider accepts mail.

## Why these settings are needed

The backend email configuration needs to know where to connect, whether and how
to authenticate, which sender identity to use, and what base URL to place in
verification links. The outbox encryption key serves a separate purpose: it
protects the queued email payload while the backend retries delivery. Without
the correct configuration, the backend cannot reliably create valid links,
connect to the intended mail server, or decrypt pending messages.

In development, Mailpit makes the full email flow testable without real
recipients or SMTP credentials. In a deployment, the same backend code can
connect to an actual SMTP provider using deployment-specific values, without
changing the Compose service definition.

## Configuration and security notes

- The backend validates email-delivery configuration. If an SMTP host is
  supplied, it also requires a valid sender, an absolute HTTP(S)
  `APP_PUBLIC_URL`, a valid 32-byte hexadecimal encryption key, and either
  both SMTP credentials or neither. Production requires `APP_PUBLIC_URL` to
  use HTTPS.
- Generate a unique encryption key with `openssl rand -hex 32`. Keep the key
  stable while encrypted messages remain in the outbox; replacing it makes
  payloads encrypted with the old key unreadable. Do not commit the key or
  SMTP password to source control.
- Compose environment variables are configuration injection, not a secrets
  manager. Supply production credentials using the deployment platform's
  protected configuration or secret mechanism, and restrict access to
  rendered Compose configuration and container environments.
- `SMTP_SECURE=false` is a default, not a universal provider setting. Set the
  value and port according to the SMTP provider's requirements; do not assume
  the development Mailpit configuration is appropriate for production.
- The production sender should use a domain and address authorized by the
  configured mail provider. The `.local` development sender is only a local
  placeholder.

## Typical use

For local development, generate a unique key with `openssl rand -hex 32`, put
it in the local `.env` as `EMAIL_OUTBOX_ENCRYPTION_KEY`, and start the
development Compose stack. Open `http://localhost:8025` to inspect messages
generated by the app. If overriding the defaults, keep `SMTP_HOST` set to the
Compose service name `mailpit` when using the local catcher.

For a deployed stack, provide real SMTP settings and credentials as required by
the provider, a verified sender, the externally reachable HTTPS application
URL, and a stable encryption key. Do not add Mailpit to the deployment stack
unless intentionally setting up a non-delivering test environment.