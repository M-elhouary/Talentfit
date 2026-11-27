# Sign in

## 1. 3lach kayna?

`/sign-in` page publique llli 3endo compte w vérifia email dyalo. Ila login daz, kayrje3 l-Home w kayban email dyalo f header.

## 2. Kifach mabniya?

[SignIn.tsx](../../apps/frontend/src/pages/SignIn/SignIn.tsx) katreuse `AuthCard`. `handleSubmit()` kay9ra `email` w `password` b `FormData`. `submitting` kaydisable button w `error` kaybeyyen message. Ba3d success, `window.location.replace("/")` katrje3 l-Home. `getSession()` f `PublicLayout` kat9ra session.

## 3. Kifach mrbouta b backend?

| Action | Function | HTTP | Frontend request | Backend handler | UI |
| --- | --- | --- | --- | --- | --- |
| Sign in | `handleSubmit()` | POST `/api/v1/auth/login` | `signIn()`, `services/api.ts` | `loginController`, `apps/backend/src/modules/auth/auth.controller.ts` | 200: header kaybayan compte, w `window.location.replace("/")`. |
| Reload | `getSession()` mn `PublicLayout` | GET `/api/v1/auth/session` | `services/api.ts` | `getSessionController`, nafs file | Header kayrje3 l-session ila ba9ya valid. |

## 4. Chno kaydouz?

- Request exemple `{"email":"sam@example.test","password":"ExamplePass123"}`.
- 200 `{"user":{"id":"demo-id","email":"sam@example.test","role":"TALENT"}}` w cookie `sid` HttpOnly. React ma kay9rach l-cookie, `credentials: "include"` katkhlli browser ydouzha.
- Backend kaytrim w kaylowercase email w kayvalidate password kayn. `401` ila credentials ghalta, `403 EMAIL_NOT_VERIFIED` ila email mazal, `422` ila JSON invalide, `429` ila fat rate limit. Error kayban f form w input kayb9a.
- GET session bla body kayrje3 nafs `user` ila cookie valid, ola `401` ila guest.

## 5. Kifach t3awd tbniha?

1. Bda b page w form fih email w password. 7ell `/sign-in` w 9leb 3la labels.
2. Connecti submit b `handleSubmit`. 9ra inputs b `FormData`, w passihom l-`signIn`.
3. Zid pending w error state. Ila request kattsenna, button khas ytw9ef. Ila fachlat, khas message.
4. Mlli user yerje3 mn backend, 3ayet l-`window.location.replace("/")`. Reload bach tchecki cookie.

**Exercice.** Zid bouton show/hide password b state local.

## 6. Kifach ttestiha?

F dev, signin b compte vérifié, reload l-Home w checki email f nav. Klik Sign out. Jerrb password ghalta w checki l-error. Jerrb compte ba9i ma vérifiahch bach tchouf message dyal verification.
