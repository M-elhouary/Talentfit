# Admin interface

Ported from `pixel-by-pixel-showcase` and kept desktop-only (minimum width 1280px).
Start with `npm run dev:frontend` and open `/admin`.

Routes: `/admin`, `/admin/users`, `/admin/companies`, `/admin/challenges`,
The Stitch Remix does not define an admin landing page. Admin routes and verification workflows remain deferred.

All mock records, metrics, charts, notifications, administrator identity, and
settings values have been removed. Unavailable totals display `—` rather than
zero. Sections display an explicit unavailable state until the backend is ready.
Exports, record actions, and settings saves are unavailable. No fake success or
local-only mutation is presented as a live operation.

No admin API requests or authentication integration have been added. Connecting
real data requires the backend endpoints and session/authorization contracts;
the interface does not automatically switch to live data when a backend starts.

Public routes `/`, `/sign-in`, and `/sign-up` retain their existing behavior.
Admin assets and styles load separately from the public pages.

`sections.ts` contains UI labels and route keys only. Shared UI files contain
only the helpers currently used by the admin screens; there is no mock data
store, CSV implementation, chart library, or backend health scaffold.
