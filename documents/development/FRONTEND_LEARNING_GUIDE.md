# TalentFit Frontend Learning Guide

## A. Kifach kaybda frontend

1. **`apps/frontend/index.html`** fih `<div id="root"></div>`. Browser kay7taj had blassa bach y7ett l-interface. Script module kaypointi l `src/main.tsx`.
2. **`src/main.tsx`** kayimporti fonts, CSS w `App`. Kay9elleb 3la `root`. Ila ma l9ahach, kayrmi error bach lmouchkil yban f console.
3. **`createRoot(rootElement)`** kat3ti l React control 3la dak l-element. `.render(...)` katgoul lih chno y7ett fih. `StrictMode` f development kay3awd yjarrab ba3d renders w effects bach ybeyyen mochkil dyal cleanup.
4. **`BrowserRouter`** kay9ra URL w kay3ti l-components `useLocation`, `useNavigate`, `useSearchParams` w `Link`. F had projet, `App.tsx` b rassha katmatchi pathname b table dyal public pages w b `isTalentPage`. `TalentLayout` katmatchi l-path talent mlli session wajda.
5. **`App.tsx`** kat7yed trailing slash, kat7ell compatibility dyal `#privacy-policy`, katdir layout dyal password recovery f nafs fichier, w katb9a responsable 3la theme w scroll f navigation.
6. **Layout** kayjme3 navbar, contenu w footer. Haka page b7al `TalentDirectory` t9der trkez 3la search. `TalentLayout` kattsenna `GET /api/v1/auth/session` qbel ma tmounti page protected. `PublicLayout` katchecki session bach tdecidi chno yban f Home w guest pages.
7. React kay3ayet l-function dyal page. JSX kaywli description dyal interface. React kaycompare render jdid m3a li kan w kaybeddel DOM fin khas.

## B. Fin kayna kol 7aja

Kollchi hna relative l `apps/frontend`.

| Path | 3lach kayn |
| --- | --- |
| `index.html`, `src/main.tsx`, `src/App.tsx` | Browser entry, montage dyal React, theme w selection dyal page. |
| `src/layouts/` | `PublicLayout`, `TalentLayout`, `AdminLayout`, `Navbar`, `adminNavigation.ts` w `talentNavigation.ts`. Navigation helpers kayjme3o route paths, parsing dyal UUID public profile, admin routes, w ID training. |
| `src/pages/` | Folder per page. Screens kbar kay9smo UI b sections li 3ndhom responsibility wa7da, b7al `ProfileEditor.tsx`, `MessageThread.tsx`, w `AdminDashboard/AdminUsers.tsx`. |
| `src/assets/` | Images dyal logo, favicon w photos dyal team. |
| `src/assets/components/` | Shared UI b7al `AuthCard`, `TalentAvatar`, `InlineNotice` w style constants f `ui.ts`. |
| `src/services/` | `api.ts` fih types, request helpers w operations. `useChatConnection.ts` fih WebSocket, unread w presence. Types locaux kayb9aw 7da feature. |
| `src/index.css`, `vite.config.ts`, `tsconfig.json` | Theme w Tailwind, Vite plugins/proxy, w rules TypeScript. |

```mermaid
flowchart TD
  Entry["index.html and main.tsx"] --> Router["BrowserRouter"]
  Router --> App["App.tsx"]
  App --> Public["PublicLayout"]
  App --> Recovery["Password recovery layout in App"]
  App --> Talent["TalentLayout"]
  Public --> PublicPages["Home, Sign In, Sign Up, Verify Email, Terms, Privacy, 404"]
  Recovery --> PasswordPages["Forgot Password and Reset Password"]
  Talent --> Session["GET /api/v1/auth/session"]
  Session --> TalentPages["Dashboard, Directory, Profiles, Messages, Interview, Training, Settings"]
  PublicPages --> UI["assets/components"]
  PasswordPages --> API["services/api.ts"]
  TalentPages --> UI
  TalentPages --> API
  Talent --> Chat["useChatConnection.ts"]
  Chat --> Socket["/api/chat/ws"]
  API --> Backend["/api/v1"]
```

## C. Kol page w chno katdir

Prefix dyal endpoints HTTP f had section howa `/api/v1`. `GET /auth/session` kayn f public layout w Talent layout. `GET /talent/profile` f Talent layout kayjib avatar dyal navbar ila kayn. Had requests kaykhdmo b cleanup dyal `AbortController`. Navbar katrefreshi requests mlli window visible, m3a focus w kol 15 seconds.

### Public

#### Home `/` w page 404

- `Home/Home.tsx` kayjme3 `HomeSections.tsx` w `FutureLabs.tsx`. `PublicLayout` katrenderi `BrandLink`, `ThemeButton` w `LegalLinks`. State, effects w API dyal Home kaynin f layout. Page b rassha static.
- `PublicLayout` kat7fed user, sign-out w error. Effect dyal session kayredirecti Talent logged in l dashboard. `IntersectionObserver` kayreveali sections mlli ybano f viewport w `disconnect()` f cleanup.
- Features w How It Works kaymchiw l anchors. CTA kaymchi l Sign Up. Logo w footer Home link kayrj3o lfo9. Theme button kaybeddel theme. Labs fih workflow w reports preview, b badge Coming Soon. Styles f `homeStyles.ts`, UI tokens w classes dyal sections.
- Unknown path kayrenderi 404 f `App.tsx` via mode `not-found` dyal `PublicLayout`, b Back to TalentFit. Ila session Talent wajda, layout t9der tred l dashboard.

#### Sign In `/sign-in`

- `SignIn/SignIn.tsx` f guest `PublicLayout`. `AuthCard`, `InlineNotice`, `authPageFrame`, `authFieldLabel` w `field` kaybniw form. Inputs kaynin f DOM w `FormData` kat9rahom f submit.
- State kay7fed submitting w error. Effect dyal session f layout kaymanage guest redirect. Form kay3ayet `signIn` -> `POST /auth/login`. Backend kaysetti session cookie. Lien Forgot password kay7ell recovery. Create account kaymchi l Sign Up.

#### Sign Up `/sign-up`

- `SignUp/SignUp.tsx` f guest `PublicLayout`. State dyal `acceptedTerms`, `formValid`, `showTermsError`, submitting, error w registered email. Ma kaynch fetch effect f page.
- Browser kayvalidate inputs. `handleFormChange` kay9ra `:valid`. `handleTermsChange` kaybedel checkbox. Links dyal Terms w Privacy kayt7ello f tabs jdod.
- Submit kaychecki terms, kay9ra `FormData` w kay3ayet `signUp` -> `POST /auth/register/talent`. Success kaybeyyen Check your email. Consent check f browser. Request payload fih name, email w password, consent record ma kaytsiftch. UI kayreuse `AuthCard` w `InlineNotice` w styles dyal Sign In.

#### Verify Email `/verify-email?token=...`

- `VerifyEmail/VerifyEmail.tsx` f `PublicLayout`. State dyal token, submitting, verified w error. Token kayt9ra f mount. Page ma katconfirmich automatiquement.
- Verify email kay3ayet `verifyEmail` -> `POST /auth/verify-email`. Success kay7yed token mn address b `history.replaceState` w kaybeyyen Sign in. Link bla token kaybeyyen message. Styles f `ui.ts`, `AuthCard` w JSX.

#### Forgot Password `/forgot-password`

- `ForgotPassword/ForgotPassword.tsx` f recovery layout dyal `App.tsx`, m3a `BrandLink`, `ThemeButton` w `LegalFooter`. State dyal email, sending, sent w error. Ma kaynch effect f form.
- Send Reset Link kayvalidate address w kay3ayet `requestPasswordReset` -> `POST /auth/forgot-password`. Success kaybeyyen nafs message generic 3la inbox. Use a different email kayresetti input w sent state. Back to Sign In kaynavigate. Styles f `recoveryStyles.ts` w `ui.ts`.

#### Reset Password `/reset-password?token=...`

- `ResetPassword/ResetPassword.tsx` f nafs recovery layout. `useSearchParams` kay9ra token wa7ed. State dyal password, confirmation, error w status `form/saving/updated/invalid`.
- Submit kaychecki length, uppercase, number w match, w kay3ayet `resetPassword` -> `POST /auth/reset-password`. Status 400 kaymchi l invalid view. Request New Link kaymchi l Forgot Password. Back to Sign In kaynavigate. Styles f `recoveryStyles.ts` w `ui.ts`. Sign Up w Reset kol wa7da 3ndha validation li kayna f code dyalha.

#### Terms w Privacy `/terms`, `/privacy`

- `TermsOfService/TermsOfService.tsx` w `PrivacyPolicy/PrivacyPolicy.tsx` f `PublicLayout`. Text static, ma kaynch API dyal document wla page state.
- `LegalDocument` katsetti `document.title` w katfocusi heading via ref. Cleanup kayrjje3 title li kan. `LegalSection` kayneddem headings w text. `LegalLinks` w `LegalFooter` kaybano f plusieurs layouts. Styles f shared components w theme tokens.

### Pages protected b TalentLayout

#### Dashboard `/talent/dashboard`

- `TalentDashboard/TalentDashboard.tsx` kay7fed loading/ready/forbidden/error w retry. Effect dyal `getTalentDashboard` -> `GET /talent/dashboard` kayjib profile completion, stats dyal legacy practice checks w topics. `TalentLayout` kayjib reviewed topics mn `GET /interview/topics` ila kayna, sinon kayst3mel `localReviews` mn `localStorage` w kaybeyyen `reviewsSavedLocally`.
- `DashboardSections.tsx` kayrenderi `ProfileStatus`, `NextStep`, `PreparationOverview` w `TopicProgress`. Ma b9ach kay7seb percentage kaddaba dyal `overallProgress` mn quiz sghir: kol topic 3ndo state wad7a (`Not Started`, `In Progress`, `Practiced`, `Reviewed`). Links dyal `NextStep` w `TopicProgress` kaydiw nichan l **Open AI Mentor** (`/training/:id`).

#### Directory `/talent/directory`

- `TalentDirectory/TalentDirectory.tsx` kay7fed `q`, `availability`, `sort` w `view` f URL. `DirectoryResults` kay7fed profiles, cursor, count, loading, error w request li jay.
- Mlli query, availability wla sort ytbeddel, React key katbeddel w `DirectoryResults` kaybda f first page. Effect kaytsenna 250 ms f first search page, kayclear timer w kayabort qdima f cleanup.
- `searchTalentDirectory` -> `GET /talent/directory?q=...&availability=...&sort=...&cursor=...`. Server kayrjje3 profiles, nextCursor w totalCount ila kayn. Load more katpassi nafs filters w cursor li rj3. 422 specifique dyal sort kaydisable sort l server li ma kay9bloch. Retry kay3awd nafs page. Grid/List kaybeddel presentation. Result link kay7ell public profile. Styles f `fieldStyle`, `viewButtonStyle`, `TalentAvatar` w JSX.

#### My Profile `/talent/profile`

- `TalentProfile/TalentProfile.tsx` kaymanage load, edit, pending files, progress, save, retry w preview. `ProfileEditor.tsx` fih fieldsets w controls dyal photo/resume. `profileFields.ts` kayjme3 career options, formats w validation. Read view kayst3mel `TalentAvatar` w errors kayst3mlo `InlineNotice`.
- Effects kayjibo details b `getTalentProfile` -> `GET /talent/profile` w availability dyal resume b `hasTalentResume` -> `HEAD /talent/profiles/:id/resume`. Ref dyal save controller kaybloqui submit tani w kayabort request mlli page ttsedd.
- Edit Profile kaymounti form. Choose/Remove/Undo kaybeddlo staged file state. Cancel kayrmi edits. Save Changes kayvalidate skills, kaydir `PUT /talent/profile` b `saveTalentProfile`, w kayuploadi wla kaydelete files f order avatar, resume. Fail f media mn b3d details save kaykhelli l-changes li ba9in pending. Remove kaytaleb confirmation qbel staging.
- `uploadTalentProfileMedia` -> multipart `POST /talent/profile/avatar` wla `POST /talent/profile/resume`. Progress dyal XHR kay7seb bytes. Transfer complete kaybda state confirming 7tta server yrj3. Delete -> `DELETE /talent/profile/avatar` wla `DELETE /talent/profile/resume`.
- Preview kaymounti `ResumePreview`, katfetchi `GET /talent/profiles/:id/resume` w katrenderi Blob URL f dialog. Close katunmounti w katrevoke URL. Download link kayst3mel nafs GET. Styles f `ui.ts`, `editorSection`, `profileField` w JSX.

#### Public Talent Profile `/talent/:id`

- `PublicTalentProfile/PublicTalentProfile.tsx` f layout Talent. State dyal load/status/retry. `getPublicTalentProfile` -> `GET /talent/profiles/:id`. Back kayrje3 f history ila jit mn link Talent, sinon kaymchi directory.
- `ProfileFriendAction.tsx` kayjib `GET /talent/friends` w `GET /talent/friends/requests/incoming` w `/outgoing`. State kay7fed friendship, request ID, pending w error. Add -> `POST /talent/friends/requests`, Accept -> `PATCH /talent/friends/requests/:id/accept`, Decline/Cancel -> `DELETE /talent/friends/requests/:id`, Remove -> `DELETE /talent/friends/:id`. Message kaynavigate b participant ID.
- `ProfileResume` kaychecki access b HEAD. Friendship refresh kayrje3 ychecki w component identity katb9a mrbota b Talent ID. Ila ba9i 200, preview kayb9a maftou7. Ila 401/403 wla 404, access UI katbeddel w preview kattsedd. Network error kaybeyyen warning. GET li kayjib PDF mazal kaydouz mn server authorization.
- Styles f `profileSection`, shared card/buttons w JSX. `TalentAvatar` w `ResumePreview` kayt3awdo.

#### Messages, Friends w Notifications `/talent/messages`

- `Messages/Messages.tsx` kaymanage sidebar, query, active conversation, pages, cursor, errors w seen timestamps. `messageDisplay.tsx` kayformat time w avatar. `FriendsPanel` kayfetchi `GET /talent/friends`. Message kayreuse conversation wla kaybda wa7da.
- `talentMessaging.list` -> `GET /talent/conversations`, start -> `POST /talent/conversations`. Search dyal sidebar local 3la loaded items. Load more kay7fed count dyal pages w cursor. Click 3la name kaymchi profile. URL kay7fed `conversation` wla `participant`.
- `MessageThread.tsx` kaymanage messages, draft, sending, read receipts, older cursor w errors. History -> `GET /talent/conversations/:id/messages`, Send -> `POST /talent/conversations/:id/messages`, read -> `PATCH /talent/conversations/:id/read`. Load older kaypassi cursor w kaymerge b ID. Read kaystanna tab visible. Attachment prop optional. Current production layout kayst3mel default messaging service li ma fihach upload attachment.
- `useChatConnection.ts` kay7ell WebSocket `/api/chat/ws`, kaybeddel presence/unread w kaydispatchi `chat` event. Messages kayrouted l-event l thread b conversation ID. Mlli socket ma kaynach, list katpolli. Cleanup kayclose socket, timer, listeners w pending history fetches. `PresenceStatus`, `TalentAvatar`, shared button styles w JSX kaybniw UI.
- `Navbar` (li kan smiyto `StitchNavbar`) fih notification panel. Accept w Decline kay3ayto nafs requests endpoints. `TalentContactLink` kayrendre link w avatar. `Messages.tsx` daba fih 3 tabs f sidebar: `Chats`, `Friends`, w `Requests` (li kaymounti `TalentDirectory/FriendRequests.tsx` bach tchouf wla t-canceli outgoing requests w t-accepti incoming requests).

#### Interview Preparation w Legacy Practice Quiz `/talent/interview`

- `InterviewPreparation/InterviewPreparation.tsx` daba mrkez 3la flow jdida: **1. Choose Topic -> 2. Learn with AI Mentor -> 3. Practice & Feedback -> 4. Track Progress**. Kayjib roles mn `GET /interview/topics` (w kaydir fallback l `interviewTopics.ts` ila backend rj3 `404`) w stats mn `GET /talent/dashboard`.
- Kol topic fih badge dyal state (`Not Started`, `In Progress`, `Practiced`, `Reviewed`), bouton `Mark as reviewed`, action primaire **Open AI Mentor** (`/training/:id?role=...`), w link secondaire **Legacy Quiz** ghir ila topic 3ndo `hasQuiz`. Dead code dyal `assessment` prop w dialog dyal configuration li ma kanouch m-connectyin t7eydo.
- `/talent/interview?topic=...` mazal kaymounti `TalentInterview` f `TalentDashboard/TalentWorkPages.tsx` bach deep links ma ytkessrouch, w zedna fih banner kaywdeh bli hada legacy static check w kayproposi **Open AI Mentor**.

#### Topic Training `/training/:id`

- `TopicTraining/TopicTraining.tsx` kay7fed history, draft, pending/sending, review, load w error. `getTopicTraining` -> `GET /interview/topics/:id/training?role=...`. Ila backend rj3 `404`, kaybeyyen message wad7 3la endpoint li na9es (`GET/POST /api/v1/interview/topics/:id/training`) w kaykhlli bouton `Mark as reviewed` w link dyal `Back to Interview Preparation`.
- Prompt pills tbeddlo bach y3awno f study + practice + feedback (`Explain the key concepts`, `Give me a practical example`, `Ask me an interview question`, `Review and give feedback on my answer`). Enter kaysubmit, Shift+Enter katkhlli newline.

#### Settings `/talent/settings`

- `Settings/Settings.tsx` kay7fed email change (`requestEmailChange` -> `POST /auth/email/change`, confirmation f `VerifyEmail.tsx` via `confirmEmailChange`), password reset (`POST /auth/forgot-password`), toast, selected account action w error. Effect kay7ell native dialog mlli kaytselecta action.
- Sign out kaydouz men layout -> `POST /auth/logout`. Deactivate w Delete kaytalbo confirmation -> `PATCH /auth/account/deactivate` w `DELETE /auth/account`. Themes kay3ayto callback dyal `App` bach tsetti preference.

### Pages protected b AdminLayout

#### Admin Dashboard `/admin/dashboard` w Users Management `/admin/users`

- `App.tsx` daba kaymatchi `/admin/*` via `isAdminPage(pathname)` w kaymounti `AdminLayout.tsx`. `SignIn.tsx` w `PublicLayout.tsx` kayst3mlo `signedInHome(user.role)` bach `ADMIN` ymchi nichan l `/admin/dashboard`.
- `AdminLayout.tsx` kaychecki `GET /auth/session` w kaybloqui ay user li ma chich `ADMIN` b page `Administrator access required` (`403`), w guests kayredirectiw l `/sign-in`. Fih sidebar f desktop w mobile `<details>` menu li kaytsedd b Escape, navigation, w click barra.
- `AdminDashboard.tsx` kayjib live system health mn `GET /api/health` (`API`, `PostgreSQL`, `Redis`) w kayjarrab `GET /api/v1/admin/dashboard`. Ila backend rj3 `404`, kaybeyyen honestly bli administrative metrics API mazal ma wajdach bla ma ykhtare3 arqam kaddaba.
- `AdminUsers.tsx` wajed b search, role/status filters, sort, pagination, user details, w activate/deactivate controls (`GET /api/v1/admin/users`, `PATCH /api/v1/admin/users/:id/status`), w kaybeyyen state wad7a ila backend rj3 `404`.

## D. React b des analogies mn C

| Concept | Kifach t9der tfhemha |
| --- | --- |
| Function component | B7al function katakhod input w katreturni description. F React return JSX kaytsayb DOM par React, function ma katktbch pixels directement. |
| Props | B7al struct dyal arguments. Parent kay3ti values w function callbacks. L-child kay9ra props, l-parent howa li kaybeddelhom. |
| State w re-render | B7al values dyal programme, m3a `setState` li kaytlob render jdid. L-value f function katb9a snapshot dyal dak render. Bach tdependi 3la old value, sta3mel `setCount(current => current + 1)`. |
| Event handlers | B7al callback function. `onClick={retryProfile}` katpassi function. `onClick={retryProfile()}` kat3ayet daba f render. |
| Arrays w `.map()` | B7al loop katproduci array jdid. React `key` kay3tih identity dyal element bin renders. ID stable mzyan ila list katreorder. |
| Conditional render | B7al `if/else`. Return `null` ila ma khas yban walo. State dyal loading/error/ready katkhelli l-cases baynin. |
| Effects w cleanup | B7al setup/teardown dyal resource. Effect kayrun after render, mlli dependencies ytbeddlo React kaycleanup qdima qbel jdid. Ma tst3melch effect ghir bach t7seb value mn props/state. |
| Promise w async/await | Promise b7al result li mazal jay. `await` kaywa9ef execution dyal had async function, browser y9der ykmmel events. `try/catch/finally` kaymanage success, error w cleanup. |
| Fetch | Request HTTP mn browser. `response.ok` khas tchecka. HTTP 403 kayrj3 Response, network failure kayrejecti Promise. |
| TypeScript types | B7al struct declaration f ta3rif dyal fields. Types TypeScript kaymchiw f build, donc runtime data khas assertions/checks fin mohim. |
| Import/export | B7al interface bin files. `export` katbeyyen chno accessible, `import` kayst3mlo. JavaScript module kayload code w dependencies, C header howa texte preprocessor. |
| `useRef` | B7al reference persistante l wa7d value wla element DOM. React kay3ti `.current`. Changement dyalha ma kaytriggerich render. Ma katmanual manage memory b `free`. |

## E. Tailwind w design system

- Vite kayload `@tailwindcss/vite`. `src/index.css` kayimporti Tailwind v4. `@theme` fih fonts, colors w typography. `@theme inline` kayrbet `bg-canvas`, `bg-panel` w `text-muted` m3a CSS variables.
- `:root` fih light. `.dark` f `html` katbeddel colors w `color-scheme`. `App.tsx` katst3mel localStorage w `matchMedia` l System theme. `dark:` variant katrje3 l CSS selector. Navbar kayst3mel `stickyNavbar` f `ui.ts`.
- `sm:`, `md:`, `lg:` kayapplyiw classes mn breakpoint w tla3. `motion-safe:` kat7tarem preference dyal motion. Bda b style mobile, zid breakpoints fin kaybeddel layout.
- `primaryButton` w `secondaryButton` huma styles li kano deja kayst3mlo. `formAction`, `primaryFormAction` w `secondaryFormAction` kayjme3o classes repeated dyal forms. `canvasField`, `compactFormLabel`, `authPageFrame` w `authFieldLabel` 3ndhom use f plusieurs pages. `recoveryStyles`, `profileField`, `editorSection`, `profileSection` w `settingsSection` kayb9aw 7da pages. `homeStyles.ts` w `dashboardStyles.ts` kayneddmo sections dyalhom.
- Ila bghiti tbeddel style repeated, qlleb 3la l-name b `rg`, chouf users dyalo, bdel class statique w jarrab layout f light/dark w mobile. Tailwind kaydetecti full class names f source. Example `const active = "bg-primary";`.

### 10 shared components

| Component | File f `src/assets/components/` | Usage |
| --- | --- | --- |
| AuthCard | `AuthCard.tsx` | Sign In, Sign Up, Verify Email |
| BrandLink | `BrandLink.tsx` | PublicLayout, StitchNavbar, recovery header |
| ThemeButton | `ThemeButton.tsx` | PublicLayout w recovery header |
| LegalDocument | `LegalDocument.tsx` | Terms w Privacy |
| LegalSection | `LegalDocument.tsx` | Sections dyal Terms w Privacy |
| LegalLinks | `LegalLinks.tsx` | Home footer w LegalFooter |
| LegalFooter | `LegalLinks.tsx` | TalentLayout, recovery w public pages |
| TalentAvatar | `TalentAvatar.tsx` | Profile, Directory, StitchNavbar, Messages |
| TalentContactLink | `TalentContactLink.tsx` | FriendsPanel, notification list, FriendRequests |
| InlineNotice | `InlineNotice.tsx` | Sign In, Sign Up, Settings, TalentProfile, ResumePreview |

## F. Trace dyal API

```mermaid
sequenceDiagram
  actor User
  participant Editor as ProfileEditor
  participant Page as TalentProfile
  participant API as services/api.ts
  participant Backend
  User->>Editor: Save Changes
  Editor->>Page: onSave(form event)
  Page->>API: saveTalentProfile(details, signal)
  API->>Backend: PUT /api/v1/talent/profile and session cookie
  Backend-->>API: Saved profile
  API-->>Page: TalentProfileData
  Page->>Page: setProfile(savedProfile)
  opt Pending resume file
    Page->>API: uploadTalentProfileMedia(resume, file)
    API->>Backend: POST multipart /api/v1/talent/profile/resume
    API-->>Page: Progress events and server confirmation
    Page->>Page: setResume(present)
  end
  Page-->>User: Render saved changes
```

1. **Sign In** -> `handleSubmit` -> `signIn` -> POST login. Browser kay7fed HttpOnly cookie li server kaysetti. Frontend kaynavigate, session check kayverify user w role, layout kayrenderi dashboard.
2. **Directory filter** -> `updateParam` -> URL -> new `DirectoryResults` -> effect -> `searchTalentDirectory`. Response katsetta f `page`. Load more kay3awd nafs query b `nextCursor` exact. Return t9der t3ti `null` cursor bach Load more ykhtafi.
3. **Receive message** -> server WebSocket -> `useChatConnection` -> `chat` EventTarget -> Messages kayupdate preview, unread w kayroute event to thread -> `setMessages` katmerge b ID -> UI katrenderi message. `markRead` kaypersisti read state f backend.
4. **Preview resume** -> open dialog -> `getTalentResume` -> backend kaychecki access -> browser kaycreate Blob URL. `ResumePreview` kat7fed URL f state w katrevoke URL fin kattsedd. Blob URL temporary f browser. Permission dyal direct download katb9a f server.

## G. Hooks li kaynin f code

| Hook | 3lach kayn | Example w chno ytra bla bih |
| --- | --- | --- |
| `useState` | Kay7fed values li katbeddel UI | `SignUp` kat7fed checkbox. B local variable 3adi kayt3awed initialise kol render w UI ma katupdatech mlli tassigni. |
| `useEffect` | Kayrbet React m3a resource externe | Directory effect kayfetchi b search params w kayabort f cleanup. Without effect, typing t9der tkhelli result qdim ila requests ma tmanagewch. |
| `useRef` | Mutable value persistante wla DOM pointer | `ProfileEditor` kayfocusi file input via ref, `TalentProfile` kayst3mel ref l current save controller. Local variable dyal function kattsna3 f kol render. |
| `useCallback` | Stable function reference ila kayn dependency | `Messages.updatePreview` katst3mel f effect dyal listeners. Stable reference katkhlli effect ma y3awedch subscribe kol render. `PracticeTopic` katst3melha bach loader ytbeddel m3a topic ID. |
| `useLocation` | Kay9ra pathname, search, hash w navigation state | `App` katselecti page w katmanage scroll. Router location katupdate mlli Link wla browser Back ytbeddel. |
| `useNavigate` | Navigation programmatically | Sign-in kaynavigate mn b3d response. Profile Back kayst3mel `navigate(-1)` ila location state kaygoul jai mn Talent. |
| `useSearchParams` | Read/write dyal query string | Directory kat9ra sort w katktb q. URL katb9a sharable w browser y9der yerj3 l nafs query. |
| `useChatConnection` | Hook local kayjme3 live connection w state dyal navbar/messages | `TalentLayout` kat3ayeto b user ID w friendship version. Kaydir cleanup dyal socket, timeout w fetch. |

`useMemo` w `useContext` ma mst3mlin-ch directement f had source. Hooks khas yb9aw f top level dyal function component wla custom hook bach React y3ref tartibhom.

## H. As2ila dyal evaluation

- **3lach React?** Bach n9smo l-interface l components w n3abro 3la UI mn state. React kayupdate DOM mlli state/props tbeddlo.
- **Fin kaybda code?** Browser kayload `index.html`, module kaych3el `main.tsx`, `createRoot` kaymounti Router w `App`.
- **Kifach kat9der t3ref anahowa user?** `GET /api/v1/auth/session` kayrj3 user li mrbout b session cookie. `TalentLayout` katchecki role qbel render dyal Talent pages.
- **3lach effect khas cleanup?** Search qdima t9der trj3 mn b3d jdida. Abort w check dyal signal kaybloquiw stale update. WebSocket cleanup kaypreventi duplicate listeners w connections.
- **Kifach realtime kaywsel?** Server kaypushi event via WebSocket. Hook kaybeddel unread/presence w kaydispatchi event. Active MessageThread kaymerge message f state.
- **Kifach kayt7seb upload progress?** `loaded / total` mn XHR upload event. Ila total ma3roufch, indicator indeterminate. Browser y9der ykmmel send qbel server yconfirmi.
- **3lach Cancel f Profile ma kaysavech?** Staged file w form edits mazal f UI. Save Changes howa li kayrun PUT w media requests.
- **Chno opaque cursor?** Value server kayrj3. Frontend kayrj3ha kif ma hiya. Mlli q/filter/sort ytbeddel, first page katbda b cursor null.
- **Kifach kat7mi CV?** HEAD kay3ti UI indication, GET kayverify access f backend. Blob URL kaytcleanup f Close. Friendship recheck ma kayremountich preview 7tta ila permission tbdlat.
- **3lach shared Tailwind constants?** B7al constants b smiyat. Wa7d changement f class repeated kayban f users dyalha, w design kayb9a consistent.
- **Chno li server howa responsable 3lih?** Authorization, validation, storage w session. Frontend kaybeyyen validation w states, server kaydecidi wach request permitted.

## I. Files li tbdlo f refactor

Paths relative l `apps/frontend/src`.

| File | L-far9 w 3lach |
| --- | --- |
| `assets/components/ui.ts` | Jme3 l-classes identiques dyal form buttons, labels, canvas inputs w auth layout. |
| `layouts/TalentLayout.tsx` | Smma actions dyal session retry w profile Back. |
| `pages/ForgotPassword/ForgotPassword.tsx` | Smma reset dyal email w sta3mel shared recovery styles. |
| `pages/ForgotPassword/recoveryStyles.ts` | Card, field, error w heading li kayt3awdo bin Forgot w Reset. |
| `pages/ResetPassword/ResetPassword.tsx` | Ikhtar title, icon w description b branches wta7in. Validation katfere9 invalid password 3la confirmation mismatch. |
| `pages/SignIn/SignIn.tsx` | Reuse frame w labels li kayt3awdo f forms. |
| `pages/SignUp/SignUp.tsx` | Smma handlers dyal native form validation w terms checkbox. |
| `pages/VerifyEmail/VerifyEmail.tsx` | Reuse auth frame. |
| `pages/TalentProfile/TalentProfile.tsx` | Khlla data fetching, save, pending media w preview f page. Loading, error, edit w view kaybano b branches. |
| `pages/TalentProfile/ProfileEditor.tsx` | Jme3 form, photo picker, resume picker w Undo UI. |
| `pages/TalentProfile/profileFields.ts` | Jme3 options, media formats, file validation w types dyal pending changes. |
| `pages/PublicTalentProfile/PublicTalentProfile.tsx` | BesseT rendering dyal links w retry. Khlla resume permission lifecycle f page. |
| `pages/PublicTalentProfile/ProfileFriendAction.tsx` | Jme3 load w actions dyal relationship f component wa7ed. |
| `pages/TalentDirectory/TalentDirectory.tsx` | Wadde7 fin katreplace first page w fin katappend page jdida. |
| `pages/Messages/Messages.tsx` | Khlla sidebar, conversation list w routing dyal events f page. Loading, error w empty list kaybano b branches. |
| `pages/Messages/MessageThread.tsx` | Fichier dyal message history, composer, read receipt w pagination dyal thread. |
| `pages/Messages/messageDisplay.tsx` | Reuse avatar dyal participant, time format w message types. |
| `pages/InterviewPreparation/InterviewPreparation.tsx` | Smma role selection w retry. Reuse classes dyal forms. |
| `pages/TopicTraining/TopicTraining.tsx` | Wadde7 prose/code rendering w smma retry w Enter handler. |
| `pages/Settings/Settings.tsx` | Reuse section, form styles w smma Change email handler. |
| `services/api.ts` | BesseT kifach kaytformatta label dyal validation error. |
