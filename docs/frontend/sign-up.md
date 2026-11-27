# Create account

## 1. 3lach kayna?

`/sign-up` publique. L-user kaycreate compte Talent w kaytsenna lien dyal email.

## 2. Kifach mabniya?

[SignUp.tsx](../../apps/frontend/src/pages/SignUp/SignUp.tsx) katreuse `AuthCard`. `handleSubmit()` kay9ra form b `FormData`. `submitting` kaydisable button, `error` kaybeyyen backend message, w `registeredEmail` kaybeddel form b **Check your email**.

## 3. Kifach mrbouta b backend?

| Action | Function | HTTP | Frontend request | Backend handler | UI |
| --- | --- | --- | --- | --- | --- |
| Create account | `handleSubmit()` | POST `/api/v1/auth/register/talent` | `signUp()`, `services/api.ts` | `registerTalentController`, `apps/backend/src/modules/auth/auth.controller.ts` | 201: Check your email. |
| Privacy policy | Anchor `#privacy-policy` | — | — | — | Dialog kayt7ell f nafs page. |

L-header kaychecki session f `PublicLayout`, chof [Home](home.md).

## 4. Chno kaydouz?

- Request exemple `{"firstName":"Sam","lastName":"Amine","email":"sam@example.test","password":"ExamplePass123"}`.
- Response `201` `{"user":{"id":"demo-id","email":"sam@example.test","role":"TALENT"},"emailVerificationRequired":true}`. Account kaytcrea w email kaydkhol l-outbox. Session katsayb mn ba3d, f login.
- Backend kayvalidate smiya 1–100 characters, email valide, password 8+ fih 7arf w ra9m. Invalid request `422`, duplicate `409`, email delivery config man9sa `503`, rate limit `429`. UI katbeyyen message.

## 5. Kifach t3awd tbniha?

1. Zid page b form w required inputs, w link l-Privacy policy. Tchecka route `/sign-up`.
2. Zid `handleSubmit` w 3ayet l-`signUp` b les quatre values. Chof request f Network.
3. Zid loading w error. Mlli l-backend yconfirmi verification required, 7ett email f `registeredEmail`. Khas **Check your email** ykhllef form.

**Exercice.** Zid feedback dyal password fih ra9m qbel request.

## 6. Kifach ttestiha?

F dev b Mailpit, sta3mel test address, submiti w chof **Check your email**. 7ell message f Mailpit w verify l-link. Jerrb nafs email bach tchouf duplicate error.
