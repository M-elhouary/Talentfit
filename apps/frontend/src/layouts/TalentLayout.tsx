import { useCallback, useEffect, useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router";
import { BrandLink } from "../assets/components/BrandLink";
import type { Theme } from "../assets/components/ThemeButton";
import { navbarFrame, secondaryButton } from "../assets/components/ui";
import TalentDashboard from "../pages/TalentDashboard/TalentDashboard";
import TalentDirectory from "../pages/TalentDirectory/TalentDirectory";
import { TalentInterview } from "../pages/TalentDashboard/TalentWorkPages";
import InterviewPreparation from "../pages/InterviewPreparation/InterviewPreparation";
import Messages from "../pages/Messages/Messages";
import PublicTalentProfile from "../pages/PublicTalentProfile/PublicTalentProfile";
import Settings from "../pages/Settings/Settings";
import TalentProfile from "../pages/TalentProfile/TalentProfile";
import TopicTraining from "../pages/TopicTraining/TopicTraining";
import { authErrorMessage, getSession, getTalentProfile, signOut } from "../services/api";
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
  const [understoodTopics, setUnderstoodTopics] = useState<string[]>([]);
  const [friendshipVersion, setFriendshipVersion] = useState(0);
  const refreshFriendships = useCallback(() => setFriendshipVersion((version) => version + 1), []);
  const pathname = talentPath(location.pathname);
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
        setUnderstoodTopics(getUnderstoodTopics(user.id));
        setSession({ status: "ready", email: user.email, id: user.id });
      }
      else setSession({ status: "forbidden" });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setSession({ status: "error", message: authErrorMessage(error) });
    });
    return () => controller.abort();
  }, [attempt]);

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

  function toggleUnderstood(id: string) {
    if (session.status !== "ready") return;
    const next = understoodTopics.includes(id) ? understoodTopics.filter((topic) => topic !== id) : [...understoodTopics, id];
    setUnderstoodTopics(next);
    try {
      localStorage.setItem(`talentfit-understood-${session.id}`, JSON.stringify(next));
    } catch {
      // Keep the selection for the current session if browser storage is unavailable.
    }
  }

  if (session.status === "signed-out") return <Navigate to="/sign-in" replace />;

  return (
    <div className="flex min-h-dvh flex-col bg-canvas">
      {session.status === "ready" ? (
        <StitchNavbar email={session.email} avatarUrl={avatarUrl} pathname={pathname} onSignOut={handleSignOut} signingOut={signingOut} signOutError={signOutError} unreadMessages={chat.unreadCount}
          friendshipVersion={friendshipVersion} onFriendshipChange={refreshFriendships} />
      ) : (
        <header className="border-b border-line">
          <div className={navbarFrame}><BrandLink /></div>
        </header>
      )}

      <div className="grow">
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
            <button type="button" className={secondaryButton} onClick={() => {
              setSession({ status: "loading" });
              setAttempt((value) => value + 1);
            }}>Try again</button>
          </main>
        )}
        {session.status === "ready" && (
          <>
            {pathname === talentRoutes.dashboard && <TalentDashboard understoodTopics={understoodTopics} />}
            {pathname === talentRoutes.directory && <TalentDirectory />}
            {pathname === talentRoutes.interview && (legacyQuiz ? <TalentInterview key={legacyQuiz} topicId={legacyQuiz} /> : (
              <InterviewPreparation key={location.search} initialRole={role} understoodTopics={understoodTopics} onToggleUnderstood={toggleUnderstood} />
            ))}
            {pathname === talentRoutes.settings && <Settings email={session.email} theme={theme} onThemeChange={onThemeChange} onSignOut={handleSignOut} signingOut={signingOut} signOutError={signOutError} />}
            {publicId && (
              <PublicTalentProfile key={publicId} talentId={publicId} canAddFriend={publicId.toLowerCase() !== session.id.toLowerCase()}
                friendshipVersion={friendshipVersion} onFriendshipChange={refreshFriendships} onBack={() => {
                  if (location.state?.fromTalent) navigate(-1);
                  else navigate(talentRoutes.directory, { replace: true });
                }} />
            )}
            {topicId && <TopicTraining key={location.pathname + location.search} topicId={topicId} role={role} understood={understoodTopics.includes(topicId)} onToggleUnderstood={() => toggleUnderstood(topicId)} />}
            {pathname === talentRoutes.profile && <TalentProfile key={session.id} userId={session.id} onAvatarChange={setAvatarUrl} />}
            {pathname === talentRoutes.messages && <Messages key={session.id} chat={chat} friendshipVersion={friendshipVersion} />}
          </>
        )}
      </div>
    </div>
  );
}
