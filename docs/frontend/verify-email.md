# Verify email

## 1. 3lach kayna?

`/verify-email?token=…` hiya route publique li backend kay7ett f email. L-user kayconfirmi email w kay9der ysigni in.

## 2. Kifach mabniya?

[VerifyEmail.tsx](../../apps/frontend/src/pages/VerifyEmail/VerifyEmail.tsx) kat9ra token b `URLSearchParams`. `handleVerify()` kaytsenna click qbel request. `submitting`, `error` w `verified` kayhddo ach kayban. F success, `window.history.replaceState` kay7yed token mn URL.

## 3. Kifach mrbouta b backend?

| Action | Function | HTTP | Frontend request | Backend handler | UI |
| --- | --- | --- | --- | --- | --- |
| Verify email | `handleVerify()` | POST `/api/v1/auth/verify-email` | `verifyEmail()`, `services/api.ts` | `verifyEmailController`, `apps/backend/src/modules/auth/auth.controller.ts` | Email verified w link l-Sign in. |

L-header kaychecki session f `PublicLayout`, chof [Home](home.md).

## 4. Chno kaydouz?

Request exemple `{"token":"<token dyal 43 characters base64url>"}`. 200 kayrje3 `{"message":"Email address verified."}`. Token kaytssta3mel merra w kayexpire mor 24 sa3a. Format ghalet `422`; invalid, expired ola déjà used `400`. Ila token man9ous, kayban message f page w ma katsift 7tta request dyal verification.

## 5. Kifach t3awd tbniha?

1. Bda b page w `useSearchParams`. Verify belli link bla token kaybeyyen error.
2. Zid button w `handleVerify`. Sift token ghir f click.
3. Zid `verified` state, neqqi URL w zid Sign in link. Tchecka success w error.

**Exercice.** Beddel title dyal browser f success b `document.title` w rje3 l-9dim mlli page katsed.

## 6. Kifach ttestiha?

7ell lien mn Mailpit, klik Verify email, w verify **Email verified** w token t7yed mn URL. 3awed 7ell nafs lien w klik bach tchouf error dyal token déjà utilisé.
