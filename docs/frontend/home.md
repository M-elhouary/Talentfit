# Home

## 1. 3lach kayna?

`/` hiya landing publique dyal TalentFit. Kat9der t7ellha bla compte. Fiha amtila React, JavaScript, SQL w Git, w checklist dyal chno tchouf f jawbek. Footer fih privacy notice lli kat7ell f nafs page.

## 2. Kifach mabniya?

- [App.tsx](../../apps/frontend/src/App.tsx) kayrenderi `Home` dakhla f `PublicLayout` ila `window.location.pathname` howa `/`. Ay path akhor kaybeyyen **Page not found**.
- [Home.tsx](../../apps/frontend/src/pages/Home/Home.tsx) fih l-hero, `PracticeExample()` w checklist mn `practiceTips`. State `example` f `PracticeExample` katbda b React. `setExample(item)` katbeddel sou2al w code. `<details>` katkhlli l-user y7ell explanation f kol topic. Sample interview feedback kaybeyyen exemple statique dyal answer w feedback.
- [PublicLayout.tsx](../../apps/frontend/src/layouts/PublicLayout.tsx) kayrenderi logo w theme button. Footer kayban ghir f Home. `publicFrame` kayw7ed l-width w les marges. `privacyDialog` kaychd reference l-`<dialog>` bach y7ello mn footer.
- `theme` f `App` katbda b `readSavedTheme()`. `toggleTheme()` katbeddel state, w `useEffect` kayapply class `dark` f `<html>` w kay7fed l-choice.

## 3. Kifach mrbouta b backend?

| Action | Function f frontend | HTTP method w path | Request file | Backend handler | Chno kaytbeddel f UI |
| --- | --- | --- | --- | --- | --- |
| Try a practice question | Anchor f `Home()` | — | — | — | Katmchi l-`#practice-example`. |
| React / JavaScript / SQL / Git | `setExample(item)` | — | — | — | Katbeddel l-example. |
| Show explanation | `<details>` f `PracticeExample()` | — | — | — | Kayban shar7 dyal topic sélectionné. |
| Toggle theme | `toggleTheme()` f `App` | — | — | — | L-colors w logo kaytbeddlo. |
| Privacy policy | `privacyDialog.current?.showModal()` f `PublicLayout` | — | — | — | Privacy notice katban f nafs page. |

L-amtila ma kaydirouch API calls. `PublicLayout` kaychecki compte b `GET /api/v1/auth/session`; Sign out kaydir `POST /api/v1/auth/logout`. Chof [Sign in](sign-in.md).

## 4. Chno kaydouz?

`practiceExamples` array statique fih `topic`, `question`, `code` w `explanation`. L-theme f local storage b key `talentfit-theme`. Ma kayn 7tta JSON request ola response. Ila browser kayblocki local storage, l-theme kaybeddel f dik ziyara.

## 5. Kifach t3awd tbniha?

1. Exporti `Home()` mn page file w renderiha f `App` ila pathname howa `/`. Bda b heading w chofha f browser.
2. Zid hero b anchor `#practice-example` w `PracticeExample` b nafs ID. Klik l-anchor bach tchecki navigation.
3. Zid `practiceExamples` w state `example`. Renderi buttons b `map` w l-code f `<pre><code>`. Klik SQL bach tchouf l-query. Zid `<details>` b key dyal topic bach explanation ttsed mlli tbeddel topic.
4. Zid checklist w reuse `publicFrame` f page w layout. F footer, zid button li kay7ell dialog b `showModal()` w button Close dakhla f form b `method="dialog"`.

**Exercice.** Zid exemple TypeScript f `practiceExamples` w jerrb l-bouton jdid.

## 6. Kifach ttestiha?

1. 7ell `/` w klik **Try a practice question**. Beddel topic l-SQL w checki `LEFT JOIN`. Klik **Show explanation**, bddel l-Git w chof explanation tseddat.
2. Beddel theme w reload. Checki belli logo f dark mode bayn byed w theme kayb9a.
3. Klik **Privacy policy**. Sedd dialog b Escape ola Close. Khas tb9a f `/`.
4. 7ell `/talent/dashboard`. Khas tban **Page not found** w link kayrje3 l-Home.
