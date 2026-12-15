# TalentFit Frontend Refactor Report

## 1. App entry w routing

`src/App.tsx` nzel mn 125 l 66 lines. Daba katqra `useLocation()`, katnormalize pathname, katapply privacy hash redirect, w katselecti Talent, password recovery, public page wla unknown route. Public page table w `key` dyal pathname/query baqyin f nafs l-flow.

- `useTheme.ts` kayowni state, local storage, system preference, class `dark` w listener cleanup. `App` kaypassi theme w handlers l layouts, w Settings kayst3mel nafs setter.
- `PasswordRecoveryLayout.tsx` kayrendre sticky header, content w legal footer. Kayselecti Forgot/Reset w kaypassi nafs request functions. Reset kaybda b state jdid mlli query token ytbeddel.

## 2. Layouts w navigation

- `TalentLayout.tsx` kayjme3 navbar, profile avatar, local reviews, friendship refresh w route content. `useTalentSession.ts` kaydir session check, Talent role guard, session retry, email refresh f Settings w sign out. Layout kaypassi verified user ID l WebSocket hook w callbacks l pages.
- `Navbar.tsx` kayfocusi 3la rendering w opening/closing dyal menus. `useNavbarRequests.ts` kayowni notification polling, abort cleanup, pending request, accept/decline w error feedback. Focus, visibility w 15-second polling baqyin f nafs flow.
- `PublicLayout.tsx` kayb9a responsable 3la public session w guest redirects. `HomeFooter` function f nafs file katjme3 footer markup dyal homepage. `talentNavigation.ts` fih paths w route parsing.

## 3. Pages w interactions

| Flow | Chno t9sem w 3lach |
| --- | --- |
| Home | `DashboardPreview.tsx` katjme3 illustration w sample topics. `HomeSections.tsx` kayrtteb content dyal sections. |
| Account w legal pages | `SignUpTerms.tsx` katrenderi consent w links. Sign Up kayowni form validity w send. Verify Email kat3ayet helper smiyto `clearVerificationLink` mn b3d success. Forgot/Reset kayst3mlo nafs `recoveryStyles.ts`. Sign In, Terms w Privacy kano deja small w direct. |
| Dashboard | `DashboardSections.tsx` fih cards. `TopicProgress.tsx` fih topic table w reviewed extras. `dashboardTopics.ts` fih pure functions dyal status w recommendation. |
| Directory | `TalentDirectory.tsx` kayowni URL filters. `DirectoryResults.tsx` katowni debounce, request, cursor, retry w result rendering. Query, filter w sort mazal kayresetti current page state. |
| Profile | `ProfileOverview.tsx` katrendre read view. `readProfileForm` f `profileFields.ts` katprepare fields. `TalentProfile.tsx` baqa katowni save order, cancel, staged uploads w notices. |
| Public profile | `ProfileResume.tsx` katjme3 HEAD permission check, preview open/close w access errors. `ResumePreview.tsx` katfetchi PDF w katrevoke blob URL. Friendship refresh kaychecki access f nafs component instance. |
| Messages | `ConversationRow.tsx` katrendre one conversation, avatar, link w unread state. `Messages.tsx` katowni tabs, selection f URL, socket routing w close/back. MessageThread kaykeepi history, older pagination, composer w read receipts. |
| Interview w training | `InterviewTopicRow.tsx` katrendre actions w status b props. `TrainingMessageBubble.tsx` katrendre text, code w citations. `LegacyPracticeQuiz.tsx` kayloadi quiz directly, w kay7fed nafs submit payload w attempt ID. The former fallback dyal generic quiz loader ma kan 3ndha ta caller li kaywassal liha. Role catalogue w local review fallback baqyin. |
| Settings | `AccountEmail.tsx` katowni form, email validation w status dyal email change. `SettingsHeading.tsx` katreuse markup dyal headings. Settings keeps the password, theme, session w account-action controls. |

Dert review dyal all existing page folders. Static legal content w small components li 3ndhom role wad7 bqaw f structure dyalhom.

## 4. Services w styles

`api.ts` kan fih 456 lines dyal domains mkhltin. Daba page katimporti mn service li kaynassbha. `apiClient.ts` kayjme3 `apiRequest`, `readJson`, `jsonPost`, `ApiRequestError` w error formatting. Cookie credentials, `/api/v1` prefix, methods, response shapes, error messages, cursor encoding w abort signals baqyin f transport. Profile XHR kayst3mel nafs prefix w kayreporti real byte progress w server confirmation.

- `authApi.ts` kayjme3 auth, session, email change w account actions.
- `talentApi.ts` kayjme3 dashboard w directory. `ProfileAvailability` f `profileApi.ts` kaywssaf nafs values li kayst3mlo profile w directory.
- `profileApi.ts`, `friendsApi.ts`, `messagesApi.ts` w `interviewApi.ts` kay7ett types 7da contracts dyalhom.
- `chatEvents.ts` kayvalidate raw WebSocket frames. `useChatConnection.ts` kaykeepi socket lifetime, reconnect timer, presence, unread w event delivery.
- `ui.ts` baqi source dyal shared buttons, cards, header w fields. Recovery pages kayreuse `recoveryStyles.form` w `recoveryStyles.statusIcon`. Extracted components kayimportiw nafs page style modules. Final local CSS asset kaymatchi baseline byte-for-byte.

## 5. Folder tree

```text
apps/frontend/
  index.html, package.json, tsconfig.json, vite.config.ts
  src/
    main.tsx, App.tsx, useTheme.ts, index.css
    assets/
      components/
      image assets
    layouts/
      PublicLayout.tsx, TalentLayout.tsx, PasswordRecoveryLayout.tsx
      Navbar.tsx, talentNavigation.ts, useTalentSession.ts
      useNavbarRequests.ts, recoveryStyles.ts, README.md
    pages/
      Home/
        ForgotPassword/
      InterviewPreparation/
      Messages/
      PrivacyPolicy/
      PublicTalentProfile/
      ResetPassword/
      Settings/
      SignIn/
      SignUp/
      TalentDashboard/
      TalentDirectory/
      TalentProfile/
      TermsOfService/
      TopicTraining/
      VerifyEmail/
    services/
      apiClient.ts, authApi.ts, talentApi.ts, profileApi.ts
      friendsApi.ts, messagesApi.ts, interviewApi.ts
      chatEvents.ts, useChatConnection.ts
documents/development/
  FRONTEND_LEARNING_GUIDE.md
  FRONTEND_REFACTOR_REPORT.md
```

## 6. Verification

Baseline was `0765272` on `refactor/frontend-architecture`. TypeScript, Vite production build and `git diff --check` passed before edits. GitHub reported PR #172 as open and mergeable when checked. The checkout had no unmerged paths.

| Group | Check |
| --- | --- |
| App and routing | TypeScript and production build passed |
| Layouts and navbar | TypeScript and production build passed |
| Public pages | TypeScript and production build passed |
| Dashboard and Directory | TypeScript and production build passed |
| Profiles and file management | TypeScript and production build passed |
| Messages and WebSocket | TypeScript and production build passed |
| Interview and Topic Training | TypeScript and production build passed |
| Settings | TypeScript and production build passed |
| API services and shared styles | TypeScript and production build passed |
| Final workspace | TypeScript, production build and `git diff --check` passed. Import graph check passed for 81 TypeScript modules. The guide covers 94 frontend files. |

- **Chrome**. Compared baseline and refactor builds on isolated local origins with the same HTTP fixtures and a loopback WebSocket server. Public routes, password recovery states, privacy redirect, registration validation, sign-in redirect, dashboard, directory filters and cursor, edit/cancel, resume dialog and download URL, messages and live frames, quiz, AI fallback and Settings passed. Checked light/dark at 375px, dashboard at 768px and the Messages inbox/thread at 390px. Headings and observed API paths, methods and payloads matched.
- **API contracts**. Compared 38 API calls and URL values with the original module. URLs, methods, payloads, headers, cookie credentials, cache and abort signals matched. Simulated multipart transport confirmed actual byte-based progress, confirmation and cancellation handling. The socket parser accepted supported frames and ignored malformed ones.
- **Scope of verification**. Frontend has no test script. Browser and transport checks used local fixtures. Real account writes, upload persistence, two-user messaging against the deployed backend, and live AI-generated answers were outside these runs. The baseline/current checks included the AI-unavailable fallback.

## 7. Remaining complexity w working tree

- Profile saves details first and then uploads or removes files. This sequence and its partial-save feedback stay together so the user can see which work is still pending.
- Messages still coordinates socket events, REST history, read state and pagination. The socket and thread cleanup stay with the resources they manage.
- `ForgotPassword.tsx` moved under `Home/` while this refactor was in progress. Its new location was preserved and relative imports were updated. The pre-existing backend rate-limit edit kept the same patch. `TalentFit.zip` was present at baseline and absent at final inspection without any edit to it in this refactor.
- HEAD stayed at `0765272`. The index is empty and the refactor remains uncommitted.

## 8. File inventory for this change

All paths are relative to the repository root.

### Created

- `apps/frontend/src/layouts/PasswordRecoveryLayout.tsx`
- `apps/frontend/src/layouts/useNavbarRequests.ts`
- `apps/frontend/src/layouts/useTalentSession.ts`
- `apps/frontend/src/pages/Home/DashboardPreview.tsx`
- `apps/frontend/src/pages/InterviewPreparation/InterviewTopicRow.tsx`
- `apps/frontend/src/pages/Messages/ConversationRow.tsx`
- `apps/frontend/src/pages/PublicTalentProfile/ProfileResume.tsx`
- `apps/frontend/src/pages/Settings/AccountEmail.tsx`
- `apps/frontend/src/pages/Settings/SettingsHeading.tsx`
- `apps/frontend/src/pages/SignUp/SignUpTerms.tsx`
- `apps/frontend/src/pages/TalentDashboard/TopicProgress.tsx`
- `apps/frontend/src/pages/TalentDashboard/dashboardTopics.ts`
- `apps/frontend/src/pages/TalentDirectory/DirectoryResults.tsx`
- `apps/frontend/src/pages/TalentProfile/ProfileOverview.tsx`
- `apps/frontend/src/pages/TopicTraining/TrainingMessageBubble.tsx`
- `apps/frontend/src/services/apiClient.ts`
- `apps/frontend/src/services/authApi.ts`
- `apps/frontend/src/services/chatEvents.ts`
- `apps/frontend/src/services/friendsApi.ts`
- `apps/frontend/src/services/interviewApi.ts`
- `apps/frontend/src/services/messagesApi.ts`
- `apps/frontend/src/services/profileApi.ts`
- `apps/frontend/src/services/talentApi.ts`
- `apps/frontend/src/useTheme.ts`
- `documents/development/FRONTEND_REFACTOR_REPORT.md`

### Modified

- `apps/frontend/src/App.tsx`
- `apps/frontend/src/assets/components/TalentContactLink.tsx`
- `apps/frontend/src/layouts/Navbar.tsx`
- `apps/frontend/src/layouts/PublicLayout.tsx`
- `apps/frontend/src/layouts/README.md`
- `apps/frontend/src/layouts/TalentLayout.tsx`
- `apps/frontend/src/pages/Home/HomeSections.tsx`
- `apps/frontend/src/pages/InterviewPreparation/InterviewPreparation.tsx`
- `apps/frontend/src/pages/InterviewPreparation/interviewTopics.ts`
- `apps/frontend/src/pages/Messages/FriendsPanel.tsx`
- `apps/frontend/src/pages/Messages/MessageThread.tsx`
- `apps/frontend/src/pages/Messages/Messages.tsx`
- `apps/frontend/src/pages/Messages/messageDisplay.tsx`
- `apps/frontend/src/pages/PublicTalentProfile/ProfileFriendAction.tsx`
- `apps/frontend/src/pages/PublicTalentProfile/PublicTalentProfile.tsx`
- `apps/frontend/src/pages/ResetPassword/ResetPassword.tsx`
- `apps/frontend/src/pages/Settings/Settings.tsx`
- `apps/frontend/src/pages/SignIn/SignIn.tsx`
- `apps/frontend/src/pages/SignUp/SignUp.tsx`
- `apps/frontend/src/pages/TalentDashboard/DashboardSections.tsx`
- `apps/frontend/src/pages/TalentDashboard/TalentDashboard.tsx`
- `apps/frontend/src/pages/TalentDirectory/FriendRequests.tsx`
- `apps/frontend/src/pages/TalentDirectory/TalentDirectory.tsx`
- `apps/frontend/src/pages/TalentProfile/ProfileEditor.tsx`
- `apps/frontend/src/pages/TalentProfile/ResumePreview.tsx`
- `apps/frontend/src/pages/TalentProfile/TalentProfile.tsx`
- `apps/frontend/src/pages/TalentProfile/availability.ts`
- `apps/frontend/src/pages/TalentProfile/profileFields.ts`
- `apps/frontend/src/pages/TopicTraining/TopicTraining.tsx`
- `apps/frontend/src/pages/VerifyEmail/VerifyEmail.tsx`
- `apps/frontend/src/services/useChatConnection.ts`
- `documents/development/FRONTEND_LEARNING_GUIDE.md`

### Removed

- `apps/frontend/src/services/api.ts`

### Moved or replaced

- `apps/frontend/src/pages/ForgotPassword/ForgotPassword.tsx` → `apps/frontend/src/pages/Home/ForgotPassword/ForgotPassword.tsx`
- `apps/frontend/src/pages/ForgotPassword/recoveryStyles.ts` → `apps/frontend/src/layouts/recoveryStyles.ts`
- `apps/frontend/src/pages/TalentDashboard/TalentWorkPages.tsx` → `apps/frontend/src/pages/InterviewPreparation/LegacyPracticeQuiz.tsx`
