import { Link, useNavigate, type NavigateFunction } from "react-router";
import { Sparkles } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { card, primaryButton, secondaryButton, textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, requestErrorMessage } from "../../services/apiClient";
import { getPracticeQuestions, submitPractice, type PracticeQuestions, type PracticeResult } from "../../services/interviewApi";

const formPanel = `${card} space-y-5 p-5 sm:p-6`;

function errorMessage(error: unknown, navigate: NavigateFunction) {
  if (error instanceof ApiRequestError && error.status === 401) navigate("/sign-in", { replace: true });
  return requestErrorMessage(error);
}

export default function LegacyPracticeQuiz({ topicId }: { topicId: string }) {
  const navigate = useNavigate();
  const [state, setState] = useState<{ data: PracticeQuestions } | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    getPracticeQuestions(topicId, controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ error: errorMessage(error, navigate) });
    });
    return () => controller.abort();
  }, [topicId, attempt, navigate]);

  function retryQuestions() {
    setState(null);
    setAttempt((value) => value + 1);
  }

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-8" tabIndex={-1}>
      <h1 className="text-headline">Interview preparation</h1>
      {state === null && <p role="status" className="text-muted">Loading…</p>}
      {state && "error" in state && (
        <div className={formPanel}>
          <p role="alert">{state.error}</p>
          <button type="button" className={secondaryButton} onClick={retryQuestions}>Try again</button>
        </div>
      )}
      {state && "data" in state && <PracticeForm topicId={topicId} practice={state.data} />}
    </main>
  );
}

function PracticeForm({ topicId, practice }: { topicId: string; practice: PracticeQuestions }) {
  const navigate = useNavigate();
  const [result, setResult] = useState<PracticeResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const attempt = useRef<{ key: string; signature: string } | null>(null);

  async function grade(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const answers = practice.questions.map((_, index) => Number(fields.get(`question-${index}`)));
    const signature = answers.join(",");
    if (attempt.current?.signature !== signature) attempt.current = { key: crypto.randomUUID(), signature };
    setSubmitting(true);
    setError("");
    try {
      setResult(await submitPractice(topicId, attempt.current.key, answers));
    } catch (error) {
      setError(errorMessage(error, navigate));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={formPanel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-title">{practice.name} · Legacy Practice Check</h2>
        <div className="flex flex-wrap items-center gap-3">
          <Link to={talentRoutes.training(topicId)} className={`${textLink} inline-flex items-center gap-1 text-sm`}>
            <Sparkles size={14} aria-hidden="true" /> Open AI Mentor
          </Link>
          <Link to={talentRoutes.interview} className={`${textLink} text-sm`}>All topics</Link>
        </div>
      </div>
      <p className="rounded-md border border-line bg-inset/60 px-3 py-2 text-xs text-muted">
        This legacy quiz uses a fixed set of multiple-choice questions and is kept for existing topic records. For guided study and interactive interview Q&amp;A, use AI Mentor.
      </p>
      {result ? (
        <div className="space-y-4">
          <p role="status" className="text-subhead">{result.score}% · {result.review.filter(({ correct }) => correct).length} of {result.review.length} correct</p>
          <ul className="space-y-3">
            {result.review.map(({ correct, answer, explanation }, index) => (
              <li key={practice.questions[index].prompt} className="rounded-md border border-line p-4 text-sm">
                <p className="font-semibold">{practice.questions[index].prompt}</p>
                <p className="mt-1 font-medium">{correct ? "Correct" : `Correct answer: ${practice.questions[index].choices[answer]}`}</p>
                <p className="mt-1 text-muted">{explanation}</p>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-3">
            <Link to={talentRoutes.dashboard} className={primaryButton}>View dashboard</Link>
            <button type="button" className={secondaryButton} onClick={() => { attempt.current = null; setResult(null); }}>Try again</button>
          </div>
        </div>
      ) : (
        <form onSubmit={grade} className="space-y-5">
          {practice.questions.map(({ prompt, choices }, index) => (
            <fieldset key={prompt} className="space-y-2" disabled={submitting}>
              <legend className="mb-2 text-sm font-medium">{prompt}</legend>
              {choices.map((choice, answer) => (
                <label key={choice} className="flex cursor-pointer items-center gap-3 rounded-md border border-line px-4 py-3 text-sm has-checked:border-primary">
                  <input type="radio" name={`question-${index}`} value={answer} className="accent-primary" required />{choice}
                </label>
              ))}
            </fieldset>
          ))}
          {error && <p role="alert" className="text-sm text-error">{error}</p>}
          <button type="submit" className={primaryButton} disabled={submitting}>{submitting ? "Submitting…" : "Submit answers"}</button>
        </form>
      )}
    </div>
  );
}
