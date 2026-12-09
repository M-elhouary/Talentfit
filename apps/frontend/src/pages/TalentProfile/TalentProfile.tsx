import { Pencil, Upload, UserRound } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { ApiRequestError, authErrorMessage, getTalentProfile, saveTalentProfile, type TalentProfileData } from "../../services/api";

const careerPaths = [
  ["FULLSTACK", "Full stack"], ["BACKEND", "Backend"], ["FRONTEND", "Frontend"],
  ["SECURITY", "Security"], ["DEVOPS", "DevOps"], ["AI", "AI and machine learning"],
];

type ProfileDisplay = {
  photo?: string;
  title?: string;
  location?: string;
  experience?: string;
  github?: string;
  linkedin?: string;
  portfolio?: string;
};

export default function TalentProfile({ initialProfile, display }: { initialProfile?: TalentProfileData; display?: ProfileDisplay }) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(initialProfile ?? null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saved, setSaved] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (initialProfile) return;
    const controller = new AbortController();
    getTalentProfile(controller.signal).then((result) => {
      if (!controller.signal.aborted) setProfile(result);
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return;
      if (error instanceof ApiRequestError && error.status === 401) navigate("/sign-in", { replace: true });
      else setLoadError(authErrorMessage(error));
    });
    return () => controller.abort();
  }, [attempt, initialProfile, navigate]);

  function setEditMode(next: boolean) {
    setSaveError("");
    setSaved(false);
    setEditing(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !editing || saving) return;
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const skills = text("skills").split(",").map((skill) => skill.trim()).filter(Boolean);
    if (skills.length > 20 || skills.some((skill) => skill.length > 60)) {
      setSaveError("Enter up to 20 skills, with at most 60 characters per skill.");
      return;
    }
    setSaving(true);
    setSaveError("");
    try {
      setProfile(await saveTalentProfile({
        firstName: text("firstName"), lastName: text("lastName"), careerPath: text("careerPath") || null,
        skills, education: text("education"), bio: text("bio"),
      }));
      setEditing(false);
      setSaved(true);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) navigate("/sign-in", { replace: true });
      else setSaveError(`${authErrorMessage(error)} Your unsaved edits have been preserved.`);
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="flex min-w-0 flex-col px-6 py-8 gap-8" tabIndex={-1}>
      {saveError && <p role="alert" className="rounded-md border border-error/30 bg-error-tint px-4 py-2 text-[13px]/[18px] text-on-error-tint">{saveError}</p>}
      {saved && <p role="status" className="rounded-md bg-success-tint px-4 py-2 text-[13px]/[18px] text-on-success-tint">Profile changes saved.</p>}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div><h1 className="text-headline">Talent Profile</h1><p className="text-sm text-muted">Manage the details hiring teams see when you connect.</p></div>
        {profile && (editing ? <div className="flex gap-2">
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 text-muted hover:bg-inset" onClick={() => setEditMode(false)} disabled={saving}>Cancel</button>
          <button type="submit" form="talent-profile-form" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90" disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
        </div> : <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" onClick={() => setEditMode(true)}><Pencil size={16} /> Edit Profile</button>)}
      </div>
      {loadError ? <div role="alert" className="flex items-center justify-between gap-4 rounded-md bg-error-tint p-4 text-on-error-tint">
        {loadError}<button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-error/40" onClick={() => { setLoadError(""); setAttempt(attempt + 1); }}>Retry</button>
      </div> : !profile ? <p role="status" className="text-sm text-muted">Loading profile…</p> : (
        <form id="talent-profile-form" key={String(editing)} onSubmit={save} className="flex flex-col gap-8">
          <fieldset disabled={saving} className="rounded-md border border-line bg-panel p-6 flex min-w-0 flex-col gap-6">
            <h2 className="text-title">Personal Information</h2>
            <div className="flex items-center gap-4">
              {display?.photo ? <img src={display.photo} alt="" className="size-16 rounded-full border border-outline object-cover" /> : (
                <span className="grid size-16 place-items-center rounded-full border border-outline bg-inset text-muted"><UserRound size={28} /></span>
              )}
              <div className="flex flex-col gap-1"><p className="text-[15px]/[22px] font-semibold tracking-[-0.1px]">Profile picture</p><p className="text-[13px]/[18px] text-muted">JPG or PNG, square aspect ratio recommended.</p>
                {editing && <p className="text-[13px]/[18px] text-muted">Avatar upload is unavailable.</p>}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              {editing ? <>
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">First name<input name="firstName" defaultValue={profile.firstName} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" maxLength={100} required /></label>
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Last name<input name="lastName" defaultValue={profile.lastName} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" maxLength={100} required /></label>
              </> : <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Full name<input readOnly value={[profile.firstName, profile.lastName].filter(Boolean).join(" ")} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" /></label>}
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Professional title<input disabled value={display?.title ?? ""} placeholder="Unavailable" className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" /></label>
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px] sm:col-span-2">Location<input disabled value={display?.location ?? ""} placeholder="Unavailable" className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" /></label>
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px] sm:col-span-2">Short biography<textarea name="bio" rows={3} maxLength={1500} defaultValue={profile.bio ?? ""} readOnly={!editing} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" /></label>
            </div>
          </fieldset>
          <fieldset disabled={saving} className="rounded-md border border-line bg-panel p-6 flex min-w-0 flex-col gap-6">
            <h2 className="text-title">Professional Information</h2>
            <div className="flex flex-col gap-4">
              {editing ? <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Technical skills<input name="skills" className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" defaultValue={profile.skills.join(", ")} placeholder="Separate skills with commas" /></label> : (
                <div className="flex flex-col gap-1"><p className="text-xs font-medium tracking-[0.1px]">Technical skills</p>
                  <div className="flex flex-wrap gap-1">{profile.skills.length ? profile.skills.map((skill) => <span key={skill} className="rounded-md border border-line bg-inset px-2 py-1 font-mono text-xs dark:bg-track">{skill}</span>) : <span className="text-[13px]/[18px] text-muted">No skills added</span>}</div>
                </div>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Experience<input disabled value={display?.experience ?? ""} placeholder="Unavailable" className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" /></label>
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Education<input name="education" maxLength={300} defaultValue={profile.education ?? ""} readOnly={!editing} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" /></label>
                {([["GitHub URL", display?.github], ["LinkedIn URL", display?.linkedin], ["Portfolio URL", display?.portfolio]] as const).map(([label, value]) => (
                  <label key={label} className={`flex flex-col gap-1 text-xs font-medium tracking-[0.1px] ${label === "Portfolio URL" ? "sm:col-span-2" : ""}`}>
                    {label}<input type="url" disabled value={value ?? ""} placeholder={label === "Portfolio URL" ? "https://yourportfolio.dev" : "Unavailable"} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel read-only:bg-inset read-only:text-muted disabled:bg-inset disabled:text-muted" />
                  </label>
                ))}
                {editing && <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Career path
                  <select name="careerPath" defaultValue={profile.careerPath ?? ""} className="w-full rounded-md border border-outline px-4 py-2 text-sm text-ink placeholder:text-muted/60 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 bg-panel"><option value="">Choose a career path</option>{careerPaths.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                </label>}
              </div>
              <div className="flex flex-col gap-1 pt-2">
                <p className="text-xs font-medium tracking-[0.1px]">Resume upload</p>
                <button type="button" disabled title="Resume upload is unavailable" aria-describedby={editing ? "resume-status" : undefined} className="flex flex-col items-center gap-1 rounded-md border border-dashed border-outline bg-inset p-6 text-sm dark:bg-track">
                  <Upload size={20} className="text-muted" /> Drop your PDF resume here, or click to browse
                  <span className="text-[13px]/[18px] text-muted">PDF up to 5 MB</span>
                </button>
                {editing && <p id="resume-status" className="text-[13px]/[18px] text-muted">Resume upload is unavailable.</p>}
              </div>
            </div>
          </fieldset>
        </form>
      )}
    </main>
  );
}
