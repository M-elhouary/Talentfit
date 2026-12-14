import { Check } from "lucide-react";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router";
import { talentFrame } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTalentDashboard } from "../../services/api";
import type { TalentDashboardData } from "../../services/api";
import { NextStep, PreparationOverview, ProfileStatus, TopicProgress } from "./DashboardSections";
import { styles } from "./dashboardStyles";

type DashboardState =
  | { status: "loading" }
  | { status: "ready"; data: TalentDashboardData }
  | { status: "forbidden" }
  | { status: "error"; message: string };

function DashboardLoading() {
  return (
    <div role="status" className="space-y-4">
      <span className="sr-only">Loading dashboard…</span>
      <div aria-hidden="true" className={styles.welcome}>
        <div className="h-8 w-56 max-w-full rounded-md bg-track" />
      </div>
      <div aria-hidden="true" className={styles.grid}>
        <div className={`${styles.surface} h-52`} />
        <div className={`${styles.surface} h-52`} />
      </div>
      <div aria-hidden="true" className={`${styles.surface} h-48`} />
    </div>
  );
}

function DashboardContent({ data, understoodTopics }: { data: TalentDashboardData; understoodTopics: string[] }) {
  const { firstName, profile, preparation, topics } = data;
  const profileComplete = profile.completion === 100;

  return (
    <>
      <header className={`${styles.welcome} flex flex-wrap items-end justify-between gap-3`}>
        <div className="min-w-0 space-y-1">
          <h1 className="text-headline wrap-anywhere">Welcome back{firstName && `, ${firstName}`}</h1>
          <p className={styles.muted}>Track your progress and get ready for your next technical interview.</p>
        </div>
        {profileComplete && (
          <span className={`${styles.badge} ${styles.success}`}>
            <Check size={13} aria-hidden="true" /> Profile 100% complete
          </span>
        )}
      </header>
      <div className={styles.grid}>
        {profileComplete ? <NextStep topics={topics} /> : <ProfileStatus profile={profile} />}
        <PreparationOverview preparation={preparation} />
      </div>
      <TopicProgress topics={topics} understoodTopics={understoodTopics} />
    </>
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

  function retry() {
    setState({ status: "loading" });
    setAttempt((value) => value + 1);
  }

  return (
    <main className={`${talentFrame} ${styles.theme} space-y-6 bg-canvas py-6 text-ink sm:space-y-7 sm:py-8`} tabIndex={-1}>
      {state.status === "loading" && <DashboardLoading />}
      {state.status === "forbidden" && (
        <section className={styles.card}>
          <h1 className="text-headline">Talent access required</h1>
          <p className={styles.muted}>The dashboard is available to Talent accounts.</p>
          <Link to="/" className={styles.secondaryAction}>Back to TalentFit</Link>
        </section>
      )}
      {state.status === "error" && (
        <section className={styles.card}>
          <h1 className="text-headline">Could not load the dashboard</h1>
          <p role="alert" className={styles.muted}>{state.message}</p>
          <button type="button" className={styles.secondaryAction} onClick={retry}>Retry</button>
        </section>
      )}
      {state.status === "ready" && <DashboardContent data={state.data} understoodTopics={understoodTopics} />}
    </main>
  );
}
