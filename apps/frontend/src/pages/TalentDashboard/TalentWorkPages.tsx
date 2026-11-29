import { ArrowRight } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, ReactNode } from "react";
import { card, field, primaryButton, secondaryButton, textLink } from "../../assets/components/ui";
import { talentRoutes } from "../../layouts/talentNavigation";
import { ApiRequestError, authErrorMessage, getPracticeQuestions, getTalentDashboard, getTalentProfile, saveTalentProfile, submitPractice } from "../../services/api";
import type { PracticeQuestions, PracticeResult, TalentProfileData } from "../../services/api";

const formPanel = `${card} space-y-5 p-5 sm:p-6`;

function errorMessage(error: unknown) {
  if (error instanceof ApiRequestError && error.status === 401) window.location.replace("/sign-in");
  return authErrorMessage(error);
}

function TalentResource<T>({ load, title, children }: {
  load: (signal: AbortSignal) => Promise<T>;
  title: string;
  children: (data: T) => ReactNode;
}) {
  const [state, setState] = useState<{ data: T } | { error: string } | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then((data) => {
      if (!controller.signal.aborted) setState({ data });
    }).catch((error: unknown) => {
      if (!controller.signal.aborted) setState({ error: errorMessage(error) });
    });
    return () => controller.abort();
  }, [load, attempt]);

  return (
    <main className="mx-auto w-full max-w-4xl space-y-6 px-4 py-6 sm:px-8 sm:py-8" tabIndex={-1}>
      <h1 className="text-headline">{title}</h1>
      {state === null ? <p role="status" className="text-muted">Loading…</p> : "error" in state ? (
        <div className={formPanel}>
          <p role="alert">{state.error}</p>
          <button type="button" className={secondaryButton} onClick={() => {
            setState(null);
            setAttempt((value) => value + 1);
          }}>Try again</button>
        </div>
      ) : children(state.data)}
    </main>
  );
}

const careerPaths = [["FRONTEND", "Frontend"], ["BACKEND", "Backend"], ["FULLSTACK", "Full-Stack"], ["DEVOPS", "DevOps"], ["SECURITY", "Security"], ["AI", "Machine learning"]];

function ProfileForm({ profile, onSaved }: { profile: TalentProfileData; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const text = (name: string) => String(values.get(name) ?? "").trim();
    setSaving(true);
    setError("");
    try {
      await saveTalentProfile({
        firstName: text("firstName"), lastName: text("lastName"), careerPath: text("careerPath") || null,
        skills: text("skills").split(",").map((skill) => skill.trim()).filter(Boolean), education: text("education"), bio: text("bio"),
      });
      onSaved();
    } catch (error) {
      setError(errorMessage(error));
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className={formPanel}>
      <fieldset disabled={saving} className="grid gap-5 sm:grid-cols-2">
        <label className="grid gap-2 text-sm font-medium">First name<input className={field} name="firstName" autoComplete="given-name" defaultValue={profile.firstName} maxLength={100} required /></label>
        <label className="grid gap-2 text-sm font-medium">Last name<input className={field} name="lastName" autoComplete="family-name" defaultValue={profile.lastName} maxLength={100} required /></label>
        <label className="grid gap-2 text-sm font-medium">Career path<select className={field} name="careerPath" defaultValue={profile.careerPath ?? ""}>
          <option value="">Choose a career path</option>
          {careerPaths.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
        </select></label>
        <label className="grid gap-2 text-sm font-medium">Education<input className={field} name="education" defaultValue={profile.education ?? ""} maxLength={300} /></label>
        <label className="grid gap-2 text-sm font-medium sm:col-span-2">Technical skills<input className={field} name="skills" defaultValue={profile.skills.join(", ")} aria-describedby="skills-hint" />
          <span id="skills-hint" className="text-xs font-normal text-muted">Separate skills with commas.</span>
        </label>
        <label className="grid gap-2 text-sm font-medium sm:col-span-2">Biography<textarea className={field} name="bio" defaultValue={profile.bio ?? ""} rows={4} maxLength={1500} /></label>
      </fieldset>
      {error && <p role="alert" className="text-sm text-error">{error}</p>}
      <button type="submit" className={primaryButton} disabled={saving}>{saving ? "Saving…" : "Save profile"}</button>
    </form>
  );
}

export function TalentProfile({ onSaved }: { onSaved: () => void }) {
  return <TalentResource title="Your profile" load={getTalentProfile}>{(profile) => <ProfileForm profile={profile} onSaved={onSaved} />}</TalentResource>;
}

function PracticeForm({ topicId, practice }: { topicId: string; practice: PracticeQuestions }) {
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
      setError(errorMessage(error));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className={formPanel}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-title">{practice.name}</h2>
        <a href={talentRoutes.interview} className={`${textLink} text-sm`}>All topics</a>
      </div>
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
            <a href={talentRoutes.dashboard} className={primaryButton}>View dashboard</a>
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

function PracticeTopic({ topicId }: { topicId: string }) {
  const load = useCallback((signal: AbortSignal) => getPracticeQuestions(topicId, signal), [topicId]);
  return <TalentResource title="Interview preparation" load={load}>{(practice) => <PracticeForm topicId={topicId} practice={practice} />}</TalentResource>;
}

export function TalentInterview({ topicId }: { topicId: string | null }) {
  if (topicId) return <PracticeTopic topicId={topicId} />;

  return (
    <TalentResource title="Interview preparation" load={getTalentDashboard}>
      {({ topics }) => (
        <ul className={`${card} divide-y divide-line`}>
          {topics.map(({ id, name, description, progress }) => (
            <li key={id}>
              <a href={`${talentRoutes.interview}?topic=${encodeURIComponent(id)}`} className="flex min-w-0 items-center justify-between gap-3 p-4 hover:bg-inset sm:px-6">
                <div><h2 className="font-semibold">{name}</h2><p className="mt-1 text-sm text-muted">{description}</p></div>
                <span className="flex shrink-0 items-center gap-3 font-mono text-xs">{progress}% <ArrowRight size={16} aria-hidden="true" /></span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </TalentResource>
  );
}
