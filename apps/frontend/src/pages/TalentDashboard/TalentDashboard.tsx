import { ArrowRight, CircleDashed } from "lucide-react";
import { useEffect, useState } from "react";
import { card, primaryButton, secondaryButton, textLink } from "../../assets/components/ui";
import { talentFrame, talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTalentDashboard } from "../../services/api";
import type { TalentDashboardData } from "../../services/api";

type DashboardState =
  | { status: "loading" }
  | { status: "ready"; data: TalentDashboardData }
  | { status: "forbidden" }
  | { status: "error"; message: string };

const panel = `${card} flex min-w-0 flex-col gap-5 p-5 sm:p-6`;
const badge = "shrink-0 rounded-full px-2.5 py-1 font-mono text-xs tabular-nums";
const sectionFooter = "mt-auto flex flex-wrap items-center justify-end gap-3 border-t border-line pt-4";
const practiceUrl = talentRoutes.interview;

function ProgressBar({ value, label, complete = false }: { value: number; label: string; complete?: boolean }) {
  return (
    <div
      className="h-2 w-full overflow-hidden rounded-full bg-track"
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
    <section className={panel} aria-labelledby="profile-status">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="profile-status" className="text-title">Profile Status</h2>
        <span className={`${badge} bg-primary-tint text-on-primary-tint`}>{profile.completion}% complete</span>
      </div>
      <ProgressBar value={profile.completion} label="Profile completion" />
      {profile.missingFields.length > 0 ? (
        <div className="space-y-2 text-sm">
          <p className="font-medium">Missing profile information</p>
          <ul className="space-y-1.5 text-muted">
            {profile.missingFields.map((field) => (
              <li key={field} className="flex items-center gap-2">
                <CircleDashed size={14} className="shrink-0 text-warning" aria-hidden="true" />
                {field}
              </li>
            ))}
          </ul>
        </div>
      ) : <p className="text-sm text-muted">Your profile is complete.</p>}
      <div className={sectionFooter}>
        <a className={secondaryButton} href={talentRoutes.profile}>{profile.completion === 100 ? "Edit Profile" : "Complete Profile"}</a>
      </div>
    </section>
  );
}

function PreparationStatus({ preparation }: { preparation: TalentDashboardData["preparation"] }) {
  return (
    <section className={panel} aria-labelledby="preparation-status">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="preparation-status" className="text-title">Preparation Status</h2>
        <span className={`${badge} bg-success-tint text-on-success-tint`}>{preparation.overallProgress}% overall</span>
      </div>
      <dl className="grid grid-cols-2 gap-3">
        <div className="rounded-md border border-line bg-canvas p-3 sm:p-4">
          <dt className="text-sm text-muted">Completed sessions</dt>
          <dd className="mt-1 text-subhead tabular-nums">{preparation.completedSessions}</dd>
        </div>
        <div className="rounded-md border border-line bg-canvas p-3 sm:p-4">
          <dt className="text-sm text-muted">Average score</dt>
          <dd className="mt-1 text-subhead tabular-nums">
            {preparation.averageScore === null ? <span aria-label="No scores yet">—</span> : `${preparation.averageScore}%`}
          </dd>
        </div>
      </dl>
      <div className="space-y-2">
        <p className="flex justify-between gap-2 text-sm text-muted">
          <span>Overall preparation progress</span>
          <span className="font-mono text-xs text-ink">{preparation.overallProgress}%</span>
        </p>
        <ProgressBar value={preparation.overallProgress} label="Overall preparation progress" complete />
      </div>
      <div className={sectionFooter}>
        <a href={practiceUrl} className={primaryButton}>Continue Preparation <ArrowRight size={16} aria-hidden="true" /></a>
      </div>
    </section>
  );
}

const topicStatus = {
  completed: { label: "Completed", color: "bg-success-tint text-on-success-tint", dot: "bg-success" },
  "in-progress": { label: "In progress", color: "bg-primary-tint text-on-primary-tint", dot: "bg-primary" },
  available: { label: "Available", color: "bg-inset text-muted", dot: "bg-outline" },
};

function TopicStatus({ topics }: { topics: TalentDashboardData["topics"] }) {
  const counts = { completed: 0, "in-progress": 0, available: 0 };
  for (const topic of topics) counts[topic.status]++;

  return (
    <section className={card} aria-labelledby="topic-status">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-5 py-5 sm:px-6">
        <div>
          <h2 id="topic-status" className="text-title">Topic Status</h2>
          {topics.length > 0 && (
            <p className="mt-1 text-sm text-muted">
              {counts.completed} completed · {counts["in-progress"]} in progress · {counts.available} available
            </p>
          )}
        </div>
        <a href={practiceUrl} className={`${textLink} text-sm`}>Practice a topic</a>
      </div>
      {topics.length === 0 ? (
        <p className="px-5 py-8 text-sm text-muted sm:px-6">No practice topics are available yet.</p>
      ) : (
        <ul className="divide-y divide-line px-5 sm:px-6">
          {topics.map((topic) => {
            const status = topicStatus[topic.status];
            return (
              <li key={topic.id} className="flex flex-col gap-3 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-start gap-3">
                  <span aria-hidden="true" className={`mt-2 size-2 shrink-0 rounded-full ${status.dot}`} />
                  <div>
                    <h3 className="text-sm font-semibold"><a href={`${practiceUrl}?topic=${encodeURIComponent(topic.id)}`} className="hover:underline">{topic.name}</a></h3>
                    <p className="text-sm text-muted">{topic.description}</p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-3 pl-5 sm:pl-0">
                  <div className="min-w-16 flex-1 sm:w-[clamp(7rem,15vw,18rem)]"><ProgressBar value={topic.progress} label={`${topic.name} progress`} complete={topic.status === "completed"} /></div>
                  <span className="w-9 text-right font-mono text-xs">{topic.progress}%</span>
                  <span className={`min-w-22 rounded-full px-2 py-1 text-center text-xs ${status.color}`}>{status.label}</span>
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
    <div role="status" className="space-y-6">
      <span className="sr-only">Loading dashboard…</span>
      <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
        <div className="h-8 w-52 rounded-md bg-track" />
        <div className="grid gap-5 md:grid-cols-2">
          <div className={`${card} h-60`} />
          <div className={`${card} h-60`} />
        </div>
        <div className={`${card} h-48`} />
      </div>
    </div>
  );
}

export default function TalentDashboard() {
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
          window.location.replace("/sign-in");
        } else if (error instanceof ApiRequestError && error.status === 403) {
          setState({ status: "forbidden" });
        } else {
          setState({ status: "error", message: authErrorMessage(error) });
        }
      });
    return () => controller.abort();
  }, [attempt]);

  return (
    <main className={`${talentFrame} flex grow flex-col gap-6 py-6 sm:py-8 lg:gap-7`} tabIndex={-1}>
      {state.status === "loading" && <DashboardLoading />}
      {state.status === "forbidden" && (
        <section className={panel}>
          <h1 className="text-headline">Talent access required</h1>
          <p className="text-sm text-muted">The dashboard is available to Talent accounts.</p>
          <a href="/" className={`${secondaryButton} self-start`}>Back to TalentFit</a>
        </section>
      )}
      {state.status === "error" && (
        <section className={panel}>
          <h1 className="text-headline">Could not load your dashboard</h1>
          <p role="alert" className="text-sm text-muted">{state.message}</p>
          <button type="button" className={`${primaryButton} self-start`} onClick={() => {
            setState({ status: "loading" });
            setAttempt((value) => value + 1);
          }}>Try again</button>
        </section>
      )}
      {state.status === "ready" && (
        <>
          <h1 className="text-headline wrap-break-word">Welcome back{state.data.firstName && `, ${state.data.firstName}`}</h1>
          <div className="grid gap-5 md:grid-cols-2 lg:gap-6">
            <ProfileStatus profile={state.data.profile} />
            <PreparationStatus preparation={state.data.preparation} />
          </div>
          <TopicStatus topics={state.data.topics} />
        </>
      )}
    </main>
  );
}
