import { Pencil } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { card, formAction, primaryFormAction, secondaryButton, secondaryFormAction, textLink } from "../../assets/components/ui";
import {
  ApiRequestError, authErrorMessage, deleteTalentProfileMedia, getTalentProfile, hasTalentResume,
  saveTalentProfile, talentResumeUrl, uploadTalentProfileMedia, type ProfileMediaKind, type TalentProfileData,
} from "../../services/api";
import { availabilityOptions, parseAvailability } from "./availability";
import { careerPaths, mediaFormats, profileLinks, validateMedia, type PendingMedia, type ResumeStatus } from "./profileFields";
import ProfileEditor from "./ProfileEditor";
import ResumePreview from "./ResumePreview";

type MediaAction = { kind: ProfileMediaKind } & (
  { status: "uploading"; percent: number | null } | { status: "confirming" | "deleting" }
);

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
  const [resume, setResume] = useState<ResumeStatus>("loading");
  const [pendingMedia, setPendingMedia] = useState<PendingMedia>({});
  const [mediaAction, setMediaAction] = useState<MediaAction | null>(null);
  const saveRequest = useRef<AbortController | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [avatarVersion, setAvatarVersion] = useState(0);
  const avatarUrl = profile?.avatarUrl === undefined ? display?.photo : profile.avatarUrl;
  const photo = avatarUrl && avatarVersion ? `${avatarUrl}?v=${avatarVersion}` : avatarUrl;

  useEffect(() => () => {
    const request = saveRequest.current;
    saveRequest.current = null;
    request?.abort();
  }, []);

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
    setPendingMedia({});
    setEditing(next);
  }

  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !editing || saveRequest.current) return;
    const fields = new FormData(event.currentTarget);
    const text = (name: string) => String(fields.get(name) ?? "").trim();
    const skills = text("skills").split(",").map((skill) => skill.trim()).filter(Boolean);
    if (skills.length > 20 || skills.some((skill) => skill.length > 60)) {
      setSaveError("Enter up to 20 skills, with at most 60 characters per skill.");
      return;
    }
    const controller = new AbortController();
    saveRequest.current = controller;
    const { signal } = controller;
    let detailsSaved = false;
    setSaving(true);
    setSaveError("");
    try {
      const savedProfile = await saveTalentProfile({
        firstName: text("firstName"), lastName: text("lastName"), careerPath: text("careerPath") || null,
        skills, education: text("education"), bio: text("bio"),
        title: text("title") || null,
        location: text("location") || null,
        experience: text("experience") || null,
        github: text("github") || null,
        linkedin: text("linkedin") || null,
        portfolio: text("portfolio") || null,
        availability: parseAvailability(text("availability")) || null,
      }, signal);
      if (signal.aborted) return;
      setProfile(savedProfile);
      detailsSaved = true;

      for (const kind of ["avatar", "resume"] as const) {
        const file = pendingMedia[kind];
        if (file !== undefined) await saveMedia(kind, file, signal);
      }
      if (signal.aborted) return;
      let refreshError = "";
      if (pendingMedia.avatar === null || pendingMedia.resume === null) {
        try {
          const refreshedProfile = await getTalentProfile(signal);
          if (!signal.aborted) setProfile(refreshedProfile);
        } catch {
          refreshError = "The file was removed, but the profile could not refresh. Reload to see the latest profile.";
        }
      }
      if (signal.aborted) return;
      setEditMode(false);
      setSaveNotice("Profile changes saved.");
      setSaveError(refreshError);
    } catch (error) {
      if (saveRequest.current !== controller) return;
      if (error instanceof ApiRequestError && error.status === 401) navigate("/sign-in", { replace: true });
      else {
        const message = signal.aborted ? "Upload canceled." : authErrorMessage(error);
        const status = detailsSaved ? "Profile details were saved. Remaining file changes are still pending." : "Your unsaved edits have been preserved.";
        setSaveError(`${message} ${status}`);
      }
    } finally {
      if (saveRequest.current === controller) {
        saveRequest.current = null;
        setMediaAction(null);
        setSaving(false);
      }
    }
  }

  function stageMedia(kind: ProfileMediaKind, file: File | null | undefined) {
    if (saveRequest.current) return;
    const label = mediaFormats[kind].label;
    if (file === null && !window.confirm(`Remove your ${label.toLowerCase()} when you save?`)) return;

    const validationError = file ? validateMedia(kind, file) : "";
    setSaveError(validationError);
    if (!validationError) setPendingMedia((current) => ({ ...current, [kind]: file }));
  }

  async function saveMedia(kind: ProfileMediaKind, file: File | null, signal: AbortSignal) {
    signal.throwIfAborted();
    let avatarUrl: string | null = null;
    if (file) {
      setMediaAction({ kind, status: "uploading", percent: null });
      avatarUrl = await uploadTalentProfileMedia(kind, file, {
        signal,
        onProgress: (progress) => setMediaAction(progress === "confirming"
          ? { kind, status: "confirming" }
          : { kind, status: "uploading", percent: progress }),
      });
    } else {
      setMediaAction({ kind, status: "deleting" });
      await deleteTalentProfileMedia(kind, signal);
    }
    signal.throwIfAborted();

    if (kind === "avatar") {
      setProfile((current) => current && { ...current, avatarUrl });
      const version = Date.now();
      setAvatarVersion(version);
      onAvatarChange?.(avatarUrl ? `${avatarUrl}?v=${version}` : null);
    } else {
      setResume(file ? "present" : "missing");
    }
    setPendingMedia((current) => ({ ...current, [kind]: undefined }));
    setMediaAction(null);
  }

  function retryProfile() {
    setLoadError("");
    setAttempt((value) => value + 1);
  }

  const resumeActions = <>
    <button type="button" className={secondaryButton} onClick={() => setPreviewOpen(true)}>Preview PDF</button>
    <a href={talentResumeUrl(userId)} download="resume.pdf" className={secondaryButton}>Download PDF</a>
  </>;

  function renderProfileBody() {
    if (loadError) {
      return (
        <div role="alert" className="flex items-center justify-between gap-4 rounded-md bg-error-tint p-4 text-on-error-tint">
          {loadError}
          <button type="button" className={formAction + " border border-error/40"} onClick={retryProfile}>Retry</button>
        </div>
      );
    }

    if (!profile) return <p role="status" className="text-sm text-muted">Loading profile…</p>;

    if (editing) {
      return (
        <ProfileEditor
          profile={profile}
          photo={photo}
          resume={resume}
          pendingMedia={pendingMedia}
          saving={saving}
          resumeActions={resumeActions}
          onSave={saveProfile}
          onMediaChange={stageMedia}
        />
      );
    }

    return (
      <>
        <ProfileOverview profile={profile} photo={photo} />
        {resume === "present" && (
          <section className={`${card} flex flex-wrap items-center justify-between gap-4 p-5 sm:p-6`}>
            <h2 className="text-title">Resume</h2>
            <div className="flex flex-wrap gap-2">{resumeActions}</div>
          </section>
        )}
      </>
    );
  }

  return (
    <main className="flex min-w-0 flex-col px-6 py-8 gap-8" tabIndex={-1}>
      {saveError && <InlineNotice>{saveError}</InlineNotice>}
      {saveNotice && <InlineNotice tone="success">{saveNotice}</InlineNotice>}
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-headline">{editing ? "Edit Profile" : "My Profile"}</h1>
        {profile && (editing ? <div className="flex gap-2">
          <button type="button" className={formAction + " text-muted hover:bg-inset"} onClick={() => setEditMode(false)} disabled={saving}>Cancel</button>
          <button type="submit" form="talent-profile-form" className={primaryFormAction} disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
        </div> : <button type="button" className={secondaryFormAction} onClick={() => setEditMode(true)}><Pencil size={16} /> Edit Profile</button>)}
      </div>
      {mediaAction && <div className={`${card} fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-lg flex-wrap items-center gap-3 p-3`}>
        {mediaAction.status === "uploading" ? (
          <>
            <div className="min-w-0 flex-1">
              <p role="status" className="text-sm">Uploading {mediaFormats[mediaAction.kind].label.toLowerCase()}…</p>
              <div className="flex items-center gap-2">
                <progress aria-label="Upload progress" max={100} value={mediaAction.percent ?? undefined} className="h-2 w-full accent-primary" />
                {mediaAction.percent !== null && <span className="text-xs text-muted">{mediaAction.percent}%</span>}
              </div>
            </div>
            <button type="button" className={secondaryButton} onClick={() => saveRequest.current?.abort()}>Cancel upload</button>
          </>
        ) : <p role="status" className="text-sm">{mediaAction.status === "confirming" ? "Transfer complete. Waiting for TalentFit to confirm…" : `Removing ${mediaFormats[mediaAction.kind].label.toLowerCase()}…`}</p>}
      </div>}
      {renderProfileBody()}
      {previewOpen && <ResumePreview userId={userId} onClose={() => setPreviewOpen(false)} />}
    </main>
  );
}
