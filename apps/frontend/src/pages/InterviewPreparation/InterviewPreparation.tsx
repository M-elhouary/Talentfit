import { Link, useNavigate } from "react-router";
import { ArrowRight, ArrowUpRight, Check, Database, Layers, PanelsTopLeft, Play, Server, Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getTalentDashboard } from "../../services/api";
import type { TalentDashboardData } from "../../services/api";

const roles = [
  { name: "DevOps", Icon: Server, topics: [] },
  { name: "Backend", Icon: Database, topics: ["sql", "data-structures", "algorithms"] },
  { name: "Frontend", Icon: PanelsTopLeft, topics: ["javascript", "react"] },
  { name: "Full-Stack", Icon: Layers, topics: ["javascript", "react", "sql", "data-structures", "algorithms"] },
];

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
  understoodTopics: string[];
  onToggleUnderstood: (id: string) => void;
  assessment?: Assessment;
  previewData?: TalentDashboardData;
  previewTopicsByRole?: Record<string, string[]>;
};

export default function InterviewPreparation({ initialRole, understoodTopics, onToggleUnderstood, assessment, previewData, previewTopicsByRole }: Props) {
  const navigate = useNavigate();
  const [data, setData] = useState(previewData ?? null);
  const [loadError, setLoadError] = useState("");
  const [retry, setRetry] = useState(0);
  const [role, setRole] = useState(() => roles.some(({ name }) => name === initialRole) ? initialRole : "DevOps");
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
    if (previewData) return;
    const controller = new AbortController();
    getTalentDashboard(controller.signal).then(setData).catch((err: unknown) => {
      if (controller.signal.aborted) return;
      if (err instanceof ApiRequestError && err.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(authErrorMessage(err));
    });
    return () => controller.abort();
  }, [previewData, retry, navigate]);

  function topicsForRole(roleName: string | null) {
    if (!roleName) return [];
    const ids = previewTopicsByRole?.[roleName] ?? roles.find(({ name }) => name === roleName)?.topics ?? [];
    return data?.topics.filter(({ id }) => ids.includes(id)) ?? [];
  }

  function isUnderstood(id: string) {
    return understoodTopics.includes(id);
  }

  const topics = topicsForRole(role);
  const selectedTopic = topics.find(({ id }) => id === topicId)?.id ?? topics[0]?.id ?? "";
  const overallProgress = data?.preparation.overallProgress;
  const question = session?.questions[questionIndex];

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
    <main className="stitch-page" tabIndex={-1}>
      <div className="flex items-center justify-between gap-4">
        <div><span className="stitch-step py-1">{result.topic} · {result.difficulty}</span><h1 className="mt-2 text-stitch-heading">Session Results</h1></div>
        <div className="flex gap-2">
          <button type="button" className="stitch-button stitch-secondary" onClick={() => { setResult(null); setError(""); }}>Back to Preparation</button>
          <button type="button" className="stitch-button stitch-primary" onClick={() => startInterview(result.topicId, result.difficulty)} disabled={busy}>Try Again</button>
        </div>
      </div>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <div className="grid grid-cols-3 gap-4">
        {[["Overall score", `${result.score}%`], ["Correct answers", result.correct], ["Incorrect answers", result.incorrect]].map(([label, value]) => (
          <div key={label} className="stitch-card flex flex-col gap-1">
            <span className="text-stitch-label text-muted">{label}</span>
            <span className={`text-3xl font-bold tabular-nums ${label === "Overall score" ? "text-success" : ""}`}>{value}</span>
          </div>
        ))}
      </div>
      <section className="stitch-card flex flex-col gap-4">
        <h2 className="flex items-center gap-1 text-stitch-title"><Sparkles size={16} className="text-accent" /> AI-generated feedback</h2>
        <p className="text-sm text-muted">{result.feedback}</p>
        <div className="grid grid-cols-2 gap-4 border-t border-line pt-2">
          <div><h3 className="text-stitch-label">Strengths</h3><ul className="mt-1 space-y-1 text-stitch-small text-muted">{result.strengths.map((item) => <li className="flex items-start gap-1" key={item}><Check size={16} className="shrink-0 text-success" />{item}</li>)}</ul></div>
          <div><h3 className="text-stitch-label">Areas for improvement</h3><ul className="mt-1 space-y-1 text-stitch-small text-muted">{result.improvements.map((item) => <li className="flex items-start gap-1" key={item}><ArrowUpRight size={16} className="shrink-0 text-warning" />{item}</li>)}</ul></div>
        </div>
        <div className="border-t border-line pt-2"><h3 className="text-stitch-label">Recommended topics</h3>
          <div className="mt-1 flex flex-wrap gap-1">{result.recommended.map((item) => <span key={item} className="rounded-md bg-accent-tint px-2 py-1 font-mono text-xs text-on-accent-tint">{item}</span>)}</div>
        </div>
      </section>
    </main>
  );

  if (session && question) return (
    <main className="stitch-page" tabIndex={-1}>
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2"><span className="stitch-step py-1">{session.topic} · {session.difficulty}</span><span className="font-mono text-xs text-muted">{questionIndex + 1}/{session.questions.length}</span></div>
        <button type="button" className="stitch-button text-error hover:bg-error-tint/50" onClick={endInterview} disabled={busy}>End Interview</button>
      </div>
      <section className="stitch-card flex flex-col gap-6 p-8">
        <div className="flex flex-col gap-2"><p className="text-stitch-label text-muted">Current question</p><h1 className="text-stitch-subheading">{question.prompt}</h1></div>
        <label className="flex flex-col gap-1"><span className="text-stitch-label">Your answer</span><textarea rows={6} value={answer} onChange={(event) => setAnswer(event.target.value)} placeholder="Explain your answer..." className="stitch-field font-mono text-stitch-small" readOnly={feedback !== null} /></label>
        {feedback !== null && <div role="status" className="flex items-start gap-2 rounded-md bg-accent-tint p-4 text-stitch-small text-on-accent-tint"><Sparkles size={16} className="shrink-0" />{feedback || "Answer recorded."}</div>}
        {error && <p role="alert" className="text-sm text-error">{error}</p>}
        <div className="flex justify-between gap-2 border-t border-line pt-2">
          <button type="button" className="stitch-button stitch-secondary" disabled={busy || !answer.trim() || feedback !== null} onClick={submitAnswer}>Submit Answer</button>
          <button type="button" className="stitch-button stitch-primary" disabled={busy || feedback === null} onClick={nextQuestion}>Next Question <ArrowRight size={16} /></button>
        </div>
      </section>
    </main>
  );

  return (
    <main className="stitch-page gap-8" tabIndex={-1}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-stitch-heading">Interview Preparation</h1><p className="text-sm text-muted">Select your role to reveal tailored topics, mark concepts as understood, or launch a focused training session.</p></div>
        <div className="flex flex-col gap-1 sm:w-50 sm:shrink-0">
          <div className="flex justify-between"><span className="text-stitch-label text-muted">Overall progress</span><span className="font-mono text-xs tabular-nums">{overallProgress === undefined ? "—" : `${overallProgress}%`}</span></div>
          <div className="h-2 overflow-hidden rounded-full bg-inset dark:bg-track" role="progressbar" aria-label="Overall progress" aria-valuenow={overallProgress}>
            <div className="h-full rounded-full bg-success" style={{ width: `${overallProgress ?? 0}%` }} />
          </div>
        </div>
      </div>

      <section className="stitch-card flex flex-col gap-6 p-4 sm:p-6">
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-stitch-title-sm"><span className="stitch-step">Step 1</span> Select a Role</h2>
            <span className="text-stitch-small text-muted">Choose a track to view topics</span>
          </div>
          <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {roles.map(({ name, Icon }) => {
              const available = topicsForRole(name);
              const active = name === role;
              return (
                <button type="button" key={name} aria-pressed={active} onClick={() => { setRole(active ? null : name); setTopicId(""); setError(""); }}
                  className={`flex min-w-0 cursor-pointer flex-col gap-1 rounded-md p-3 text-left sm:p-4 ${active ? "border-2 border-primary bg-primary-tint/60 dark:bg-primary/15" : "border border-line bg-canvas hover:border-primary"}`}>
                  <span className="flex w-full items-center justify-between gap-1">
                    <span className={`flex size-8 items-center justify-center rounded-md ${active ? "bg-primary-tint text-on-primary-tint" : "bg-inset text-muted dark:bg-track"}`}><Icon size={16} /></span>
                    {active && <span className="size-2 rounded-full bg-primary" />}
                  </span>
                  <span className="mt-1 text-stitch-title-sm">{name}</span>
                  <span className="text-stitch-small text-muted">{data ? `${available.length} topics · ${available.filter(({ id }) => isUnderstood(id)).length} understood` : "—"}</span>
                </button>
              );
            })}
          </div>
        </div>
        {role && <div className="flex flex-col gap-2 border-t border-line pt-4">
          <h2 className="flex items-center gap-2 text-stitch-title-sm"><span className="stitch-step">Step 2</span> Topics <span className="rounded-full bg-inset px-2 py-0.5 font-mono text-xs text-muted dark:bg-track">{role}</span></h2>
          {loadError ? <div role="alert" className="flex items-center gap-3 text-sm text-error">{loadError}
            <button type="button" className="stitch-button stitch-secondary text-ink" onClick={() => { setLoadError(""); setRetry(retry + 1); }}>Try again</button>
          </div> : !data ? <p role="status" className="text-sm text-muted">Loading topics…</p> : !topics.length ? <p className="text-sm text-muted">No practice topics are available for this role.</p> : (
            <div className="grid gap-4 lg:grid-cols-2">
              {topics.map((topic) => {
                const understood = isUnderstood(topic.id);
                return <div key={topic.id} className={`flex flex-col justify-between gap-4 rounded-md border p-4 ${understood ? "border-success bg-success-tint/20 dark:bg-success/10" : "border-line bg-canvas"}`}>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-stitch-title-sm">{topic.name}</h3>
                    <span className={`shrink-0 rounded-full px-2 py-0.5 text-stitch-label-sm ${understood ? "bg-success-tint text-on-success-tint" : "bg-inset text-muted dark:bg-track"}`}>{understood ? "Understood" : topic.status === "available" ? "Not started" : topic.status === "completed" ? "Practice completed" : "In progress"}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button type="button" aria-pressed={understood} onClick={() => onToggleUnderstood(topic.id)} className={`stitch-button flex-1 gap-1 px-2 text-stitch-label ${understood ? "border border-success bg-success-tint text-on-success-tint" : "stitch-secondary"}`}>
                      {understood ? "Understood ✓" : <><Check size={14} /> Check as Understand</>}
                    </button>
                    <Link className="stitch-button stitch-primary flex-1 gap-1 px-2 text-stitch-label" to={talentRoutes.training(topic.id, role)}><Play size={14} /> Start Training</Link>
                  </div>
                </div>;
              })}
            </div>
          )}
        </div>}
        <div className="flex flex-col items-end gap-2 border-t border-line pt-2">
          <button type="button" className="stitch-button stitch-primary px-6" onClick={openConfiguration}><Play size={16} /> Start Interview</button>
          {error && !configuring && <p role="alert" className="text-stitch-small text-error">{error}</p>}
        </div>
      </section>

      <dialog ref={configuration} className="stitch-dialog" aria-labelledby="interview-configuration" onClose={() => { setConfiguring(false); setError(""); }}>
        <h2 id="interview-configuration" className="mb-4 text-stitch-title">Configure interview</h2>
        <form className="flex flex-col gap-4" onSubmit={(event) => { event.preventDefault(); void startInterview(); }}>
          <label className="flex flex-col gap-1 text-stitch-label">Topic
            <select className="stitch-field" value={selectedTopic} onChange={(event) => setTopicId(event.target.value)}>{topics.map(({ id, name }) => <option value={id} key={id}>{name}</option>)}</select>
          </label>
          <label className="flex flex-col gap-1 text-stitch-label">Difficulty
            <select className="stitch-field" value={difficulty} onChange={(event) => setDifficulty(event.target.value)}>{["Beginner", "Intermediate", "Advanced"].map((value) => <option key={value}>{value}</option>)}</select>
          </label>
          {error && configuring && <p role="alert" className="text-stitch-small text-error">{error}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" className="stitch-button stitch-secondary" onClick={() => configuration.current?.close()} disabled={busy}>Cancel</button>
            <button type="submit" className="stitch-button stitch-primary" disabled={busy || !selectedTopic}>Start Interview</button>
          </div>
        </form>
      </dialog>

      <section className="stitch-card flex flex-col gap-4">
        <h2 className="text-stitch-title">Previous interview results</h2>
        {assessment?.results.length ? <div className="divide-y divide-line">
          {assessment.results.map((entry) => <div className="flex items-center justify-between gap-4 py-2" key={entry.id}>
            <div><p className="text-stitch-title-sm">{entry.topic} · {entry.difficulty}</p><p className="text-stitch-small text-muted">{entry.correct + entry.incorrect} questions · {entry.date}</p></div>
            <div className="flex items-center gap-4"><span className={`rounded-full px-2 py-1 font-mono text-xs ${entry.score >= 85 ? "bg-success-tint text-on-success-tint" : "bg-primary-tint text-on-primary-tint"}`}>{entry.score}%</span>
              <button type="button" className="cursor-pointer text-sm font-medium text-primary hover:underline" onClick={() => { setError(""); setResult(entry); }}>View</button>
            </div>
          </div>)}
        </div> : <p className="text-stitch-small text-muted">Interview history is unavailable.</p>}
      </section>
    </main>
  );
}
