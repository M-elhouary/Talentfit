import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { LegalFooter } from "../assets/components/LegalLinks";
import { BrandLink } from "../assets/components/BrandLink";
import type { Theme } from "../assets/components/ThemeButton";
import { navbarFrame, secondaryButton, stickyNavbar } from "../assets/components/ui";
import TalentDashboard from "../pages/TalentDashboard/TalentDashboard";
import TalentDirectory from "../pages/TalentDirectory/TalentDirectory";
import { TalentInterview } from "../pages/TalentDashboard/TalentWorkPages";
import InterviewPreparation from "../pages/InterviewPreparation/InterviewPreparation";
import Messages from "../pages/Messages/Messages";
import PublicTalentProfile from "../pages/PublicTalentProfile/PublicTalentProfile";
import Settings from "../pages/Settings/Settings";
import TalentProfile from "../pages/TalentProfile/TalentProfile";
import TopicTraining from "../pages/TopicTraining/TopicTraining";
import { authErrorMessage, getInterviewTopics, getSession, getTalentProfile, signOut } from "../services/api";
import { useChatConnection } from "../services/useChatConnection";
import { publicTalentId, talentFrame, talentPath, talentRoutes, trainingTopicId } from "./talentNavigation";
import StitchNavbar from "./StitchNavbar";

type SessionState = { status: "loading" | "signed-out" } | { status: "ready"; email: string; id: string } | { status: "forbidden" } | { status: "error"; message: string };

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
  const [session, setSession] = useState<SessionState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [signingOut, setSigningOut] = useState(false);
  const [signOutError, setSignOutError] = useState("");
  const [avatarUrl, setAvatarUrl] = useState<string | null>();
  const [localReviews, setLocalReviews] = useState<string[]>([]);
  const [dashboardReviews, setDashboardReviews] = useState<string[] | null>(null);
  const [friendshipVersion, setFriendshipVersion] = useState(0);
  const refreshFriendships = useCallback(() => setFriendshipVersion((version) => version + 1), []);
  const pathname = talentPath(location.pathname);
  const chatLayout = pathname === talentRoutes.messages && session.status === "ready";
  const publicId = publicTalentId(pathname);
  const topicId = trainingTopicId(pathname);
  const legacyQuiz = search.get("topic");
  const role = search.get("role");
  const userId = session.status === "ready" ? session.id : null;
  const chat = useChatConnection(userId, friendshipVersion);
  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then((user) => {
      if (controller.signal.aborted) return;
      if (!user) setSession({ status: "signed-out" });
      else if (user.role === "TALENT") {
        setLocalReviews(getUnderstoodTopics(user.id));
        setSession({ status: "ready", email: user.email, id: user.id });
      }
      else setSession({ status: "forbidden" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSession({ status: "error", message: authErrorMessage(error) });
    });
    return () => controller.abort();
  }, [attempt]);

  useEffect(() => {
    if (!userId || pathname !== talentRoutes.settings) return;
    let request: AbortController | undefined;

    function refreshAccountEmail() {
      request?.abort();
      const controller = new AbortController();
      request = controller;

      void getSession(controller.signal).then((user) => {
        if (!user || user.id !== userId || controller.signal.aborted) return;
        setSession((current) => current.status === "ready" && current.id === user.id && current.email !== user.email
          ? { ...current, email: user.email }
          : current);
      }).catch(() => {
        // Keep the last known address available if the session refresh fails.
      });
    }

    refreshAccountEmail();
    window.addEventListener("focus", refreshAccountEmail);
    return () => {
      request?.abort();
      window.removeEventListener("focus", refreshAccountEmail);
    };
  }, [pathname, userId]);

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

  async function handleSignOut() {
    setSigningOut(true);
    setSignOutError("");
    try {
      await signOut();
      setSession({ status: "signed-out" });
    } catch (error) {
      setSignOutError(authErrorMessage(error));
      setSigningOut(false);
    }
  }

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

  function retrySession() {
    setSession({ status: "loading" });
    setAttempt((value) => value + 1);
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
    <div className={`flex flex-col bg-canvas ${chatLayout ? "h-dvh" : "min-h-dvh"}`}>
      {session.status === "ready" ? (
        <StitchNavbar email={session.email} avatarUrl={avatarUrl} pathname={pathname} onSignOut={handleSignOut} signingOut={signingOut} signOutError={signOutError} unreadMessages={chat.unreadCount}
          friendshipVersion={friendshipVersion} onFriendshipChange={refreshFriendships} />
      ) : (
        <header className={stickyNavbar}>
          <div className={navbarFrame}><BrandLink /></div>
        </header>
      )}

      <div className={chatLayout ? "flex min-h-0 flex-1 flex-col" : "grow"}>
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
            {pathname === talentRoutes.interview && (legacyQuiz ? <TalentInterview key={legacyQuiz} topicId={legacyQuiz} /> : (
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
                onAccountClosed={() => setSession({ status: "signed-out" })}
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
      <LegalFooter />
    </div>
  );
}
