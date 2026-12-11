import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { card, field, secondaryButton, textLink } from "../../assets/components/ui";
import {
  ApiRequestError, authErrorMessage, getTalentProfile, hasTalentResume, saveTalentProfile,
  talentResumeUrl, updateTalentProfileMedia, type TalentProfileData,
} from "../../services/api";
import { availabilityOptions, parseAvailability } from "./availability";

const careerPaths = [
  ["FULLSTACK", "Full stack"], ["BACKEND", "Backend"], ["FRONTEND", "Frontend"],
  ["SECURITY", "Security"], ["DEVOPS", "DevOps"], ["AI", "AI and machine learning"],
];

const profileField = field + " disabled:bg-inset disabled:text-muted";
const profileLinks = [["github", "GitHub URL"], ["linkedin", "LinkedIn URL"], ["portfolio", "Portfolio URL"]] as const;

function ChooseFile({ label, accept, hintId, disabled, onSelect }: {
  label: string;
  accept: string;
  hintId: string;
  disabled?: boolean;
  onSelect: (file: File) => void;
}) {
  const input = useRef<HTMLInputElement>(null);

  return (
    <>
      <button type="button" disabled={disabled} aria-describedby={hintId} onClick={() => input.current?.click()}
        className="w-fit rounded-md bg-primary px-3 py-1.5 text-xs font-medium text-white enabled:cursor-pointer enabled:hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60">
        {label}
      </button>
      <input ref={input} type="file" accept={accept} disabled={disabled} hidden onChange={(event) => {
        const file = event.currentTarget.files?.[0];
        event.currentTarget.value = "";
        if (file) onSelect(file);
      }} />
    </>
  );
}

function ProfileOverview({ profile, photo }: { profile: TalentProfileData; photo?: string | null }) {
  const availability = parseAvailability(profile.availability);
  const careerPath = careerPaths.find(([value]) => value === profile.careerPath)?.[1] ?? profile.careerPath;
  const details = [["Career path", careerPath], ["Experience", profile.experience], ["Education", profile.education]]
    .filter(([, value]) => value);
  const links = profileLinks.filter(([name]) => /^https?:\/\//i.test(profile[name] ?? ""));

  return (
    <div className="grid gap-6">
      <section className={`${card} space-y-5 p-5 sm:p-6`}>
        <div className="flex items-center gap-4">
          <TalentAvatar name={`${profile.firstName} ${profile.lastName}`} avatarUrl={photo} size="large" />
          <div className="min-w-0 wrap-anywhere">
            <h2 className="text-subhead">{profile.firstName} {profile.lastName}</h2>
            {profile.title && <p className="text-sm text-muted">{profile.title}</p>}
            {profile.location && <p className="text-sm text-muted">{profile.location}</p>}
            {availability && <p className="mt-2 inline-flex rounded-full bg-primary-tint px-2 py-1 text-xs font-medium text-on-primary-tint">{availabilityOptions[availability]}</p>}
          </div>
        </div>
        {profile.bio && (
          <div className="space-y-2 border-t border-line pt-5">
            <h3 className="text-sm font-semibold">About</h3>
            <p className="max-w-prose text-sm leading-relaxed whitespace-pre-wrap wrap-anywhere text-muted">{profile.bio}</p>
          </div>
        )}
      </section>

      <section className={`${card} space-y-4 p-5 sm:p-6`}>
        <h2 className="text-title">Professional Information</h2>
        {details.length > 0 && (
          <dl className="grid gap-4 sm:grid-cols-3">
            {details.map(([label, value]) => (
              <div key={label} className="min-w-0">
                <dt className="text-xs font-medium text-muted">{label}</dt>
                <dd className="mt-1 text-sm wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {profile.skills.length > 0 && (
          <div>
            <h3 className="mb-2 text-xs font-medium text-muted">Technical skills</h3>
            <ul className="flex flex-wrap gap-2">
              {profile.skills.map((skill) => <li key={skill} className="rounded-md border border-line bg-inset px-2 py-1 text-sm">{skill}</li>)}
            </ul>
          </div>
        )}
        {links.length > 0 && (
          <ul aria-label="Profile links" className="flex flex-wrap gap-4 text-sm">
            {links.map(([name, label]) => (
              <li key={name}><a className={textLink} href={profile[name] ?? undefined}>{label}</a></li>
            ))}
          </ul>
        )}
        {!details.length && !profile.skills.length && !links.length && <p className="text-sm text-muted">No professional information added yet.</p>}
      </section>
    </div>
  );
}

export default function TalentProfile({ userId, initialProfile, display, onAvatarChange }: {
  userId: string;
  initialProfile?: TalentProfileData;
  display?: { photo?: string };
  onAvatarChange?: (avatarUrl: string | null) => void;
}) {
  const navigate = useNavigate();
  const [profile, setProfile] = useState(initialProfile ?? null);
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [saveError, setSaveError] = useState("");
  const [saveNotice, setSaveNotice] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [resume, setResume] = useState<"loading" | "present" | "missing" | "error">("loading");
  const [mediaBusy, setMediaBusy] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const avatarUrl = profile?.avatarUrl === undefined ? display?.photo : profile.avatarUrl;
  const photo = avatarUrl && avatarVersion ? `${avatarUrl}?v=${avatarVersion}` : avatarUrl;
  const busy = saving || mediaBusy;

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

  useEffect(() => {
    const controller = new AbortController();
    hasTalentResume(userId, controller.signal).then((present) => {
      if (!controller.signal.aborted) setResume(present ? "present" : "missing");
    }).catch(() => {
      if (!controller.signal.aborted) setResume("error");
    });
    return () => controller.abort();
  }, [userId]);

  function setEditMode(next: boolean) {
    setSaveError("");
    setSaveNotice("");
    setEditing(next);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !editing || busy) return;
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
        title: text("title") || null,
        location: text("location") || null,
        experience: text("experience") || null,
        github: text("github") || null,
        linkedin: text("linkedin") || null,
        portfolio: text("portfolio") || null,
        availability: parseAvailability(text("availability")) || null,
      }));
      setEditing(false);
      setSaveNotice("Profile changes saved.");
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) navigate("/sign-in", { replace: true });
      else setSaveError(`${authErrorMessage(error)} Your unsaved edits have been preserved.`);
    } finally {
      setSaving(false);
    }
  }

  async function saveMedia(kind: "avatar" | "resume", file?: File) {
    if (busy) return;
    setSaveNotice("");
    setSaveError("");
    if (file && file.size > 5 * 1024 * 1024) {
      setSaveError("File must be no larger than 5 MB.");
      return;
    }

    setMediaBusy(true);
    try {
      const avatarUrl = await updateTalentProfileMedia(kind, file);
      if (kind === "avatar") {
        setProfile((current) => current && { ...current, avatarUrl });
        const version = Date.now();
        setAvatarVersion(version);
        onAvatarChange?.(avatarUrl ? `${avatarUrl}?v=${version}` : null);
      } else {
        setResume(file ? "present" : "missing");
      }
      const label = kind === "avatar" ? "Profile picture" : "Resume";
      setSaveNotice(file ? `${label} uploaded.` : `${label} removed.`);
    } catch (error) {
      if (error instanceof ApiRequestError && error.status === 401) navigate("/sign-in", { replace: true });
      else setSaveError(authErrorMessage(error));
    } finally {
      setMediaBusy(false);
    }
  }

  const downloadResume = <a href={talentResumeUrl(userId)} download="resume.pdf" className={secondaryButton}>Download PDF</a>;

  return (
    <main className="flex min-w-0 flex-col px-6 py-8 gap-8" tabIndex={-1}>
      {saveError && <p role="alert" className="rounded-md border border-error/30 bg-error-tint px-4 py-2 text-[13px]/[18px] text-on-error-tint">{saveError}</p>}
      {saveNotice && <p role="status" className="rounded-md bg-success-tint px-4 py-2 text-[13px]/[18px] text-on-success-tint">{saveNotice}</p>}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-headline">{editing ? "Edit Profile" : "My Profile"}</h1>
        {profile && (editing ? <div className="flex gap-2">
          <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 text-muted hover:bg-inset" onClick={() => setEditMode(false)} disabled={busy}>Cancel</button>
          <button type="submit" form="talent-profile-form" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 bg-primary text-white hover:opacity-90" disabled={busy}>{saving ? "Saving…" : "Save Changes"}</button>
        </div> : <button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-outline bg-panel hover:bg-inset dark:hover:bg-track" onClick={() => setEditMode(true)}><Pencil size={16} /> Edit Profile</button>)}
      </div>
      {loadError ? <div role="alert" className="flex items-center justify-between gap-4 rounded-md bg-error-tint p-4 text-on-error-tint">
        {loadError}<button type="button" className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 whitespace-nowrap rounded-md px-4 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-not-allowed disabled:opacity-50 border border-error/40" onClick={() => { setLoadError(""); setAttempt(attempt + 1); }}>Retry</button>
      </div> : !profile ? <p role="status" className="text-sm text-muted">Loading profile…</p> : !editing ? (
        <>
          <ProfileOverview profile={profile} photo={photo} />
          {resume === "present" && <section className={`${card} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6`}>
            <h2 className="text-title">Resume</h2>
            {downloadResume}
          </section>}
        </>
      ) : (
        <form id="talent-profile-form" onSubmit={save} className="flex flex-col gap-8">
          <fieldset disabled={busy} className="rounded-md border border-line bg-panel p-6 flex min-w-0 flex-col gap-6">
            <h2 className="text-title">Personal Information</h2>
            <div className="flex flex-wrap items-center gap-4">
              <TalentAvatar name={`${profile.firstName} ${profile.lastName}`} avatarUrl={photo} size="large" />
              <div className="flex min-w-0 flex-col items-start gap-2">
                <p className="text-sm font-medium">Profile picture</p>
                <ChooseFile label="Choose photo" accept="image/jpeg,image/png,image/webp" hintId="avatar-hint"
                  onSelect={(file) => void saveMedia("avatar", file)} />
                <p id="avatar-hint" className="text-xs text-muted">JPEG, PNG or WebP up to 5 MB. Changes save immediately.</p>
                {profile.avatarUrl && <button type="button" className={secondaryButton} onClick={() => void saveMedia("avatar")}>Remove photo</button>}
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">First name
                <input name="firstName" defaultValue={profile.firstName} className={profileField} maxLength={100} required />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Last name
                <input name="lastName" defaultValue={profile.lastName} className={profileField} maxLength={100} required />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Professional title
                <input name="title" maxLength={100} defaultValue={profile.title ?? ""} className={profileField} />
              </label>
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Location
                <input name="location" maxLength={100} defaultValue={profile.location ?? ""} className={profileField} />
              </label>
              <div className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">
                <label htmlFor="profile-availability">Availability</label>
                <select id="profile-availability" name="availability" defaultValue={profile.availability ?? ""} className={profileField}>
                  <option value="">Not specified</option>
                  {Object.entries(availabilityOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                </select>
              </div>
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px] sm:col-span-2">Short biography
                <textarea name="bio" rows={3} maxLength={1500} defaultValue={profile.bio ?? ""} className={profileField} />
              </label>
            </div>
          </fieldset>
          <fieldset disabled={busy} className="rounded-md border border-line bg-panel p-6 flex min-w-0 flex-col gap-6">
            <h2 className="text-title">Professional Information</h2>
            <div className="flex flex-col gap-4">
              <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Technical skills
                <input name="skills" className={profileField} defaultValue={profile.skills.join(", ")} placeholder="Separate skills with commas" />
              </label>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Experience
                  <input name="experience" maxLength={100} defaultValue={profile.experience ?? ""} className={profileField} />
                </label>
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Education
                  <input name="education" maxLength={300} defaultValue={profile.education ?? ""} className={profileField} />
                </label>
                {profileLinks.map(([name, label]) => (
                  <label key={name} className={`flex flex-col gap-1 text-xs font-medium tracking-[0.1px] ${name === "portfolio" ? "sm:col-span-2" : ""}`}>
                    {label}
                    <input type="url" name={name} maxLength={2048} defaultValue={profile[name] ?? ""} className={profileField} />
                  </label>
                ))}
                <label className="flex flex-col gap-1 text-xs font-medium tracking-[0.1px]">Career path
                  <select name="careerPath" defaultValue={profile.careerPath ?? ""} className={profileField}><option value="">Choose a career path</option>{careerPaths.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
                </label>
              </div>
              <div className="flex flex-col items-start gap-2 pt-2">
                <p className="text-sm font-medium">Resume</p>
                <ChooseFile label="Choose PDF" accept="application/pdf" hintId="resume-hint" disabled={resume === "loading"}
                  onSelect={(file) => void saveMedia("resume", file)} />
                <p id="resume-hint" className="text-xs text-muted">PDF up to 5 MB. Changes save immediately.</p>
                {resume === "error" && <p role="status" className="text-xs text-muted">Could not check for an existing resume.</p>}
                {resume === "present" && <div className="flex flex-wrap gap-2">
                  {downloadResume}
                  <button type="button" className={secondaryButton} onClick={() => void saveMedia("resume")}>Remove resume</button>
                </div>}
              </div>
            </div>
          </fieldset>
        </form>
      )}
    </main>
  );
}
