# TalentFit Frontend Learning Guide

## A. Kifach kaybda frontend

1. **`apps/frontend/index.html`** fih `<div id="root"></div>`. Browser kay7taj had blassa bach y7ett l-interface. Script module kaypointi l `src/main.tsx`.
2. **`src/main.tsx`** kayimporti fonts, CSS w `App`. Kay9elleb 3la `root`. Ila ma l9ahach, kayrmi error bach lmouchkil yban f console.
3. **`createRoot(rootElement)`** kat3ti l React control 3la dak l-element. `.render(...)` katgoul lih chno y7ett fih. `StrictMode` f development kay3awd yjarrab ba3d renders w effects bach ybeyyen mochkil dyal cleanup.
4. **`BrowserRouter`** kay9ra URL w kay3ti l-components `useLocation`, `useNavigate`, `useSearchParams` w `Link`. F had projet, `App.tsx` b rassha katmatchi pathname b table dyal public pages w b `isTalentPage`. `TalentLayout` katmatchi l-path talent mlli session wajda.
5. **`App.tsx`** kat7yed trailing slash, kat7ell compatibility dyal `#privacy-policy`, katdelegui l password recovery l `PasswordRecoveryLayout`, w katb9a responsable 3la theme w scroll f navigation.
   L-entry b7al `main()` f C. Mn b3d l-mount, browser kaydispatchi events w React kay3awed yrenderi components mlli props wla state ytbeddlo.
6. **Layout** kayjme3 navbar, contenu w footer. Haka page b7al `TalentDirectory` t9der trkez 3la search. `TalentLayout` kattsenna `GET /api/v1/auth/session` qbel ma tmounti page protected. `PublicLayout` katchecki session bach tdecidi chno yban f Home w guest pages.
7. React kay3ayet l-function dyal page. JSX kaywli description dyal interface. React kaycompare render jdid m3a li kan w kaybeddel DOM fin khas.

## B. Fin kayna kol 7aja

Kollchi hna relative l `apps/frontend`.

| Path | 3lach kayn |
| --- | --- |
| `index.html`, `src/main.tsx`, `src/App.tsx` | Browser entry, montage dyal React, theme w selection dyal page. |
| `src/layouts/` | `PublicLayout`, `TalentLayout`, `Navbar` w `talentNavigation.ts`. Navigation helpers kayjme3o route paths w kay9raw UUID dyal public profile w ID dyal training. |
| `src/pages/` | Folder per page. Screens kbar kay9smo UI b sections li 3ndhom responsibility wa7da, b7al `ProfileEditor.tsx` w `MessageThread.tsx`. |
| `src/assets/` | Images dyal logo, favicon w photos dyal team. |
| `src/assets/components/` | Shared UI b7al `AuthCard`, `TalentAvatar`, `InlineNotice` w style constants f `ui.ts`. |
| `src/services/` | `apiClient.ts` fih transport w error handling. Feature API files fihom types w operations dyal domaine dyalhom. `useChatConnection.ts` fih WebSocket, unread w presence. Types locaux kayb9aw 7da feature. |
| `src/index.css`, `vite.config.ts`, `tsconfig.json` | Theme w Tailwind, Vite plugins, w rules TypeScript. |

```mermaid
flowchart TD
  Browser["Browser"] --> Entry["index.html and main.tsx"]
  Entry --> React["React createRoot"]
  React --> Router["BrowserRouter"]
  Router --> App["App.tsx"]
  App --> Public["PublicLayout"]
  App --> Recovery["PasswordRecoveryLayout"]
  App --> Theme["useTheme()"]
  App --> Talent["TalentLayout"]
  Public --> PublicPages["Home, Sign In, Sign Up, Verify Email, Terms, Privacy, 404"]
  Recovery --> PasswordPages["Forgot Password and Reset Password"]
  Talent --> Session["useTalentSession"]
  Session --> API
  Session --> TalentPages["Dashboard, Directory, Profiles, Messages, Interview, Training, Settings"]
  PublicPages --> UI["assets/components"]
  PasswordPages --> API["Feature API services"]
  TalentPages --> UI
  TalentPages --> API
  Talent --> Chat["useChatConnection.ts"]
  Chat --> Socket["/api/chat/ws"]
  API --> Client["apiClient.ts"]
  Client --> Backend["Backend /api/v1"]
```

## C. Kol fichier f frontend

Bda b fichier dyal screen li katbghi tbeddel. L-imports kaybeyno fin kaydouz l-flow mn UI l service, w l-callers kaybeyno fin t9der ybdel behavior.
Imports locaux w callers f had section kaybdew mn `apps/frontend/`. Imports dyal packages kaybano b smiythom.

### Entry, theme w build

- **`apps/frontend/index.html`**. Browser kay9ra HTML shell, title, viewport w favicon. `#root` howa DOM node li React kaymounti fih. Kayimporti `src/main.tsx`, `src/assets/talentfit-favicon-dark.png`, `src/assets/talentfit-favicon-light.png`. Kaytsta3mel mn browser w Vite.
- **`apps/frontend/package.json`**. Workspace dyal frontend. Kayjme3 dependencies w scripts `typecheck` w `build`. Kaytsta3mel mn npm workspace w Vite build.
- **`apps/frontend/src/App.tsx`**. Kay9ra `pathname`, `search` w `hash`. Public page table, Talent routes, password recovery, alias dyal privacy w 404 kaybano f nafs l-function. Kayresetti scroll illa ila kayn anchor. Kayimporti `react`, `react-router`, `src/layouts/PasswordRecoveryLayout.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/TalentLayout.tsx`, `src/layouts/talentNavigation.ts`, `src/pages/Home/Home.tsx`, `src/pages/SignIn/SignIn.tsx`, `src/pages/SignUp/SignUp.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`, `src/pages/PrivacyPolicy/PrivacyPolicy.tsx`, `src/pages/TermsOfService/TermsOfService.tsx`, `src/useTheme.ts`. Kaytsta3mel f `src/main.tsx`.
- **`apps/frontend/src/index.css`**. Fonts, Tailwind theme tokens, light/dark variables, animation w global styles. Classes dyal sections kayb9aw f files dyalhom. Kayimporti `tailwindcss`. Kaytsta3mel f `src/main.tsx`.
- **`apps/frontend/src/main.tsx`**. Entry f JavaScript. Kayverify root, kayimporti fonts w CSS, w kayrenderi `App` f `StrictMode` w `BrowserRouter`. Kayimporti `react`, `react-router`, `react-dom/client`, `@fontsource-variable/inter`, `@fontsource-variable/jetbrains-mono`, `src/App.tsx`, `src/index.css`. Kaytsta3mel f `index.html`.
- **`apps/frontend/src/useTheme.ts`**. Kay7fed `theme` f state, kayloadi `talentfit-theme` mn storage, w kayrbet system color preference m3a class `dark`. `setTheme` w `toggleTheme` kaytpassaw l UI. Effect kay7yed listener. Kayimporti `react`, `src/assets/components/ThemeButton.tsx`. Kaytsta3mel f `src/App.tsx`.
- **`apps/frontend/tsconfig.json`**. Rules TypeScript b strict mode, JSX w bundler resolution. `src` howa scope dyal typecheck. Kaytsta3mel mn TypeScript typecheck.
- **`apps/frontend/vite.config.ts`**. Startup dyal Vite w plugins React w Tailwind CSS. Requests `/api` kaymchiw l backend via reverse proxy f deployment. Kayimporti `vite`, `@vitejs/plugin-react`, `@tailwindcss/vite`. Kaytsta3mel mn Vite build.

### Images w browser assets

- **`apps/frontend/src/assets/Adam.png`**. Photo dyal Adam Zahraoui f Meet the Team. Kaytsta3mel f `src/pages/Home/HomeSections.tsx`.
- **`apps/frontend/src/assets/Dryouch.png`**. Photo dyal Mohamed Dryouch f Meet the Team. Kaytsta3mel f `src/pages/Home/HomeSections.tsx`.
- **`apps/frontend/src/assets/Mohamed.png`**. Photo dyal Mohamed El-Houary f Meet the Team. Kaytsta3mel f `src/pages/Home/HomeSections.tsx`.
- **`apps/frontend/src/assets/Salah.png`**. Photo dyal Salah Eddine Hrimeche f Meet the Team. Kaytsta3mel f `src/pages/Home/HomeSections.tsx`.
- **`apps/frontend/src/assets/talentfit-favicon-dark.png`**. Browser favicon dyal dark system preference. Kaytsta3mel f `index.html`.
- **`apps/frontend/src/assets/talentfit-favicon-light.png`**. Default browser favicon. Kaytsta3mel f `index.html`.
- **`apps/frontend/src/assets/talentfit-logo-dark.png`**. Logo dyal dark theme. Kaytsta3mel f `src/assets/components/BrandLink.tsx`.
- **`apps/frontend/src/assets/talentfit-logo-light.png`**. Logo dyal light theme. Kaytsta3mel f `src/assets/components/BrandLink.tsx`.

### Shared components

- **`apps/frontend/src/assets/components/AuthCard.tsx`**. Shared shell dyal account forms. `children` katkhlli page tdkhel form wla success content. Kayimporti `react`. Kaytsta3mel f `src/pages/SignIn/SignIn.tsx`, `src/pages/SignUp/SignUp.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`.
- **`apps/frontend/src/assets/components/BrandLink.tsx`**. Link dyal logo, kaykhtar light/dark asset b CSS. `href`, `label` w `onClick` kaykhelliw navbar t7edded destination. Kayimporti `react`, `react-router`, `src/assets/talentfit-logo-light.png`, `src/assets/talentfit-logo-dark.png`. Kaytsta3mel f `src/layouts/Navbar.tsx`, `src/layouts/PasswordRecoveryLayout.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/assets/components/InlineNotice.tsx`**. Shared feedback li kaybeyyen `children`, w `tone` kaykhtar error wla success m3a role monassib. Kaytsta3mel f `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/Settings.tsx`, `src/pages/SignIn/SignIn.tsx`, `src/pages/SignUp/SignUp.tsx`, `src/pages/TalentProfile/ResumePreview.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`.
- **`apps/frontend/src/assets/components/LegalDocument.tsx`**. Shared legal page shell w `LegalSection`. Props dyal title, summary, content. Effect kaysetti document title, kayfocusi heading w kayrje3 title f cleanup. Kayimporti `react`. Kaytsta3mel f `src/pages/PrivacyPolicy/PrivacyPolicy.tsx`, `src/pages/TermsOfService/TermsOfService.tsx`.
- **`apps/frontend/src/assets/components/LegalLinks.tsx`**. Shared links dyal Privacy w Terms w Footer li katrenderihom. Kayimporti `react-router`. Kaytsta3mel f `src/layouts/PasswordRecoveryLayout.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/assets/components/TalentAvatar.tsx`**. Kayrendre image mn `avatarUrl` wla initials mn `name`. `size` w props dyal presence kay7ddo look. Image error kaybeddel l fallback. Kayimporti `lucide-react`, `react`. Kaytsta3mel f `src/assets/components/TalentContactLink.tsx`, `src/layouts/Navbar.tsx`, `src/pages/Messages/messageDisplay.tsx`, `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`, `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ProfileOverview.tsx`.
- **`apps/frontend/src/assets/components/TalentContactLink.tsx`**. Kaybni link l public profile mn `userId` w kayrendre smiya, titre w avatar ila kaynin f `profile`. Kayimporti `react`, `react-router`, `src/layouts/talentNavigation.ts`, `src/services/profileApi.ts`, `src/services/friendsApi.ts`, `src/assets/components/TalentAvatar.tsx`. Kaytsta3mel f `src/layouts/Navbar.tsx`, `src/pages/Messages/FriendsPanel.tsx`, `src/pages/TalentDirectory/FriendRequests.tsx`.
- **`apps/frontend/src/assets/components/ThemeButton.tsx`**. Bouton shared kay3ayet `onToggleTheme`; CSS katbeddel icon b theme. Type `Theme` kaywssaf light, dark w system. Kayimporti `lucide-react`, `src/assets/components/ui.ts`. Kaytsta3mel f `src/layouts/PasswordRecoveryLayout.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/TalentLayout.tsx`, `src/pages/Settings/Settings.tsx`, `src/useTheme.ts`.
- **`apps/frontend/src/assets/components/ui.ts`**. Statik classes li kat3awdo f buttons, cards, navbars, form fields, labels w auth frames. Kaytsta3mel f `src/assets/components/ThemeButton.tsx`, `src/layouts/Navbar.tsx`, `src/layouts/PasswordRecoveryLayout.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/TalentLayout.tsx`, `src/layouts/recoveryStyles.ts`, `src/pages/Home/ForgotPassword/ForgotPassword.tsx`, `src/pages/Home/HomeSections.tsx`, `src/pages/Home/homeStyles.ts`, `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`, `src/pages/InterviewPreparation/interviewStyles.ts`, `src/pages/Messages/FriendsPanel.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/Messages/Messages.tsx`, `src/pages/PublicTalentProfile/ProfileFriendAction.tsx`, `src/pages/PublicTalentProfile/ProfileResume.tsx`, `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`, `src/pages/ResetPassword/ResetPassword.tsx`, `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/settingsStyles.ts`, `src/pages/SignIn/SignIn.tsx`, `src/pages/SignUp/SignUp.tsx`, `src/pages/SignUp/SignUpTerms.tsx`, `src/pages/TalentDashboard/DashboardSections.tsx`, `src/pages/TalentDashboard/TopicProgress.tsx`, `src/pages/TalentDashboard/dashboardStyles.ts`, `src/pages/TalentDirectory/FriendRequests.tsx`, `src/pages/TalentDirectory/directoryStyles.ts`, `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ResumePreview.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`, `src/pages/TalentProfile/profileStyles.ts`, `src/pages/TopicTraining/TopicTraining.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`.

### Layouts w navigation

- **`apps/frontend/src/layouts/Navbar.tsx`**. Sticky Talent header, links, unread count, bell w account menu. Props mn `TalentLayout`; refs dyal native details kattsedd b navigation, Escape w click barra. Requests state f hook. Kayimporti `react-router`, `src/assets/components/BrandLink.tsx`, `src/assets/components/TalentAvatar.tsx`, `src/assets/components/ui.ts`, `src/assets/components/TalentContactLink.tsx`, `lucide-react`, `react`, `src/layouts/talentNavigation.ts`, `src/layouts/useNavbarRequests.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/layouts/PasswordRecoveryLayout.tsx`**. Shared header, body w footer dyal Forgot w Reset. Props `isResetPage`, `search` w theme handler. Kaypassi `requestPasswordReset` w `resetPassword` l pages. Kayimporti `src/assets/components/BrandLink.tsx`, `src/assets/components/LegalLinks.tsx`, `src/assets/components/ThemeButton.tsx`, `src/assets/components/ui.ts`, `src/pages/Home/ForgotPassword/ForgotPassword.tsx`, `src/pages/ResetPassword/ResetPassword.tsx`, `src/services/authApi.ts`. Kaytsta3mel f `src/App.tsx`.
- **`apps/frontend/src/layouts/PublicLayout.tsx`**. Header/footer public, session check, guest redirects, sign out w Home reveal. Kayst3mel `getSession` w `signOut`. Request w observer taytcleanupaw. Kayimporti `react-router`, `react`, `src/assets/components/LegalLinks.tsx`, `src/assets/components/BrandLink.tsx`, `src/assets/components/ThemeButton.tsx`, `src/assets/components/ui.ts`, `src/services/apiClient.ts`, `src/services/authApi.ts`, `src/layouts/talentNavigation.ts`, `src/pages/Home/homeStyles.ts`. Kaytsta3mel f `src/App.tsx`.
- **`apps/frontend/src/layouts/README.md`**. Note 3la Talent navigation, branding, w storage dyal theme. Kaytsta3mel mn devs li kay9raw navigation.
- **`apps/frontend/src/layouts/TalentLayout.tsx`**. Kayrbet session, navbar, avatar, friendship refresh, WebSocket w route content. Kayloadi profile avatar w topic reviews, kay7fed local reviews, w kaypassi callbacks l pages. Kayimporti `react`, `react-router`, `src/assets/components/LegalLinks.tsx`, `src/assets/components/BrandLink.tsx`, `src/assets/components/ThemeButton.tsx`, `src/assets/components/ui.ts`, `src/pages/TalentDashboard/TalentDashboard.tsx`, `src/pages/TalentDirectory/TalentDirectory.tsx`, `src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`, `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/Messages/Messages.tsx`, `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`, `src/pages/Settings/Settings.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`, `src/pages/TopicTraining/TopicTraining.tsx`, `src/services/interviewApi.ts`, `src/services/profileApi.ts`, `src/services/useChatConnection.ts`, `src/layouts/talentNavigation.ts`, `src/layouts/Navbar.tsx`, `src/layouts/useTalentSession.ts`. Kaytsta3mel f `src/App.tsx`.
- **`apps/frontend/src/layouts/recoveryStyles.ts`**. Shared statik classes dyal card, labels, fields, icon w form spacing f recovery pages. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/Home/ForgotPassword/ForgotPassword.tsx`, `src/pages/ResetPassword/ResetPassword.tsx`.
- **`apps/frontend/src/layouts/talentNavigation.ts`**. Route constants w helpers dyal parsing. `publicTalentId` kaychecki UUID, `trainingTopicId` kay9ra slug, w `isTalentPage` kat7edded layout. Kaytsta3mel f `src/App.tsx`, `src/assets/components/TalentContactLink.tsx`, `src/layouts/Navbar.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/TalentLayout.tsx`, `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/InterviewPreparation/InterviewTopicRow.tsx`, `src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`, `src/pages/Messages/ConversationRow.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/PublicTalentProfile/ProfileFriendAction.tsx`, `src/pages/SignIn/SignIn.tsx`, `src/pages/TalentDashboard/DashboardSections.tsx`, `src/pages/TalentDashboard/TalentDashboard.tsx`, `src/pages/TalentDashboard/TopicProgress.tsx`, `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TopicTraining/TopicTraining.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`.
- **`apps/frontend/src/layouts/useNavbarRequests.ts`**. State dyal incoming requests, pending ID, error w notice. Kayjib requests kol 15 seconds ila page visible, f focus w visibility. `respondToRequest` kayaccepti wla kaydeclini w kaytriggeri refresh. Kayimporti `react`, `src/services/friendsApi.ts`, `src/services/apiClient.ts`. Kaytsta3mel f `src/layouts/Navbar.tsx`.
- **`apps/frontend/src/layouts/useTalentSession.ts`**. State dyal loading, ready, forbidden, signed-out w error. Kayverify `GET /auth/session`, kayrefreshi email f Settings, w kaymanage sign out/retry. Kaycancel requests w kay7yed focus listener. Kayimporti `react`, `src/services/apiClient.ts`, `src/services/authApi.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.

### Pages Home

- **`apps/frontend/src/pages/Home/DashboardPreview.tsx`**. Illustration statique dyal dashboard f Hero. `PreviewProgress` kayrendre bars b values li f sample. Ma katjib ta data dyal compte. Kayimporti `src/pages/Home/homeStyles.ts`. Kaytsta3mel f `src/pages/Home/HomeSections.tsx`.
- **`apps/frontend/src/pages/Home/ForgotPassword/ForgotPassword.tsx`**. State dyal email, sending, sent w error. `submit` kayvalidate address w kay3ayet `requestLink` prop. `useDifferentEmail` katrje3 l form. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/components/ui.ts`, `src/layouts/recoveryStyles.ts`. Kaytsta3mel f `src/layouts/PasswordRecoveryLayout.tsx`.
- **`apps/frontend/src/pages/Home/FutureLabs.tsx`**. Static Coming Soon section. Kayrendre workflow steps w juj reports mn lists dyal content. Kayimporti `lucide-react`, `src/pages/Home/homeStyles.ts`. Kaytsta3mel f `src/pages/Home/Home.tsx`.
- **`apps/frontend/src/pages/Home/Home.tsx`**. Kayrteb Hero, Features, How It Works, Labs, Team w CTA. Data w lifecycle kayb9aw f sections w layout. Kayimporti `src/pages/Home/HomeSections.tsx`, `src/pages/Home/FutureLabs.tsx`, `src/pages/Home/homeStyles.ts`. Kaytsta3mel f `src/App.tsx`.
- **`apps/frontend/src/pages/Home/HomeSections.tsx`**. Sections dyal l-home w content dyal features, workflows w team. Hero kayrenderi `DashboardPreview`; links dyal CTA kaymchiw Sign Up. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/Adam.png`, `src/assets/Dryouch.png`, `src/assets/Mohamed.png`, `src/assets/Salah.png`, `src/assets/components/ui.ts`, `src/pages/Home/DashboardPreview.tsx`, `src/pages/Home/homeStyles.ts`. Kaytsta3mel f `src/pages/Home/Home.tsx`.
- **`apps/frontend/src/pages/Home/homeStyles.ts`**. Classes statiques dyal spacing, cards, gradients, transitions w anchors f Home. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/layouts/PublicLayout.tsx`, `src/pages/Home/DashboardPreview.tsx`, `src/pages/Home/FutureLabs.tsx`, `src/pages/Home/Home.tsx`, `src/pages/Home/HomeSections.tsx`.

### Pages InterviewPreparation

- **`apps/frontend/src/pages/InterviewPreparation/InterviewPreparation.tsx`**. Kay7fed role, stats, reviews, pending w errors. Kayjib `getInterviewTopics` w `getTalentDashboard`. `toggleReviewed` kayst3mel backend ila supported, w kaypassi local callback ila kayn fallback. Kayimporti `src/assets/components/ui.ts`, `react-router`, `lucide-react`, `react`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/interviewApi.ts`, `src/services/talentApi.ts`, `src/pages/InterviewPreparation/InterviewTopicRow.tsx`, `src/pages/InterviewPreparation/interviewStyles.ts`, `src/pages/InterviewPreparation/interviewTopics.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/InterviewPreparation/InterviewTopicRow.tsx`**. Topic row props fihom topic, role, reviewed w practice score. Kay7seb label dyal status, kayrendre links dyal training/quiz w kayforwardi toggle. Kayimporti `lucide-react`, `react-router`, `src/layouts/talentNavigation.ts`, `src/services/interviewApi.ts`, `src/pages/InterviewPreparation/interviewStyles.ts`. Kaytsta3mel f `src/pages/InterviewPreparation/InterviewPreparation.tsx`.
- **`apps/frontend/src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`**. Kayfetchi `getPracticeQuestions`, kayhandle loading/error/retry. Form kay9ra answers, kay7fed attempt ID f ref, kaysubmiti via `submitPractice` w kayrendre score w explanations. Kayimporti `react-router`, `lucide-react`, `react`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/interviewApi.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/InterviewPreparation/interviewStyles.ts`**. Panel, role controls, topic row w status classes f preparation. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/InterviewPreparation/InterviewTopicRow.tsx`.
- **`apps/frontend/src/pages/InterviewPreparation/interviewTopics.ts`**. Role catalogue local li kaykhddem mlli endpoint dyal preparation mazal. `interviewRoleId` kaynormalize role li jay mn URL. Kayimporti `src/services/interviewApi.ts`. Kaytsta3mel f `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/TalentDashboard/TopicProgress.tsx`, `src/pages/TopicTraining/TopicTraining.tsx`.

### Pages Messages

- **`apps/frontend/src/pages/Messages/ConversationRow.tsx`**. Kayrenderi row dyal conversation, avatar, unread marker w profile link. `onSelect(id)` kaykhelli Messages t7dded active thread. Kayimporti `react-router`, `src/layouts/talentNavigation.ts`, `src/services/messagesApi.ts`, `src/pages/Messages/messageDisplay.tsx`, `src/pages/Messages/messageStyles.ts`. Kaytsta3mel f `src/pages/Messages/Messages.tsx`.
- **`apps/frontend/src/pages/Messages/FriendsPanel.tsx`**. Kayjib `getTalentFriends`, kayabort mlli refresh/remount, kayrenderi online marker w Message button b callback parent. Kayimporti `lucide-react`, `react`, `src/assets/components/ui.ts`, `src/assets/components/TalentContactLink.tsx`, `src/services/apiClient.ts`, `src/services/friendsApi.ts`, `src/pages/Messages/messageStyles.ts`. Kaytsta3mel f `src/pages/Messages/Messages.tsx`.
- **`apps/frontend/src/pages/Messages/MessageThread.tsx`**. History, older cursor, composer, sent/pending w live updates. `mergeMessages` katmerge b ID. Kayfetchi history, kay3ayet send/read, w kaycleanupi requests w event listeners. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/messagesApi.ts`, `src/pages/Messages/messageDisplay.tsx`, `src/pages/Messages/messageStyles.ts`, `src/pages/Messages/PresenceStatus.tsx`. Kaytsta3mel f `src/pages/Messages/Messages.tsx`.
- **`apps/frontend/src/pages/Messages/Messages.tsx`**. Chats/Friends/Requests tabs, active conversation f URL, list cursor, preview/unread w polling fallback. Kayroute incoming events l thread w kayst3mel `talentMessaging.list`/`start`. Kayimporti `lucide-react`, `react`, `react-router`, `src/services/apiClient.ts`, `src/services/messagesApi.ts`, `src/assets/components/ui.ts`, `src/services/useChatConnection.ts`, `src/pages/Messages/FriendsPanel.tsx`, `src/pages/TalentDirectory/FriendRequests.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/Messages/ConversationRow.tsx`, `src/pages/Messages/messageDisplay.tsx`, `src/pages/Messages/messageStyles.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/Messages/PresenceStatus.tsx`**. Text w dot dyal online/offline/unknown mn `online` prop. Kaytsta3mel f `src/pages/Messages/MessageThread.tsx`.
- **`apps/frontend/src/pages/Messages/messageDisplay.tsx`**. Types dyal participant w messaging interface, `displayTime` w `ParticipantAvatar` kayt3awdo f list/sidebar/thread. Kayimporti `src/assets/components/TalentAvatar.tsx`, `src/services/profileApi.ts`, `src/services/messagesApi.ts`. Kaytsta3mel f `src/pages/Messages/ConversationRow.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/Messages/Messages.tsx`.
- **`apps/frontend/src/pages/Messages/messageStyles.ts`**. Workspace, sidebar, header, list, tab, bubble w composer Tailwind classes. Kaytsta3mel f `src/pages/Messages/ConversationRow.tsx`, `src/pages/Messages/FriendsPanel.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/Messages/Messages.tsx`.

### Pages PrivacyPolicy

- **`apps/frontend/src/pages/PrivacyPolicy/PrivacyPolicy.tsx`**. Static privacy policy f `LegalDocument`. Sections kayst3mlo shared headings. Kayimporti `src/assets/components/LegalDocument.tsx`. Kaytsta3mel f `src/App.tsx`.

### Pages PublicTalentProfile

- **`apps/frontend/src/pages/PublicTalentProfile/ProfileFriendAction.tsx`**. Kayloadi incoming/outgoing requests w friends. `updateRequest` kayhandle add/cancel/accept/decline/remove w kayrefreshi parent friendship state. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/friendsApi.ts`, `src/services/apiClient.ts`. Kaytsta3mel f `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`.
- **`apps/frontend/src/pages/PublicTalentProfile/ProfileResume.tsx`**. Kayrechecki resume b HEAD mlli `friendshipVersion` katbeddel. Kaymanage status, error w open preview. Kaytsedd preview ila access tm7a wla file ma kaynach. Kayimporti `lucide-react`, `react`, `src/assets/components/ui.ts`, `src/services/apiClient.ts`, `src/services/profileApi.ts`, `src/pages/TalentProfile/ResumePreview.tsx`. Kaytsta3mel f `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`.
- **`apps/frontend/src/pages/PublicTalentProfile/PublicTalentProfile.tsx`**. Kayloadi `getPublicTalentProfile`, kayhandle retry/404, kayvalidate social links w kayrenderi friendship w resume components b Talent ID. Kayimporti `lucide-react`, `react`, `src/assets/components/ui.ts`, `src/assets/components/TalentAvatar.tsx`, `src/services/apiClient.ts`, `src/services/profileApi.ts`, `src/pages/TalentProfile/availability.ts`, `src/pages/PublicTalentProfile/ProfileFriendAction.tsx`, `src/pages/PublicTalentProfile/ProfileResume.tsx`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.

### Pages ResetPassword

- **`apps/frontend/src/pages/ResetPassword/ResetPassword.tsx`**. Kay9ra token unique mn URL, kayvalidate password w confirmation, kay3ayet `reset` prop, w kayrendre invalid, saving w success states. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/components/ui.ts`, `src/layouts/recoveryStyles.ts`. Kaytsta3mel f `src/layouts/PasswordRecoveryLayout.tsx`.

### Pages Settings

- **`apps/frontend/src/pages/Settings/AccountEmail.tsx`**. Form dyal email change. Kaynormalizi email, kay3ayet `requestEmailChange` b current password, w kaybeyyen validation, sending, confirmation w error. Kayimporti `lucide-react`, `react`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ui.ts`, `src/services/apiClient.ts`, `src/services/authApi.ts`, `src/pages/Settings/SettingsHeading.tsx`, `src/pages/Settings/settingsStyles.ts`. Kaytsta3mel f `src/pages/Settings/Settings.tsx`.
- **`apps/frontend/src/pages/Settings/Settings.tsx`**. Password reset, sign out, theme toast, account controls w dialog. `confirmAccountAction` kay3ayet deactivate/delete w kaykhber layout ila session tseddat. Kayimporti `lucide-react`, `react`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ThemeButton.tsx`, `src/services/apiClient.ts`, `src/services/authApi.ts`, `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/SettingsHeading.tsx`, `src/pages/Settings/settingsStyles.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/Settings/SettingsHeading.tsx`**. Shared heading dyal settings sections b icon w description mn props. Kayimporti `lucide-react`, `src/pages/Settings/settingsStyles.ts`. Kaytsta3mel f `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/Settings.tsx`.
- **`apps/frontend/src/pages/Settings/settingsStyles.ts`**. Frames, buttons, fields, theme controls w dialog styles. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/Settings.tsx`, `src/pages/Settings/SettingsHeading.tsx`.

### Pages SignIn

- **`apps/frontend/src/pages/SignIn/SignIn.tsx`**. Kay9ra email/password b `FormData`, kaysubmiti via `signIn`, kaybeyyen error w kaynavigate 7sab role. Kayimporti `react-router`, `react`, `src/assets/components/AuthCard.tsx`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/authApi.ts`. Kaytsta3mel f `src/App.tsx`.

### Pages SignUp

- **`apps/frontend/src/pages/SignUp/SignUp.tsx`**. Kay7fed form validity, consent, validation, loading w success email. Kaychecki uppercase/digit/length w consent qbel `signUp`. Kayimporti `react-router`, `react`, `src/assets/components/AuthCard.tsx`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ui.ts`, `src/services/apiClient.ts`, `src/services/authApi.ts`, `src/pages/SignUp/SignUpTerms.tsx`. Kaytsta3mel f `src/App.tsx`.
- **`apps/frontend/src/pages/SignUp/SignUpTerms.tsx`**. Controlled checkbox w legal links. Props katjib checked/error w katforwardi change/invalid l Sign Up; links kayt7ello f new tabs. Kayimporti `react`, `react-router`, `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/SignUp/SignUp.tsx`.

### Pages TalentDashboard

- **`apps/frontend/src/pages/TalentDashboard/DashboardSections.tsx`**. Cards dyal profile completion, next topic w practice stats. Data katji mn props, w links kaymchiw l Profile/Interview/Training. Kayimporti `lucide-react`, `react-router`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/talentApi.ts`, `src/pages/TalentDashboard/dashboardStyles.ts`, `src/pages/TalentDashboard/dashboardTopics.ts`. Kaytsta3mel f `src/pages/TalentDashboard/TalentDashboard.tsx`.
- **`apps/frontend/src/pages/TalentDashboard/TalentDashboard.tsx`**. Kayfetchi `getTalentDashboard`, kaymanage loading/error/retry, w kaypassi backend stats w reviewed marks l cards w tracked topics. Kayimporti `lucide-react`, `react`, `react-router`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/talentApi.ts`, `src/pages/TalentDashboard/DashboardSections.tsx`, `src/pages/TalentDashboard/TopicProgress.tsx`, `src/pages/TalentDashboard/dashboardStyles.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/TalentDashboard/TopicProgress.tsx`**. Tracked Topics table kayrendre status, quiz score w training links. Kaybeyyen 7ta role topics reviewed li barra mn dashboard backend list. Kayimporti `lucide-react`, `react-router`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/pages/InterviewPreparation/interviewTopics.ts`, `src/pages/TalentDashboard/dashboardStyles.ts`, `src/pages/TalentDashboard/dashboardTopics.ts`. Kaytsta3mel f `src/pages/TalentDashboard/TalentDashboard.tsx`.
- **`apps/frontend/src/pages/TalentDashboard/dashboardStyles.ts`**. Frame, cards, progress bars, topic grid, labels w action styles. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/TalentDashboard/DashboardSections.tsx`, `src/pages/TalentDashboard/TalentDashboard.tsx`, `src/pages/TalentDashboard/TopicProgress.tsx`, `src/pages/TalentDashboard/dashboardTopics.ts`.
- **`apps/frontend/src/pages/TalentDashboard/dashboardTopics.ts`**. Types w pure functions dyal topic status w next recommendation. Kay7seb labels mn recorded practice w reviewed marks. Kayimporti `src/services/talentApi.ts`, `src/pages/TalentDashboard/dashboardStyles.ts`. Kaytsta3mel f `src/pages/TalentDashboard/DashboardSections.tsx`, `src/pages/TalentDashboard/TopicProgress.tsx`.

### Pages TalentDirectory

- **`apps/frontend/src/pages/TalentDirectory/DirectoryResults.tsx`**. Kayowni result pages, cursor, loading/retry w errors. `fetchPage` kayst3mel filters w signal, kayappendi next page, w kaynotify parent ila sort rejected. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/components/TalentAvatar.tsx`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/talentApi.ts`, `src/services/profileApi.ts`, `src/pages/TalentDirectory/directoryStyles.ts`. Kaytsta3mel f `src/pages/TalentDirectory/TalentDirectory.tsx`.
- **`apps/frontend/src/pages/TalentDirectory/FriendRequests.tsx`**. Incoming/outgoing lists, loading, retry w accept/decline/cancel actions. Kaycalli `friendsApi` w kaytriggeri callback dyal refresh. Kayimporti `react`, `src/assets/components/TalentContactLink.tsx`, `src/assets/components/ui.ts`, `src/services/friendsApi.ts`, `src/services/apiClient.ts`. Kaytsta3mel f `src/pages/Messages/Messages.tsx`.
- **`apps/frontend/src/pages/TalentDirectory/TalentDirectory.tsx`**. Kay9ra w kaykteb search/filter/sort/view f URL. `DirectoryResults` key katrje3 pagination l first page mlli criteria katbeddel. Kayimporti `lucide-react`, `react`, `react-router`, `src/services/talentApi.ts`, `src/pages/TalentProfile/availability.ts`, `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TalentDirectory/directoryStyles.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/TalentDirectory/directoryStyles.ts`**. Toolbar, cards, list/grid, skeleton w empty states. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TalentDirectory/TalentDirectory.tsx`.

### Pages TalentProfile

- **`apps/frontend/src/pages/TalentProfile/ProfileEditor.tsx`**. Form fields, file pickers w Undo. Props katjib profile, resume status w pending files. Upload/delete kaybda mlli parent kaysave. Kayimporti `lucide-react`, `react`, `src/assets/components/TalentAvatar.tsx`, `src/assets/components/ui.ts`, `src/services/profileApi.ts`, `src/pages/TalentProfile/availability.ts`, `src/pages/TalentProfile/profileFields.ts`, `src/pages/TalentProfile/profileStyles.ts`. Kaytsta3mel f `src/pages/TalentProfile/TalentProfile.tsx`.
- **`apps/frontend/src/pages/TalentProfile/ProfileOverview.tsx`**. Read-only My Profile. Kayrendre availability, details, skills w links mn `profile` w `photo`. Kayimporti `lucide-react`, `src/assets/components/TalentAvatar.tsx`, `src/services/profileApi.ts`, `src/pages/TalentProfile/availability.ts`, `src/pages/TalentProfile/profileFields.ts`, `src/pages/TalentProfile/profileStyles.ts`. Kaytsta3mel f `src/pages/TalentProfile/TalentProfile.tsx`.
- **`apps/frontend/src/pages/TalentProfile/ResumePreview.tsx`**. Native dialog, PDF fetch via `getTalentResume`, loading/error w download. `URL.createObjectURL` w `revokeObjectURL` kaymanagew resource temporary. Kayimporti `react`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ui.ts`, `src/services/apiClient.ts`, `src/services/profileApi.ts`. Kaytsta3mel f `src/pages/PublicTalentProfile/ProfileResume.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`.
- **`apps/frontend/src/pages/TalentProfile/TalentProfile.tsx`**. Load, edit, staged media w save lifecycle. Kaydir `saveTalentProfile` qbel upload/delete, kayabort active request, w kaykhber navbar mlli avatar ytbeddel. Kayimporti `lucide-react`, `react`, `react-router`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ui.ts`, `src/services/apiClient.ts`, `src/services/profileApi.ts`, `src/pages/TalentProfile/profileFields.ts`, `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ProfileOverview.tsx`, `src/pages/TalentProfile/ResumePreview.tsx`, `src/pages/TalentProfile/profileStyles.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/TalentProfile/availability.ts`**. Labels dyal availability w `parseAvailability` li kat9bel ghir values dyal contract. Kayimporti `src/services/profileApi.ts`. Kaytsta3mel f `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`, `src/pages/TalentDirectory/TalentDirectory.tsx`, `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ProfileOverview.tsx`, `src/pages/TalentProfile/profileFields.ts`.
- **`apps/frontend/src/pages/TalentProfile/profileFields.ts`**. Career/link options, file formats/validation, `readProfileForm` w pending types. Kay7awwel form values l payload. Kayimporti `src/services/profileApi.ts`, `src/pages/TalentProfile/availability.ts`. Kaytsta3mel f `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ProfileOverview.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`.
- **`apps/frontend/src/pages/TalentProfile/profileStyles.ts`**. Shared classes dyal Profile view/edit, fields, file controls w hero. Kayimporti `src/assets/components/ui.ts`. Kaytsta3mel f `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ProfileOverview.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`.

### Pages TermsOfService

- **`apps/frontend/src/pages/TermsOfService/TermsOfService.tsx`**. Static Terms content fih legal sections. Shared shell kaymanage title w focus. Kayimporti `src/assets/components/LegalDocument.tsx`. Kaytsta3mel f `src/App.tsx`.

### Pages TopicTraining

- **`apps/frontend/src/pages/TopicTraining/TopicTraining.tsx`**. Kayloadi `getTopicTraining`, kaymanage draft, retry, pending message ID w local/server review. Kayst3mel `sendTrainingMessage` w `setTopicUnderstood` ila backend available. Kayimporti `react-router`, `lucide-react`, `react`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/interviewApi.ts`, `src/pages/InterviewPreparation/interviewTopics.ts`, `src/pages/TopicTraining/TrainingMessageBubble.tsx`, `src/pages/TopicTraining/trainingStyles.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`.
- **`apps/frontend/src/pages/TopicTraining/TrainingMessageBubble.tsx`**. Kayrenderi author, time, text, code w citations mn `message`; avatar dyal Talent optional. Kayimporti `lucide-react`, `src/services/interviewApi.ts`, `src/pages/TopicTraining/trainingStyles.ts`. Kaytsta3mel f `src/pages/TopicTraining/TopicTraining.tsx`.
- **`apps/frontend/src/pages/TopicTraining/trainingStyles.ts`**. Session header, chat, prompts, bubbles, textarea w buttons Tailwind classes. Kaytsta3mel f `src/pages/TopicTraining/TopicTraining.tsx`, `src/pages/TopicTraining/TrainingMessageBubble.tsx`.

### Pages VerifyEmail

- **`apps/frontend/src/pages/VerifyEmail/VerifyEmail.tsx`**. Kay9ra token/purpose, kaycalli `verifyEmail` wla `confirmEmailChange`, kaybeyyen loading/error/success w kay7yed token mn URL f success. Kayimporti `react-router`, `react`, `src/assets/components/AuthCard.tsx`, `src/assets/components/InlineNotice.tsx`, `src/assets/components/ui.ts`, `src/layouts/talentNavigation.ts`, `src/services/apiClient.ts`, `src/services/authApi.ts`. Kaytsta3mel f `src/App.tsx`.

### API w WebSocket

- **`apps/frontend/src/services/apiClient.ts`**. Fetch shared m3a `/api/v1` w `credentials: include`. `apiRequest`, `apiError`, `requestErrorMessage`, `readJson`, `jsonPost` kayjme3o transport w error handling. Kaytsta3mel f `src/layouts/PublicLayout.tsx`, `src/layouts/useNavbarRequests.ts`, `src/layouts/useTalentSession.ts`, `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`, `src/pages/Messages/FriendsPanel.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/Messages/Messages.tsx`, `src/pages/PublicTalentProfile/ProfileFriendAction.tsx`, `src/pages/PublicTalentProfile/ProfileResume.tsx`, `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`, `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/Settings.tsx`, `src/pages/SignIn/SignIn.tsx`, `src/pages/SignUp/SignUp.tsx`, `src/pages/TalentDashboard/TalentDashboard.tsx`, `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TalentDirectory/FriendRequests.tsx`, `src/pages/TalentProfile/ResumePreview.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`, `src/pages/TopicTraining/TopicTraining.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`, `src/services/authApi.ts`, `src/services/friendsApi.ts`, `src/services/interviewApi.ts`, `src/services/messagesApi.ts`, `src/services/profileApi.ts`, `src/services/talentApi.ts`.
- **`apps/frontend/src/services/authApi.ts`**. Sign up/in/out, session, verify, reset, email change w account actions. `authRequest` katzid prefix `/auth`. Kayimporti `src/services/apiClient.ts`. Kaytsta3mel f `src/layouts/PasswordRecoveryLayout.tsx`, `src/layouts/PublicLayout.tsx`, `src/layouts/useTalentSession.ts`, `src/pages/Settings/AccountEmail.tsx`, `src/pages/Settings/Settings.tsx`, `src/pages/SignIn/SignIn.tsx`, `src/pages/SignUp/SignUp.tsx`, `src/pages/VerifyEmail/VerifyEmail.tsx`.
- **`apps/frontend/src/services/chatEvents.ts`**. `parseSocketUpdate` katvalidate JSON frames w kat7awwel presence, message w read receipt l shapes li hook kayst3mel. Kayimporti `src/services/messagesApi.ts`. Kaytsta3mel f `src/services/useChatConnection.ts`.
- **`apps/frontend/src/services/friendsApi.ts`**. List friends, incoming/outgoing requests w REST mutations dyal relationships. Kayexporti types dyal friends w requests. Kayimporti `src/services/apiClient.ts`. Kaytsta3mel f `src/assets/components/TalentContactLink.tsx`, `src/layouts/useNavbarRequests.ts`, `src/pages/Messages/FriendsPanel.tsx`, `src/pages/PublicTalentProfile/ProfileFriendAction.tsx`, `src/pages/TalentDirectory/FriendRequests.tsx`, `src/services/useChatConnection.ts`.
- **`apps/frontend/src/services/interviewApi.ts`**. GET/POST dyal legacy quiz w topic/training/review requests dyal AI Mentor. Types dyal roles, topics w messages f nafs file. Kayimporti `src/services/apiClient.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`, `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/InterviewPreparation/InterviewTopicRow.tsx`, `src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`, `src/pages/InterviewPreparation/interviewTopics.ts`, `src/pages/TopicTraining/TopicTraining.tsx`, `src/pages/TopicTraining/TrainingMessageBubble.tsx`.
- **`apps/frontend/src/services/messagesApi.ts`**. `talentMessaging` fih list, history, start, send w markRead. Opaque cursor kaymchi via `URLSearchParams`. Kayimporti `src/services/apiClient.ts`. Kaytsta3mel f `src/pages/Messages/ConversationRow.tsx`, `src/pages/Messages/MessageThread.tsx`, `src/pages/Messages/Messages.tsx`, `src/pages/Messages/messageDisplay.tsx`, `src/services/chatEvents.ts`, `src/services/useChatConnection.ts`.
- **`apps/frontend/src/services/profileApi.ts`**. Private/public profiles, PUT details, avatar/resume URLs, HEAD/GET/DELETE w multipart XHR. Upload callback kayrj3 byte progress w confirmation, w `AbortSignal` kaycancel request. Kayimporti `src/services/apiClient.ts`. Kaytsta3mel f `src/assets/components/TalentContactLink.tsx`, `src/layouts/TalentLayout.tsx`, `src/pages/Messages/messageDisplay.tsx`, `src/pages/PublicTalentProfile/ProfileResume.tsx`, `src/pages/PublicTalentProfile/PublicTalentProfile.tsx`, `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TalentProfile/ProfileEditor.tsx`, `src/pages/TalentProfile/ProfileOverview.tsx`, `src/pages/TalentProfile/ResumePreview.tsx`, `src/pages/TalentProfile/TalentProfile.tsx`, `src/pages/TalentProfile/availability.ts`, `src/pages/TalentProfile/profileFields.ts`, `src/services/talentApi.ts`.
- **`apps/frontend/src/services/talentApi.ts`**. Dashboard response types w `getTalentDashboard`; `searchTalentDirectory` katencode q, availability, sort w cursor. Kayimporti `src/services/apiClient.ts`, `src/services/profileApi.ts`. Kaytsta3mel f `src/pages/InterviewPreparation/InterviewPreparation.tsx`, `src/pages/TalentDashboard/DashboardSections.tsx`, `src/pages/TalentDashboard/TalentDashboard.tsx`, `src/pages/TalentDashboard/dashboardTopics.ts`, `src/pages/TalentDirectory/DirectoryResults.tsx`, `src/pages/TalentDirectory/TalentDirectory.tsx`.
- **`apps/frontend/src/services/useChatConnection.ts`**. WebSocket lifecycle, retry, unread state w presence. Kayloadi friends/unread, kayroute validated chat frames b `EventTarget`, w kaycleanupi socket, timeout w requests. Kayimporti `react`, `src/services/friendsApi.ts`, `src/services/messagesApi.ts`, `src/services/chatEvents.ts`. Kaytsta3mel f `src/layouts/TalentLayout.tsx`, `src/pages/Messages/Messages.tsx`.

## D. Kol page w chno katdir

Prefix dyal endpoints HTTP f had section howa `/api/v1`. `GET /auth/session` kayn f public layout w Talent layout. `GET /talent/profile` f Talent layout kayjib avatar dyal navbar ila kayn. Had requests kaykhdmo b cleanup dyal `AbortController`. Navbar katrefreshi requests mlli window visible, m3a focus w kol 15 seconds.

### Public

#### Home `/` w page 404

- `Home/Home.tsx` kayjme3 `HomeSections.tsx` w `FutureLabs.tsx`. `PublicLayout` katrenderi `BrandLink`, `ThemeButton` w `LegalLinks`. L-illustration dyal dashboard f `DashboardPreview.tsx`. State, effects w API dyal Home kaynin f layout. Page b rassha static.
- `PublicLayout` kat7fed user, sign-out w error. Effect dyal session kayredirecti Talent logged in l dashboard. `IntersectionObserver` kayreveali sections mlli ybano f viewport w `disconnect()` f cleanup.
- Features w How It Works kaymchiw l anchors. CTA kaymchi l Sign Up. Logo w footer Home link kayrj3o lfo9. Theme button kaybeddel theme. Labs fih workflow w reports preview, b badge Coming Soon. Styles f `homeStyles.ts`, UI tokens w classes dyal sections.
- Unknown path kayrenderi 404 f `App.tsx` via mode `not-found` dyal `PublicLayout`, b Back to TalentFit. Ila session Talent wajda, layout t9der tred l dashboard.

#### Sign In `/sign-in`

- `SignIn/SignIn.tsx` f guest `PublicLayout`. `AuthCard`, `InlineNotice`, `authPageFrame`, `authFieldLabel` w `field` kaybniw form. Inputs kaynin f DOM w `FormData` kat9rahom f submit.
- State kay7fed submitting w error. Effect dyal session f layout kaymanage guest redirect. Form kay3ayet `signIn` -> `POST /auth/login`. Backend kaysetti session cookie. Lien Forgot password kay7ell recovery. Create account kaymchi l Sign Up.

#### Sign Up `/sign-up`

- `SignUp/SignUp.tsx` f guest `PublicLayout`. State dyal `acceptedTerms`, `formValid`, `showTermsError`, submitting, error w registered email. Ma kaynch fetch effect f page.
- Browser kayvalidate inputs. `SignUpTerms` katrendre checkbox w links, w Sign Up kat7fed state. `handleFormChange` kay9ra `:valid`. `handleTermsChange` kaybedel checkbox. Links dyal Terms w Privacy kayt7ello f tabs jdod.
- Submit kaychecki terms, kay9ra `FormData` w kay3ayet `signUp` -> `POST /auth/register/talent`. Success kaybeyyen Check your email. Consent check f browser. Request payload fih name, email w password, consent record ma kaytsiftch. UI kayreuse `AuthCard` w `InlineNotice` w styles dyal Sign In.

#### Verify Email `/verify-email?token=...`

- `VerifyEmail/VerifyEmail.tsx` f `PublicLayout`. State dyal token, submitting, verified w error. Token kayt9ra f mount. Page ma katconfirmich automatiquement.
- Verify email kay3ayet `verifyEmail` -> `POST /auth/verify-email`. Success kay7yed token mn address b `history.replaceState` w kaybeyyen Sign in. Link bla token kaybeyyen message. Styles f `ui.ts`, `AuthCard` w JSX.

#### Forgot Password `/forgot-password`

- `Home/ForgotPassword/ForgotPassword.tsx` f `PasswordRecoveryLayout.tsx`, m3a `BrandLink`, `ThemeButton` w `LegalFooter`. State dyal email, sending, sent w error. Ma kaynch effect f form.
- Send Reset Link kayvalidate address w kay3ayet `requestPasswordReset` -> `POST /auth/forgot-password`. Success kaybeyyen nafs message generic 3la inbox. Use a different email kayresetti input w sent state. Back to Sign In kaynavigate. Styles f `recoveryStyles.ts` w `ui.ts`.

#### Reset Password `/reset-password?token=...`

- `ResetPassword/ResetPassword.tsx` f nafs recovery layout. `useSearchParams` kay9ra token wa7ed. State dyal password, confirmation, error w status `form/saving/updated/invalid`.
- Submit kaychecki length, uppercase, number w match, w kay3ayet `resetPassword` -> `POST /auth/reset-password`. Status 400 kaymchi l invalid view. Request New Link kaymchi l Forgot Password. Back to Sign In kaynavigate. Styles f `recoveryStyles.ts` w `ui.ts`. Sign Up w Reset kol wa7da 3ndha validation li kayna f code dyalha.

#### Terms w Privacy `/terms`, `/privacy`

- `TermsOfService/TermsOfService.tsx` w `PrivacyPolicy/PrivacyPolicy.tsx` f `PublicLayout`. Text static, ma kaynch API dyal document wla page state.
- `LegalDocument` katsetti `document.title` w katfocusi heading via ref. Cleanup kayrjje3 title li kan. `LegalSection` kayneddem headings w text. `LegalLinks` w `LegalFooter` kaybano f plusieurs layouts. Styles f shared components w theme tokens.

### Pages protected b TalentLayout

#### Dashboard `/talent/dashboard`

- `TalentDashboard/TalentDashboard.tsx` kay7fed loading/ready/forbidden/error w retry. `getTalentDashboard` kayjib profile completion, `roles` w `understoodTopics` mn `GET /api/v1/talent/dashboard`. Ila version 9dima ma katrj3ch had jouj arrays, kay3ayet `GET /api/v1/interview/topics`. Ila data na9sa wla request fchlat, kayban error bach user y9der y3awed yjarrab.
- `DashboardSections.tsx` kayrenderi `ProfileStatus`, `NextStep` w `PreparationOverview`. `RoleProgress.tsx` fih tableau dyal roles. `dashboardTopics.ts` kayjme3 status w next topic logic. Link dyal `NextStep` kaydi l Atlas (`/training/:id`).

##### Preparation Overview w filtre dyal learning role

**3lach?** User kay9der ychof ch7al mn topic wajed f role li kayt3ellem w ch7al review ba9i, bla ma y7taj ybeddel page wla y3ayet l backend kola mara.

- F `DashboardSections.tsx`, `useState("")` kay7fed `selectedRoleId`. Value khawya kat3ni All Roles. `<select>` kay9ra backend role IDs w names. F `onChange`, `setSelectedRoleId` kaybeddel l-ID, React kay3awed yrenderi l-card b data li deja jat mn API. Ma kayn la reload la request jdida.
- `preparationStats.ts` kaywajed les roles mn catalogue dyal backend, m3a les roles dyal l-interface li mazal ma 3ndhomch data. `Full-Stack`, `Data Structures` w `Algorithms` dyal catalogue 9dim ma kaydkhlouch f had l-checklists. Role jdid li server kayrj3o kaytzad f selector automatiquement.
- `availableCount` kayt7seb mn IDs uniques dyal topics li backend kayrj3 f role. L-card katbeyyen ghir had l3adad 7it backend daba ma kayrj3ch total dyal topics planifiés li mazal ma wajdinch. `reviewedCount` huwa 3adad IDs disponibles li kaynin f `understoodTopics` dyal compte. `remainingCount = availableCount - reviewedCount`.
- `progress = Math.round(reviewedCount / availableCount * 100)` ila kayn topic disponible. All Roles kayjme3 IDs uniques mn les roles qbel l7ssab bach topic partagé ma yt7sebch jouj mrat. Ila backend rj3 rôle b liste khawya, review progress kayban N/A. Ila rôle ma rj3ch mn backend, les chiffres dyalo kaybano b tirets 7it mazal ma 3ndnach data confirmée.
- Continue Preparation kayst3mel `/talent/interview` f All Roles. Ila role disponible w kayna page dyalo, kayzid `?role=` m3a ID dyal backend. Role jdid li page actuelle mazal ma kat3rfouch kaymchi l page générale. Ila role t7yed mn options, select kayrj3 l All Roles.
- Mlli backend yzid topics w roles, refresh normal dyal Dashboard kayjib catalogue jdid w l-card kat7seb stats automatiquement. Pour l7ssab dyal total planifié séparé, khas backend yzid had l-information f API. Role Progress ba9i kayst3mel checklist actuelle dyal l-interface.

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
- `ProfileResume.tsx` kaychecki access b HEAD. Friendship refresh kayrje3 ychecki w component identity katb9a mrbota b Talent ID. Ila ba9i 200, preview kayb9a maftou7. Ila 401/403 wla 404, access UI katbeddel w preview kattsedd. Network error kaybeyyen warning. GET li kayjib PDF mazal kaydouz mn server authorization.
- Styles f `profileSection`, shared card/buttons w JSX. `TalentAvatar` w `ResumePreview` kayt3awdo.

#### Messages, Friends w Notifications `/talent/messages`

- `Messages/Messages.tsx` kaymanage sidebar, query, active conversation, pages, cursor, errors w seen timestamps. `ConversationRow.tsx` katrendre row w kat3ayet callback dyal select. `messageDisplay.tsx` kayformat time w avatar. `FriendsPanel` kayfetchi `GET /talent/friends`. Message kayreuse conversation wla kaybda wa7da.
- `talentMessaging.list` -> `GET /talent/conversations`, start -> `POST /talent/conversations`. Search dyal sidebar local 3la loaded items. Load more kay7fed count dyal pages w cursor. Click 3la name kaymchi profile. URL kay7fed `conversation` wla `participant`.
- `MessageThread.tsx` kaymanage messages, draft, sending, read receipts, older cursor w errors. History -> `GET /talent/conversations/:id/messages`, Send -> `POST /talent/conversations/:id/messages`, read -> `PATCH /talent/conversations/:id/read`. Load older kaypassi cursor w kaymerge b ID. Read kaystanna tab visible. Attachment prop optional. Current production layout kayst3mel default messaging service li ma fihach upload attachment.
- `useChatConnection.ts` kay7ell WebSocket `/api/chat/ws`, kaybeddel presence/unread w katqra frames b `parseSocketUpdate` mn `chatEvents.ts` w kaydispatchi `chat` event. Messages kayrouted l-event l thread b conversation ID. Mlli socket ma kaynach, list katpolli. Cleanup kayclose socket, timer, listeners w pending history fetches. `PresenceStatus`, `TalentAvatar`, shared button styles w JSX kaybniw UI.
- `Navbar` (li kan smiyto `Navbar`) fih notification panel. Accept w Decline kay3ayto nafs requests endpoints. `TalentContactLink` kayrendre link w avatar. `Messages.tsx` daba fih 3 tabs f sidebar: `Chats`, `Friends`, w `Requests` (li kaymounti `TalentDirectory/FriendRequests.tsx` bach tchouf wla t-canceli outgoing requests w t-accepti incoming requests).

#### Interview Preparation w Legacy Practice Quiz `/talent/interview`

- `InterviewPreparation/InterviewPreparation.tsx` daba mrkez 3la flow jdida: **1. Choose Topic -> 2. Learn with AI Mentor -> 3. Practice & Feedback -> 4. Track Progress**. Kayjib roles mn `GET /interview/topics` (w kaydir fallback l `interviewTopics.ts` ila backend rj3 `404`) w stats mn `GET /talent/dashboard`.
- `InterviewTopicRow.tsx` katrendre kol topic b badge dyal state (`Not Started`, `In Progress`, `Practiced`, `Reviewed`), bouton `Mark as reviewed`, action primaire **Open AI Mentor** (`/training/:id?role=...`), w link secondaire **Legacy Quiz** ghir ila topic 3ndo `hasQuiz`. Dead code dyal `assessment` prop w dialog dyal configuration li ma kanouch m-connectyin t7eydo.
- `/talent/interview?topic=...` mazal kaymounti `InterviewPreparation/LegacyPracticeQuiz.tsx` bach deep links ma ytkessrouch, w zedna fih banner kaywdeh bli hada legacy static check w kayproposi **Open AI Mentor**.

#### Topic Training `/training/:id`

- `TopicTraining/TopicTraining.tsx` kay7fed history, draft, pending/sending, review, load w error. `getTopicTraining` -> `GET /interview/topics/:id/training?role=...`. Ila backend rj3 `404`, kaybeyyen message wad7 3la endpoint li na9es (`GET/POST /api/v1/interview/topics/:id/training`) w kaykhlli bouton `Mark as reviewed` w link dyal `Back to Interview Preparation`.
- `TrainingMessageBubble.tsx` katrendre messages, code w citations.
- Prompt pills tbeddlo bach y3awno f study + practice + feedback (`Explain the key concepts`, `Give me a practical example`, `Ask me an interview question`, `Review and give feedback on my answer`). Enter kaysubmit, Shift+Enter katkhlli newline.

#### Settings `/talent/settings`

- `AccountEmail.tsx` kay7fed email change (`requestEmailChange` -> `POST /auth/email/change`, confirmation f `VerifyEmail.tsx` via `confirmEmailChange`). `Settings.tsx` kay7fed password reset (`POST /auth/forgot-password`), toast, selected account action w error. Effect kay7ell native dialog mlli kaytselecta action.
- Sign out kaydouz men layout -> `POST /auth/logout`. Deactivate w Delete kaytalbo confirmation -> `PATCH /auth/account/deactivate` w `DELETE /auth/account`. Themes kay3ayto callback dyal `App` bach tsetti preference.

## E. React b des analogies mn C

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

`useNavbarRequests.ts` kayst3mel update b function bach increment y9ra derniere value dyal state, b7al increment compteur li value dyalo kaymanageha React.

```tsx
function refreshRequests() {
  setRefresh((value) => value + 1);
}
```

F `TalentDirectory.tsx`, key dyal `DirectoryResults` katbeddel mlli criteria kaytbeddlo. F React, key jdida katbda component instance jdida w katrun cleanup dyal l-instance li qbel. Cursor dyal search qdima kaytsala m3aha.

```tsx
key={JSON.stringify([query, availability, sort])}
```

### Tailwind w design system

- Vite kayload `@tailwindcss/vite`. `src/index.css` kayimporti Tailwind v4. `@theme` fih fonts, colors w typography. `@theme inline` kayrbet `bg-canvas`, `bg-panel` w `text-muted` m3a CSS variables.
- `:root` fih light. `.dark` f `html` katbeddel colors w `color-scheme`. `useTheme.ts` kayst3mel localStorage w `matchMedia` l System theme. `dark:` variant katrje3 l CSS selector. Navbar kayst3mel `stickyNavbar` f `ui.ts`.
- `sm:`, `md:`, `lg:` kayapplyiw classes mn breakpoint w tla3. `motion-safe:` kat7tarem preference dyal motion. Bda b style mobile, zid breakpoints fin kaybeddel layout.
- `primaryButton` w `secondaryButton` huma styles li kano deja kayst3mlo. `formAction`, `primaryFormAction` w `secondaryFormAction` kayjme3o classes repeated dyal forms. `canvasField`, `compactFormLabel`, `authPageFrame` w `authFieldLabel` 3ndhom use f plusieurs pages. `recoveryStyles`, `profileField`, `editorSection`, `profileSection` w `settingsSection` kayb9aw 7da pages. `homeStyles.ts` w `dashboardStyles.ts` kayneddmo sections dyalhom.
- Ila bghiti tbeddel style repeated, qlleb 3la l-name b `rg`, chouf users dyalo, bdel class statique w jarrab layout f light/dark w mobile. Tailwind kaydetecti full class names f source. Example `const active = "bg-primary";`.

### 10 shared components

| Component | File f `src/assets/components/` | Usage |
| --- | --- | --- |
| AuthCard | `AuthCard.tsx` | Sign In, Sign Up, Verify Email |
| BrandLink | `BrandLink.tsx` | PublicLayout, Navbar, recovery header |
| ThemeButton | `ThemeButton.tsx` | PublicLayout w recovery header |
| LegalDocument | `LegalDocument.tsx` | Terms w Privacy |
| LegalSection | `LegalDocument.tsx` | Sections dyal Terms w Privacy |
| LegalLinks | `LegalLinks.tsx` | Home footer w LegalFooter |
| LegalFooter | `LegalLinks.tsx` | TalentLayout, recovery w public pages |
| TalentAvatar | `TalentAvatar.tsx` | Profile, Directory, Navbar, Messages |
| TalentContactLink | `TalentContactLink.tsx` | FriendsPanel, notification list, FriendRequests |
| InlineNotice | `InlineNotice.tsx` | Sign In, Sign Up, Settings, TalentProfile, ResumePreview |

### Hooks li kaynin f code

| Hook | 3lach kayn | Example w chno ytra bla bih |
| --- | --- | --- |
| `useState` | Kay7fed values li katbeddel UI | `SignUp` kat7fed checkbox. B local variable 3adi kayt3awed initialise kol render w UI ma katupdatech mlli tassigni. |
| `useEffect` | Kayrbet React m3a resource externe | Directory effect kayfetchi b search params w kayabort f cleanup. Without effect, typing t9der tkhelli result qdim ila requests ma tmanagewch. |
| `useRef` | Mutable value persistante wla DOM pointer | `ProfileEditor` kay7ell file picker via ref, `TalentProfile` kayst3mel ref l current save controller. Local variable dyal function kattsna3 f kol render. |
| `useCallback` | Stable function reference ila kayn dependency | `Messages.updatePreview` katst3mel f effect dyal listeners. Stable reference katkhlli effect ma y3awedch subscribe kol render. `TalentLayout` katst3melha bach callback dyal session yb9a stable. |
| `useLocation` | Kay9ra pathname, search, hash w navigation state | `App` katselecti page w katmanage scroll. Router location katupdate mlli Link wla browser Back ytbeddel. |
| `useNavigate` | Navigation programmatically | Sign-in kaynavigate mn b3d response. Profile Back kayst3mel `navigate(-1)` ila location state kaygoul jai mn Talent. |
| `useSearchParams` | Read/write dyal query string | Directory kat9ra sort w katktb q. URL katb9a sharable w browser y9der yerj3 l nafs query. |
| `useChatConnection` | Hook local kayjme3 live connection w state dyal navbar/messages | `TalentLayout` kat3ayeto b user ID w friendship version. Kaydir cleanup dyal socket, timeout w fetch. |

`useMemo` w `useContext` ma mst3mlin-ch directement f had source. Hooks khas yb9aw f top level dyal function component wla custom hook bach React y3ref tartibhom.

## F. Trace dyal API

### Sign In

```mermaid
sequenceDiagram
  actor User
  participant Page as SignIn
  participant API as authApi
  participant Backend
  participant Layout as TalentLayout
  User->>Page: Submit email and password
  Page->>API: signIn(details)
  API->>Backend: POST /api/v1/auth/login
  Backend-->>API: User and HttpOnly session cookie
  API-->>Page: User role
  Page->>Layout: Navigate to /talent/dashboard for TALENT
  Layout->>Backend: GET /api/v1/auth/session
  Backend-->>Layout: Current user and role
```

Browser kaymanage cookie. `apiClient` kayfetchi b `credentials: "include"`, w `useTalentSession` kayverify role qbel render dyal Talent routes. Error dyal login kayban f `InlineNotice`.

### Load Dashboard

```mermaid
sequenceDiagram
  participant Layout as TalentLayout
  participant Dashboard as TalentDashboard
  participant API as talentApi
  participant Backend
  Layout->>Dashboard: Render after session check
  Dashboard->>API: getTalentDashboard(signal)
  API->>Backend: GET /api/v1/talent/dashboard
  Backend-->>Dashboard: Profile completion, practice stats and topics
  Dashboard->>Dashboard: Render cards and tracked topics
```

`TalentLayout` kaypassi reviewed topics mn backend ila load dyal `getInterviewTopics` daz. F fallback kay9ra marks f localStorage. Dashboard request independent w kayabort f cleanup.

### Update Profile

```mermaid
sequenceDiagram
  actor User
  participant Editor as ProfileEditor
  participant Page as TalentProfile
  participant API as profileApi
  participant Backend
  User->>Editor: Save Changes
  Editor->>Page: onSave(form event)
  Page->>Page: readProfileForm and validate skills
  Page->>API: saveTalentProfile(details, signal)
  API->>Backend: PUT /api/v1/talent/profile
  Backend-->>Page: Saved profile or request error
  Page->>Page: Update details and save pending media
```

Cancel kaykhrej mn edit w kayclear staged media. Save kaybda b profile details. Ila chi media fail mn b3d, page kat7fed pending changes li mazal bach y9der user y3awd.

### Upload Resume

```mermaid
sequenceDiagram
  actor User
  participant Page as TalentProfile
  participant API as profileApi
  participant Backend
  User->>Page: Select PDF then Save Changes
  Page->>Page: Validate and stage file
  Page->>API: uploadTalentProfileMedia(resume, file)
  API->>Backend: POST multipart /api/v1/talent/profile/resume
  API-->>Page: Byte progress then confirming
  Backend-->>API: Upload confirmation
  API-->>Page: Resolve and update resume state
```

XHR kayreporti bytes dyal upload. `signal` kaycancel request ila user dghat Cancel upload wla page ttsedd. `ResumePreview` katfetchi PDF men GET, katcreate object URL, w katrevoke URL mlli preview katsedd.

### Directory Search

```mermaid
sequenceDiagram
  actor User
  participant Page as TalentDirectory
  participant Results as DirectoryResults
  participant API as talentApi
  participant Backend
  User->>Page: Change search, filter or sort
  Page->>Results: Change key and start first page
  Results->>API: searchTalentDirectory(filters, signal)
  API->>Backend: GET /api/v1/talent/directory
  Backend-->>Results: Profiles, nextCursor and totalCount
  User->>Results: Load more talent
  Results->>Backend: Same filters with returned nextCursor
  Backend-->>Results: Next page
```

URL kat7fed filters. `DirectoryResults` katabort request qdima mlli key katbeddel w katsift cursor kif ma rj3 mn backend.

### Send Message

```mermaid
sequenceDiagram
  actor User
  participant Thread as MessageThread
  participant API as messagesApi
  participant Backend
  participant Peer as Peer WebSocket
  User->>Thread: Submit message
  Thread->>API: talentMessaging.send(id, text)
  API->>Backend: POST /api/v1/talent/conversations/:id/messages
  Backend-->>Thread: Saved message
  Backend-->>Peer: message.created
  Thread->>Thread: Merge by ID and update inbox preview
```

`useChatConnection` kayparse frames b `chatEvents.ts` w kaydispatchi event local. `Messages` katroute event l thread. PATCH read kaypersisti Vu w socket event kaywssel peer read time.

### AI Mentor

```mermaid
sequenceDiagram
  actor User
  participant Page as TopicTraining
  participant API as interviewApi
  participant Backend
  User->>Page: Open topic
  Page->>API: getTopicTraining(id, role, signal)
  API->>Backend: GET /api/v1/interview/topics/:id/training
  alt Backend training route available
    Backend-->>Page: Role, topic, review status and messages
    User->>Page: Send question
    Page->>Backend: POST /api/v1/interview/topics/:id/training/messages
    Backend-->>Page: New messages
  else Backend responds with 404
    Backend-->>Page: Training unavailable
    Page-->>User: Unavailable message and local review for known topics
  end
```

Integration dyal live answers katb9a pending f environment li endpoints fih kayrj3o `404`. Local fallback kayst3mel role catalogue w kaykhlli review status f browser. Request ID dyal question kayb9a stable f retry dyal nafs question.

## G. As2ila dyal evaluation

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

- **Fin TypeScript kay7mi l-code?** Type dyal `TalentDashboardData` kay3ti structure l code w kaycatchi mismatch waqt typecheck. Data li jay mn network baqa runtime, b7al frames dyal WebSocket li kayverifyhom `parseSocketUpdate`.
- **Fin n7et state?** F component li kaysta3mlo wla f a9rab parent li kaypartagih bin children. Matalan, checkbox katrendera f `SignUpTerms`, state dyalha f `SignUp` 7it submit kay7tajha.
- **Chno l-far9 bin HTTP error w network error?** `fetch` kayresolve m3a status `403` w `apiRequest` kayrmi `ApiRequestError`. Ila network ma wsselch, `fetch` kayrejecti. Cancellation katmchi b `AbortSignal` bach component ma yapplyich response qadima.
- **3lach `key` mohim f routing?** `App` kaykeyi public layout b pathname w page b query. `Messages` katkeyi thread b conversation ID. `TalentLayout` kaykeyi Training b pathname w search. Haka state kaytresetta f context jdid.
