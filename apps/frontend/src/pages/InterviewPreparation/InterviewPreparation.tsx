import { canvasField, compactFormLabel, formAction, primaryFormAction, secondaryFormAction } from "../../assets/components/ui";
import { Link, useNavigate } from "react-router";
import { ArrowRight, ArrowUpRight, Check, CheckCircle2, Circle, Database, Layers, PanelsTopLeft, Play, Server, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { talentFrame, talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getInterviewTopics, getTalentDashboard, setTopicUnderstood } from "../../services/api";
import type { InterviewRole, InterviewTopic, TalentDashboardData } from "../../services/api";
import { interviewStyles as styles } from "./interviewStyles";
import { interviewRoleId, localInterviewRoles } from "./interviewTopics";

const roleIcons = { "junior-devops": Server, backend: Database, frontend: PanelsTopLeft, "full-stack": Layers };

function RoleSelector({ roles, selectedRole, loading, isUnderstood, onSelect }: {
  roles: InterviewRole[];
  selectedRole: string | null;
  loading: boolean;
  isUnderstood: (topicId: string) => boolean;
  onSelect: (roleId: string) => void;
}) {
  return (
    <section aria-labelledby="interview-roles-title" className={`${styles.panel} min-w-0 space-y-3 p-3 lg:sticky lg:top-24 lg:p-4`}>
      <h2 id="interview-roles-title" className={styles.sectionTitle}>Select a Role</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-1">
        {roles.map(({ id, name, topics }) => {
          const Icon = roleIcons[id as keyof typeof roleIcons] ?? Layers;
          const active = id === selectedRole;
          const reviewed = topics.filter((topic) => isUnderstood(topic.id)).length;
          return (
            <button key={id} type="button" aria-pressed={active} aria-controls="interview-topics" disabled={loading}
              onClick={() => onSelect(id)} className={styles.roleButton}>
              <span className={styles.roleIcon}><Icon size={16} aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold wrap-anywhere">{name}</span>
                <span className="block text-xs leading-relaxed text-muted">{reviewed} of {topics.length} understood</span>
              </span>
              {active && <CheckCircle2 size={16} aria-hidden="true" className="hidden text-primary lg:block dark:text-blue-300" />}
            </button>
          );
        })}
      </div>
    </section>
  );
}

function TopicRow({ topic, role, understood, updatingReview, onToggle }: {
  topic: InterviewTopic;
  role: string;
  understood: boolean;
  updatingReview: boolean;
  onToggle: (topicId: string) => void;
}) {
  const ReviewIcon = understood ? CheckCircle2 : Circle;

  return (
    <article className={styles.topicRow}>
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="min-w-0 text-base font-semibold tracking-tight wrap-anywhere">{topic.name}</h3>
          <span className={`${styles.badge} ${understood ? styles.reviewed : styles.pending}`}>
            {understood ? "Understood" : "To review"}
          </span>
        </div>
        <p className={styles.description}>{topic.description}</p>
        <button type="button" aria-pressed={understood} disabled={updatingReview} onClick={() => onToggle(topic.id)} className={styles.reviewAction}>
          <ReviewIcon size={16} aria-hidden="true" className="shrink-0" />
          {understood ? "Mark as not understood" : "Mark as understood"}
        </button>
      </div>
      <div className="flex min-w-0 flex-wrap gap-2">
        <Link to={talentRoutes.training(topic.id, role)} aria-label={`Start AI Mentor training for ${topic.name}`} className={styles.startTraining}>
          <Play size={14} aria-hidden="true" /> Start Training
        </Link>
        {topic.hasQuiz && (
          <Link to={`${talentRoutes.interview}?topic=${encodeURIComponent(topic.id)}`} className={styles.practiceQuiz}>Practice Quiz</Link>
        )}
      </div>
    </article>
  );
}

export type InterviewResult = {
  id: string;
  topicId: string;
  topic: string;
  difficulty: string;
  date: string;
  score: number;
  correct: number;
  incorrect: number;
  feedback: string;
  strengths: string[];
  improvements: string[];
  recommended: string[];
};

type AssessmentSession = {
  id: string;
  topic: string;
  difficulty: string;
  questions: { id: string; prompt: string }[];
};

export type Assessment = {
  results: InterviewResult[];
  start: (topicId: string, difficulty: string) => Promise<AssessmentSession>;
  submit: (sessionId: string, questionId: string, answer: string) => Promise<string>;
  complete: (sessionId: string) => Promise<InterviewResult>;
};

type Props = {
  initialRole: string | null;
  localReviews: string[];
  onLocalReview: (id: string, understood: boolean) => void;
  assessment?: Assessment;
};

export default function InterviewPreparation({ initialRole, localReviews, onLocalReview, assessment }: Props) {
  const navigate = useNavigate();
  const [data, setData] = useState<TalentDashboardData | null>(null);
  const [serverRoles, setServerRoles] = useState<InterviewRole[] | null>(null);
  const [serverReviews, setServerReviews] = useState<string[] | null>(null);
  const [savingTopic, setSavingTopic] = useState("");
  const [statusError, setStatusError] = useState("");
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [role, setRole] = useState<string | null>("junior-devops");
  const [topicId, setTopicId] = useState("");
  const [difficulty, setDifficulty] = useState("Intermediate");
  const [session, setSession] = useState<AssessmentSession | null>(null);
  const [result, setResult] = useState<InterviewResult | null>(null);
  const [questionIndex, setQuestionIndex] = useState(0);
  const [answer, setAnswer] = useState("");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [configuring, setConfiguring] = useState(false);
  const configuration = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    getInterviewTopics(controller.signal).then(({ roles, understoodTopics }) => {
      if (controller.signal.aborted) return;
      const requestedRole = interviewRoleId(initialRole);
      const availableRoles = [...localInterviewRoles, ...roles];
      setRole(availableRoles.find(({ id }) => id === requestedRole)?.id ?? "junior-devops");
      setServerRoles(roles);
      setServerReviews(understoodTopics);
    }).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 404) {
        setServerRoles([]);
        setRole(localInterviewRoles.find(({ id }) => id === interviewRoleId(initialRole))?.id ?? "junior-devops");
        return;
      }
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(authErrorMessage(err));
    });
    getTalentDashboard(controller.signal).then((dashboard) => {
      if (!controller.signal.aborted) setData(dashboard);
    }).catch(() => {
      // Quiz stats are supplemental to the role checklist.
    });
    return () => controller.abort();
  }, [initialRole, retry, navigate]);

  function canSyncTopic(id: string) {
    return serverRoles?.some(({ topics }) => topics.some((topic) => topic.id === id)) ?? false;
  }

  function isUnderstood(id: string) {
    const reviews = canSyncTopic(id) ? serverReviews ?? [] : localReviews;
    return reviews.includes(id);
  }

  async function toggleUnderstood(id: string) {
    if (savingTopic) return;
    setSavingTopic(id);
    setStatusError("");
    try {
      const next = !isUnderstood(id);
      if (!canSyncTopic(id)) {
        onLocalReview(id, next);
        return;
      }
      const { understood } = await setTopicUnderstood(id, next);
      setServerReviews((current) => understood ? [...(current ?? []), id] : current?.filter((topic) => topic !== id) ?? []);
    } catch (err) {
      setStatusError(authErrorMessage(err));
    } finally {
      setSavingTopic("");
    }
  }

  const roles = localInterviewRoles.map((localRole) => {
    const serverRole = serverRoles?.find(({ id }) => id === localRole.id);
    return serverRole?.topics.length ? serverRole : localRole;
  });
  const extraRoles = serverRoles?.filter(({ id }) => !localInterviewRoles.some((localRole) => localRole.id === id)) ?? [];
  roles.push(...extraRoles);
  const selectedRole = roles.find(({ id }) => id === role);
  const topics = selectedRole?.topics ?? [];
  const selectedTopic = topics.find(({ id }) => id === topicId)?.id ?? topics[0]?.id ?? "";
  const overallProgress = data?.preparation.overallProgress;
  const question = session?.questions[questionIndex];

  function chooseRole(id: string) {
    setRole(id === role ? null : id);
    setTopicId("");
    setError("");
  }

  function retryTopics() {
    setLoadError("");
    setRetry((value) => value + 1);
  }

  function openConfiguration() {
    setError("");
    if (!selectedTopic) {
      setError("Choose a role with a practice topic to configure an interview.");
      return;
    }
    setConfiguring(true);
    configuration.current?.showModal();
  }

  async function startInterview(id = selectedTopic, level = difficulty) {
    if (!assessment) {
      setError("Interview assessment is unavailable.");
      return;
    }
    if (!id) return;
    setBusy(true);
    setError("");
    try {
      const nextSession = await assessment.start(id, level);
      if (!nextSession.questions.length) throw new Error("This interview has no questions.");
      configuration.current?.close();
      setConfiguring(false);
      setSession(nextSession);
      setResult(null);
      setQuestionIndex(0);
      setAnswer("");
      setFeedback(null);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function submitAnswer() {
    if (!assessment || !session || !question || !answer.trim()) return;
    setBusy(true);
    setError("");
    try {
      setFeedback(await assessment.submit(session.id, question.id, answer.trim()));
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  async function endInterview() {
    if (!assessment || !session) return;
    setBusy(true);
    setError("");
    try {
      setResult(await assessment.complete(session.id));
      setSession(null);
    } catch (err) {
      setError(authErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }

  function nextQuestion() {
    if (!session || feedback === null) return;
    if (questionIndex + 1 === session.questions.length) {
      void endInterview();
      return;
    }
    setQuestionIndex(questionIndex + 1);
    setAnswer("");
    setFeedback(null);
  }

  if (result) return (
    <main className="flex min-w-0 flex-col gap-6 px-6 py-8" tabIndex={-1}>
      <div className="flex items-center justify-between gap-4">
        <div><span className="rounded-md bg-primary-tint px-2 font-mono text-xs font-medium text-on-primary-tint py-1">{result.topic} · {result.difficulty}</span><h1 className="mt-2 text-headline">Session Results</h1></div>
        <div className="flex gap-2">
          <button type="button" className={secondaryFormAction} onClick={() => { setResult(null); setError(""); }}>Back to Preparation</button>
          <button type="button" className={primaryFormAction} onClick={() => startInterview(result.topicId, result.difficulty)} disabled={busy}>Try Again</button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="grid grid-cols-3 gap-4">
        {[["Overall score", `${result.score}%`], ["Correct answers", result.correct], ["Incorrect answers", result.incorrect]].map(([label, value]) => (
          <div key={label} className="rounded-md border border-line bg-panel p-6 flex flex-col gap-1">
            <span className="text-xs font-medium tracking-[0.1px] text-muted">{label}</span>
            <span className={`text-3xl font-bold tabular-nums ${label === "Overall score" ? "text-success" : ""}`}>{value}</span>
          </div>
        ))}
      </div>
      <section className="rounded-md border border-line bg-panel p-6 flex flex-col gap-4">
        <h2 className="flex items-center gap-1 text-title"><Sparkles size={16} className="text-accent" /> AI-generated feedback</h2>
        <p className="text-sm text-muted">{result.feedback}</p>
        <div className="grid grid-cols-2 gap-4 border-t border-line pt-2">
          <div><h3 className="text-xs font-medium tracking-[0.1px]">Strengths</h3><ul className="mt-1 space-y-1 text-[13px]/[18px] text-muted">{result.strengths.map((item) => <li className="flex items-start gap-1" key={item}><Check size={16} className="shrink-0 text-success" />{item}</li>)}</ul></div>
          <div><h3 className="text-xs font-medium tracking-[0.1px]">Areas for improvement</h3><ul className="mt-1 space-y-1 text-[13px]/[18px] text-muted">{result.improvements.map((item) => <li className="flex items-start gap-1" key={item}><ArrowUpRight size={16} className="shrink-0 text-warning" />{item}</li>)}</ul></div>
        </div>
        <div className="border-t border-line pt-2"><h3 className="text-xs font-medium tracking-[0.1px]">Recommended topics</h3>
          <div className="mt-1 flex flex-wrap gap-1">{result.recommended.map((item) => <span key={item} className="rounded-md bg-accent-tint px-2 py-1 font-mono text-xs text-on-accent-tint">{item}</span>)}</div>
        </div>
      </section>
    </main>
  );

  if (session && question) return (
    <main className="flex min-w-0 flex-col gap-6 px-6 py-8" tabIndex={-1}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2"><span className="rounded-md bg-primary-tint px-2 font-mono text-xs font-medium text-on-primary-tint py-1">{session.topic} · {session.difficulty}</span><span className="font-mono text-xs text-muted">{questionIndex + 1}/{session.questions.length}</span></div>
        <button type="button" className={formAction + " text-error hover:bg-error-tint/50"} onClick={endInterview} disabled={busy}>End Interview</button>
      </div>
      <section className="rounded-md border border-line bg-panel flex flex-col gap-6 p-8">
        <div className="flex flex-col gap-2"><p className="text-xs font-medium tracking-[0.1px] text-muted">Current question</p><h1 className="text-subhead">{question.prompt}</h1></div>
        <label className="flex flex-col gap-1"><span className="text-xs font-medium tracking-[0.1px]">Your answer</span><textarea rows={6} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Explain your answer..." className="w-full rounded-md border border-outline bg-canvas px-4 py-2 text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 font-mono text-[13px]/[18px]" readOnly={feedback !== null} /></label>
        {feedback !== null && <div role="status" className="flex items-start gap-2 rounded-md bg-accent-tint p-4 text-[13px]/[18px] text-on-accent-tint"><Sparkles size={16} className="shrink-0" />{feedback || "Answer recorded."}</div>}
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <div className="flex justify-between gap-2 border-t border-line pt-2">
          <button type="button" className={secondaryFormAction} disabled={busy || !answer.trim() || feedback !== null} onClick={submitAnswer}>Submit Answer</button>
          <button type="button" className={primaryFormAction} disabled={busy || feedback === null} onClick={nextQuestion}>Next Question <ArrowRight size={16} /></button>
        </div>
      </section>
    </main>
  );

  return (
    <main className={`${talentFrame} flex min-w-0 flex-col gap-6 bg-canvas py-6 text-ink sm:py-8`} tabIndex={-1}>
      <header className={`${styles.hero} flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6`}>
        <div className="min-w-0 space-y-1">
          <h1 className="text-headline">Interview Preparation</h1>
          <p className={styles.description}>Choose a role, review its topics, and practice for your next technical interview.</p>
        </div>
        <div className={`${styles.progressPanel} shrink-0`}>
          <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-2">
            <span className="text-xs font-medium text-muted">Practice quiz progress</span>
            <span className="text-lg font-semibold text-on-primary-tint tabular-nums dark:text-blue-200">
              {overallProgress === undefined ? "—" : `${overallProgress}%`}
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-track" role="progressbar" aria-label="Practice quiz progress"
            aria-valuemin={0} aria-valuemax={100} aria-valuenow={overallProgress}>
            <div className={`h-full rounded-full ${overallProgress === 100 ? "bg-success" : "bg-primary dark:bg-blue-400"}`}
              style={{ width: `${overallProgress ?? 0}%` }} />
          </div>
        </div>
      </header>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(14rem,17rem)_minmax(0,1fr)] lg:gap-6">
        <RoleSelector roles={roles} selectedRole={role} loading={serverRoles === null} isUnderstood={isUnderstood} onSelect={chooseRole} />

        <section id="interview-topics" aria-labelledby="interview-topics-title" className={`${styles.panel} min-w-0 divide-y divide-line`}>
          <header className="flex flex-wrap items-center gap-2 px-4 py-3 sm:px-5">
            <h2 id="interview-topics-title" className={styles.sectionTitle}>Topics</h2>
            {selectedRole && <span className={`${styles.badge} ${styles.pending}`}>{selectedRole.name}</span>}
          </header>
          {loadError && (
            <div role="alert" className="flex flex-wrap items-center gap-3 p-4 text-sm text-error">
              {loadError}
              <button type="button" className={secondaryFormAction + " text-ink"} onClick={retryTopics}>Try again</button>
            </div>
          )}
          {!loadError && serverRoles === null && <p role="status" className={`p-4 ${styles.description}`}>Loading topics…</p>}
          {!loadError && serverRoles !== null && (
            role && topics.length > 0 ? (
              <div className="divide-y divide-line">
                {topics.map((topic) => (
                  <TopicRow key={topic.id} topic={topic} role={role} understood={isUnderstood(topic.id)}
                    updatingReview={Boolean(savingTopic)} onToggle={toggleUnderstood} />
                ))}
              </div>
            ) : (
              <p className={`p-4 ${styles.description}`}>
                {role ? "No topics are available for this role." : "Select a role to view its topics."}
              </p>
            )
          )}
          {serverRoles !== null && topics.some(({ id }) => !canSyncTopic(id)) && (
            <p className="px-4 py-3 text-xs text-muted sm:px-5">Reviewed topics are saved on this device.</p>
          )}
          {statusError && <p role="alert" className="p-4 text-sm text-error">{statusError}</p>}
        </section>
      </div>

      {assessment && (
        <div className="flex flex-col items-end gap-2">
          <button type="button" className={primaryFormAction} onClick={openConfiguration}>
            <Play size={16} aria-hidden="true" /> Start Interview
          </button>
          {error && !configuring && <p role="alert" className="text-sm text-error">{error}</p>}
        </div>
      )}

      <dialog ref={configuration} className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl border border-outline bg-panel p-5 text-ink backdrop:bg-slate-900/60 sm:p-6" aria-labelledby="interview-configuration" onClose={() => { setConfiguring(false); setError(""); }}>
        <h2 id="interview-configuration" className="mb-4 text-title">Configure interview</h2>
        <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void startInterview(); }}>
          <label className={compactFormLabel}>Topic
            <select className={canvasField} value={selectedTopic} onChange={(event) => setTopicId(event.target.value)}>{topics.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}</select>
          </label>
          <label className={compactFormLabel}>Difficulty
            <select className={canvasField} value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>{["Beginner", "Intermediate", "Advanced"].map((value) => <option key={value}>{value}</option>)}</select>
          </label>
          {error && configuring && <p role="alert" className="text-[13px]/[18px] text-error">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className={secondaryFormAction} onClick={() => configuration.current?.close()} disabled={busy}>Cancel</button>
            <button type="submit" className={primaryFormAction} disabled={busy || !selectedTopic}>Start Interview</button>
          </div>
        </form>
      </dialog>

      <section className={`${styles.panel} space-y-2 p-4 sm:p-5`}>
        <h2 className={styles.sectionTitle}>Previous interview results</h2>
        {assessment?.results.length ? <div className="divide-y divide-line">
          {assessment.results.map((entry) => <div className="flex items-center justify-between gap-4 py-2" key={entry.id}>
            <div><p className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">{entry.topic} · {entry.difficulty}</p><p className="text-[13px]/[18px] text-muted">{entry.correct + entry.incorrect} questions · {entry.date}</p></div>
            <div className="flex items-center gap-4"><span className={`rounded-full px-2 py-1 font-mono text-xs ${entry.score >= 85 ? "bg-success-tint text-on-success-tint" : "bg-primary-tint text-on-primary-tint"}`}>{entry.score}%</span>
              <button type="button" className="cursor-pointer text-sm font-medium text-primary hover:underline" onClick={() => { setError(""); setResult(entry); }}>View</button>
            </div>
          </div>)}
        </div> : <p className={styles.description}>Structured interview assessments and results are planned.</p>}
      </section>
    </main>
  );
}
