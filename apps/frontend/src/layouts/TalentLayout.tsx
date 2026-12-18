import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { BrandLink } from "../assets/components/BrandLink";
import type { Theme } from "../assets/components/ThemeButton";
import { navbarFrame, secondaryButton, stickyNavbar } from "../assets/components/ui";
import TalentDashboard from "../pages/TalentDashboard/TalentDashboard";
import TalentDirectory from "../pages/TalentDirectory/TalentDirectory";
import LegacyPracticeQuiz from "../pages/InterviewPreparation/LegacyPracticeQuiz";
import InterviewPreparation from "../pages/InterviewPreparation/InterviewPreparation";
import Messages from "../pages/Messages/Messages";
import PublicTalentProfile from "../pages/PublicTalentProfile/PublicTalentProfile";
import Settings from "../pages/Settings/Settings";
import TalentProfile from "../pages/TalentProfile/TalentProfile";
import TopicTraining from "../pages/TopicTraining/TopicTraining";
import { getInterviewTopics } from "../services/interviewApi";
import { getTalentProfile } from "../services/profileApi";
import { useChatConnection } from "../services/useChatConnection";
import { publicTalentId, talentFrame, talentPath, talentRoutes, trainingTopicId } from "./talentNavigation";
import Navbar from "./Navbar";
import { useTalentSession } from "./useTalentSession";

function getUnderstoodTopics(userId: string): string[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(`talentfit-understood-${userId}`) ?? "[]");
    return Array.isArray(saved) ? saved.filter((item): item is string => typeof item === "string") : [];
  } catch {
    return [];
  }
}

export default function TalentLayout({ theme, onThemeChange }: { theme: Theme; onThemeChange: (theme: Theme) => void }) {
  const location = useLocation();
  const navigate = useNavigate();
  const search = new URLSearchParams(location.search);
  const [avatarUrl, setAvatarUrl] = useState<string | null>();
  const [localReviews, setLocalReviews] = useState<string[]>([]);
  const [dashboardReviews, setDashboardReviews] = useState<string[] | null>(null);
  const [friendshipVersion, setFriendshipVersion] = useState(0);
  const refreshFriendships = useCallback(() => setFriendshipVersion((version) => version + 1), []);
  const pathname = talentPath(location.pathname);
  const loadLocalReviews = useCallback((id: string) => setLocalReviews(getUnderstoodTopics(id)), []);
  const { session, userId, handleSignOut, signingOut, signOutError, closeSession, retrySession } =
    useTalentSession(pathname === talentRoutes.settings, loadLocalReviews);
  const chatLayout = pathname === talentRoutes.messages && session.status === "ready";
  const publicId = publicTalentId(pathname);
  const topicId = trainingTopicId(pathname);
  const viewportLayout = chatLayout || (Boolean(topicId) && session.status === "ready");
  const legacyQuiz = search.get("topic");
  const role = search.get("role");
  const chat = useChatConnection(userId, friendshipVersion);
  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    getTalentProfile(controller.signal).then((profile) => {
      if (!controller.signal.aborted) setAvatarUrl((current) => current === undefined ? profile.avatarUrl : current);
    }).catch(() => {
      // Keep the account initial available if the profile request fails.
    });
    return () => controller.abort();
  }, [userId]);

  useEffect(() => {
    if (!userId || pathname !== talentRoutes.dashboard) return;
    const controller = new AbortController();
    getInterviewTopics(controller.signal).then(({ understoodTopics }) => {
      if (!controller.signal.aborted) setDashboardReviews(understoodTopics);
    }).catch(() => {
      // Practice scores can load independently of reviewed-topic indicators.
    });
    return () => controller.abort();
  }, [pathname, userId]);

  function saveLocalReview(id: string, understood: boolean) {
    if (!userId) return;
    const reviewed = localReviews.filter((topic) => topic !== id);
    if (understood) reviewed.push(id);
    localStorage.setItem(`talentfit-understood-${userId}`, JSON.stringify(reviewed));
    setLocalReviews(reviewed);
  }

  function returnFromPublicProfile() {
    if (location.state?.fromTalent) {
      navigate(-1);
    } else {
      navigate(talentRoutes.directory, { replace: true });
    }
  }

  if (session.status === "signed-out") return <Navigate to="/sign-in" replace />;

  return (
    <div className={`flex flex-col bg-canvas ${viewportLayout ? "h-dvh" : "min-h-dvh"}`}>
      {session.status === "ready" ? (
        <Navbar email={session.email} avatarUrl={avatarUrl} pathname={pathname} onSignOut={handleSignOut} signingOut={signingOut} signOutError={signOutError} unreadMessages={chat.unreadCount}
          friendshipVersion={friendshipVersion} onFriendshipChange={refreshFriendships} />
      ) : (
        <header className={stickyNavbar}>
          <div className={navbarFrame}><BrandLink /></div>
        </header>
      )}

      <div className={viewportLayout ? "flex min-h-0 flex-1 flex-col" : "grow"}>
        {session.status === "loading" && <main className={`${talentFrame} py-8`}><p role="status" className="text-muted">Loading…</p></main>}
        {session.status === "forbidden" && (
          <main className={`${talentFrame} space-y-4 py-8`}>
            <h1 className="text-headline">Talent access required</h1>
            <Link to="/" className={secondaryButton}>Back to TalentFit</Link>
          </main>
        )}
        {session.status === "error" && (
          <main className={`${talentFrame} space-y-4 py-8`}>
            <h1 className="text-headline">Could not load your session</h1>
            <p role="alert" className="text-muted">{session.message}</p>
            <button type="button" className={secondaryButton} onClick={retrySession}>Try again</button>
          </main>
        )}
        {session.status === "ready" && (
          <>
            {pathname === talentRoutes.dashboard && (
              <TalentDashboard
                understoodTopics={dashboardReviews ?? localReviews}
                reviewsSavedLocally={dashboardReviews === null}
              />
            )}
            {pathname === talentRoutes.directory && <TalentDirectory />}
            {pathname === talentRoutes.interview && (legacyQuiz ? <LegacyPracticeQuiz key={legacyQuiz} topicId={legacyQuiz} /> : (
              <InterviewPreparation key={location.search} initialRole={role} localReviews={localReviews} onLocalReview={saveLocalReview} />
            ))}
            {pathname === talentRoutes.settings && (
              <Settings
                email={session.email}
                theme={theme}
                onThemeChange={onThemeChange}
                onSignOut={handleSignOut}
                signingOut={signingOut}
                signOutError={signOutError}
                onAccountClosed={closeSession}
              />
            )}
            {publicId && (
              <PublicTalentProfile key={publicId} talentId={publicId} canAddFriend={publicId.toLowerCase() !== session.id.toLowerCase()}
                friendshipVersion={friendshipVersion} onFriendshipChange={refreshFriendships} onBack={returnFromPublicProfile} />
            )}
            {topicId && <TopicTraining key={location.pathname + location.search} topicId={topicId} role={role} avatar={avatarUrl} localReviewed={localReviews.includes(topicId)} onLocalReview={saveLocalReview} />}
            {pathname === talentRoutes.profile && <TalentProfile key={session.id} userId={session.id} onAvatarChange={setAvatarUrl} />}
            {chatLayout && <Messages key={session.id} chat={chat} friendshipVersion={friendshipVersion} onFriendshipChange={refreshFriendships} />}
          </>
        )}
      </div>
    </div>
  );
}
