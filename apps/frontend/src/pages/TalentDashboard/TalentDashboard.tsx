import { Link, useNavigate } from "react-router";
import { ArrowRight, CircleDashed } from "lucide-react";
import { useEffect, useState } from "react";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTalentDashboard } from "../../services/api";
import type { TalentDashboardData } from "../../services/api";

type DashboardState =
  | { status: "loading" }
  | { status: "ready"; data: TalentDashboardData }
  | { status: "forbidden" }
  | { status: "error"; message: string };

const panel = "stitch-card flex min-w-0 flex-col gap-4";
const badge = "shrink-0 rounded-full px-2 py-1 font-mono text-xs tabular-nums";
const sectionFooter = "mt-auto flex items-center justify-end border-t border-line pt-4";
const practiceUrl = talentRoutes.interview;

function ProgressBar({ value, label, complete = false }: { value: number; label: string; complete?: boolean }) {
  return (
    <div
      className="h-full w-full overflow-hidden rounded-full bg-inset dark:bg-track"
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
    >
      <div className={`h-full rounded-full ${complete ? "bg-success" : "bg-primary"}`} style={{ width: `${value}%` }} />
    </div>
  );
}

function ProfileStatus({ profile }: { profile: TalentDashboardData["profile"] }) {
  return (
    <section className="stitch-card flex min-w-0 flex-col gap-6" aria-labelledby="profile-status">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="profile-status" className="text-stitch-title">Profile Status</h2>
          <span className={`${badge} bg-primary-tint text-on-primary-tint`}>{profile.completion}% complete</span>
        </div>
        <div className="h-2"><ProgressBar value={profile.completion} label="Profile completion" /></div>
        {profile.missingFields.length > 0 ? (
          <div className="space-y-1">
            <p className="text-stitch-label">Missing profile information</p>
            <ul className="space-y-1 text-stitch-small text-muted">
              {profile.missingFields.map((field) => (
                <li key={field} className="flex items-center gap-2">
                  <CircleDashed size={14} className="shrink-0 text-warning" aria-hidden="true" />
                  {field}
                </li>
              ))}
            </ul>
          </div>
        ) : <p className="text-sm text-muted">Your profile is complete.</p>}
      </div>
      <div className={sectionFooter}>
        <Link className="stitch-button stitch-secondary" to={talentRoutes.profile}>{profile.completion === 100 ? "Edit Profile" : "Complete Profile"}</Link>
      </div>
    </section>
  );
}

function PreparationStatus({ preparation }: { preparation: TalentDashboardData["preparation"] }) {
  return (
    <section className="stitch-card flex min-w-0 flex-col gap-6" aria-labelledby="preparation-status">
      <div className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="preparation-status" className="text-stitch-title">Preparation Status</h2>
          <span className={`${badge} bg-success-tint text-on-success-tint`}>{preparation.overallProgress}% overall</span>
        </div>
        <dl className="grid grid-cols-2 gap-4">
          <div className="rounded-md border border-line bg-canvas p-4">
            <dt className="text-stitch-label text-muted">Completed sessions</dt>
            <dd className="mt-1 text-stitch-subheading tabular-nums">{preparation.completedSessions}</dd>
          </div>
          <div className="rounded-md border border-line bg-canvas p-4">
            <dt className="text-stitch-label text-muted">Average score</dt>
            <dd className="mt-1 text-stitch-subheading tabular-nums">
              {preparation.averageScore === null ? <span aria-label="No scores yet">—</span> : `${preparation.averageScore}%`}
            </dd>
          </div>
        </dl>
        <div className="space-y-1">
          <p className="flex justify-between gap-2 text-stitch-small text-muted">
            <span>Overall preparation progress</span>
            <span className="font-mono text-xs text-ink">{preparation.overallProgress}%</span>
          </p>
          <div className="h-2"><ProgressBar value={preparation.overallProgress} label="Overall preparation progress" complete /></div>
        </div>
      </div>
      <div className={sectionFooter}>
        <Link to={practiceUrl} className="stitch-button stitch-primary">Continue Preparation <ArrowRight size={16} aria-hidden="true" /></Link>
      </div>
    </section>
  );
}

const topicStatus = {
  completed: { label: "Completed", color: "bg-success-tint text-on-success-tint", dot: "bg-success" },
  "in-progress": { label: "In progress", color: "bg-primary-tint text-on-primary-tint", dot: "bg-primary" },
  available: { label: "Available", color: "bg-inset text-muted", dot: "bg-outline" },
};

function TopicStatus({ topics, understoodTopics }: { topics: TalentDashboardData["topics"]; understoodTopics: string[] }) {
  const counts = { completed: 0, "in-progress": 0, available: 0 };
  for (const topic of topics) counts[topic.status]++;

  return (
    <section className="stitch-card flex flex-col gap-4" aria-labelledby="topic-status">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h2 id="topic-status" className="text-stitch-title">Topic Status</h2>
          {topics.length > 0 && (
            <p className="text-stitch-small text-muted">
              {counts.completed} completed · {counts["in-progress"]} in progress · {counts.available} available
            </p>
          )}
        </div>
        <Link to={practiceUrl} className="text-sm font-medium text-primary hover:underline">Practice a topic</Link>
      </div>
      {topics.length === 0 ? (
        <p className="py-4 text-center text-stitch-small text-muted">No matching topics found.</p>
      ) : (
        <ul className="divide-y divide-line">
          {topics.map((topic) => {
            const status = topicStatus[topic.status];
            return (
              <li key={topic.id} className="flex items-center justify-between gap-4 py-4 last:pb-0">
                <div className="flex min-w-0 items-center gap-4">
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${status.dot}`} />
                  <div>
                    <h3 className="text-stitch-title-sm"><Link to={`${practiceUrl}?topic=${encodeURIComponent(topic.id)}`} className="hover:underline">{topic.name}</Link>{understoodTopics.includes(topic.id) && <span className="ml-2 text-stitch-label-sm text-muted">Understood</span>}</h3>
                    <p className="text-stitch-small text-muted">{topic.description}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-4">
                  <div className="h-1.5 w-32"><ProgressBar value={topic.progress} label={`${topic.name} progress`} complete={topic.status === "completed"} /></div>
                  <span className="w-10 text-right font-mono text-xs">{topic.progress}%</span>
                  <span className={`w-24 rounded-full px-2 py-1 text-center text-stitch-label ${status.color}`}>{status.label}</span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function DashboardLoading() {
  return (
    <div role="status" className="space-y-8">
      <span className="sr-only">Loading dashboard…</span>
      <div aria-hidden="true" className="space-y-8 motion-safe:animate-pulse">
        <div className="space-y-1"><div className="h-8 w-56 rounded-md bg-track" /><div className="h-4 w-80 rounded-md bg-panel" /></div>
        <div className="grid grid-cols-2 gap-6">
          <div className="stitch-card h-56" />
          <div className="stitch-card h-56" />
        </div>
        <div className="stitch-card h-64" />
      </div>
    </div>
  );
}

export default function TalentDashboard({ understoodTopics = [] }: { understoodTopics?: string[] }) {
  const navigate = useNavigate();
  const [state, setState] = useState<DashboardState>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getTalentDashboard(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ status: "ready", data });
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return;
        if (error instanceof ApiRequestError && error.status === 401) {
          navigate("/sign-in", { replace: true });
        } else if (error instanceof ApiRequestError && error.status === 403) {
          setState({ status: "forbidden" });
        } else {
          setState({ status: "error", message: authErrorMessage(error) });
        }
      });
    return () => controller.abort();
  }, [attempt, navigate]);

  return (
    <main className="stitch-page gap-8" tabIndex={-1}>
      {state.status === "loading" && <DashboardLoading />}
      {state.status === "forbidden" && (
        <section className={panel}>
          <h1 className="text-headline">Talent access required</h1>
          <p className="text-sm text-muted">The dashboard is available to Talent accounts.</p>
          <Link to="/" className="stitch-button stitch-secondary self-start">Back to TalentFit</Link>
        </section>
      )}
      {state.status === "error" && (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-md border border-error/30 bg-error-tint p-4 text-on-error-tint">
          <p className="text-stitch-small">Unable to load dashboard data. Please check your connection and try again. <span className="sr-only">{state.message}</span></p>
          <button type="button" className="stitch-button border border-error/40 px-2 py-1 text-stitch-label hover:bg-error/20" onClick={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}>Retry</button>
        </div>
      )}
      {state.status === "ready" && (
        <>
          <section className="flex flex-col gap-1">
            <h1 className="text-stitch-heading wrap-break-word">Welcome back{state.data.firstName && `, ${state.data.firstName}`}</h1>
            <p className="text-sm text-muted">Consistent, focused practice compounds quickly. Pick up where you left off.</p>
          </section>
          <div className="grid grid-cols-2 gap-6">
            <ProfileStatus profile={state.data.profile} />
            <PreparationStatus preparation={state.data.preparation} />
          </div>
          <TopicStatus topics={state.data.topics} understoodTopics={understoodTopics} />
        </>
      )}
    </main>
  );
}
