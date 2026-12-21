import { Download, Eye, FileText, Pencil, UserRound } from "lucide-react";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { InlineNotice } from "../../assets/components/InlineNotice";
import { formAction } from "../../assets/components/ui";
import { ApiRequestError, requestErrorMessage } from "../../services/apiClient";
import { deleteTalentProfileMedia, getTalentProfile, hasTalentResume, saveTalentProfile, talentResumeUrl, uploadTalentProfileMedia, type ProfileMediaKind, type TalentProfileData } from "../../services/profileApi";
import { mediaFormats, readProfileForm, validateMedia, type PendingMedia, type ResumeStatus } from "./profileFields";
import ProfileEditor from "./ProfileEditor";
import ProfileOverview from "./ProfileOverview";
import ResumePreview from "./ResumePreview";
import { profileStyles as styles } from "./profileStyles";

type MediaAction = { kind: ProfileMediaKind } & (
  { status: "uploading"; percent: number | null } | { status: "confirming" | "deleting" }
);

// Loads, edits and saves the signed-in user's profile and media.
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
  const profileLoaded = profile !== null;
  const resumeStatus = profile?.resumeStatus;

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
      else setLoadError(requestErrorMessage(error));
    });
    return () => controller.abort();
  }, [attempt, initialProfile, navigate]);

  useEffect(() => {
    if (!profileLoaded) return;
    if (resumeStatus !== undefined) {
      setResume(resumeStatus === "available" ? "present" : "missing");
      return;
    }
    const controller = new AbortController();
    hasTalentResume(userId, controller.signal).then((present) => {
      if (!controller.signal.aborted) setResume(present ? "present" : "missing");
    }).catch(() => {
      if (!controller.signal.aborted) setResume("error");
    });
    return () => controller.abort();
  }, [userId, profileLoaded, resumeStatus, attempt]);

  // Enters or leaves profile editing and clears pending changes.
  function setEditMode(next: boolean) {
    setSaveError("");
    setSaveNotice("");
    setPendingMedia({});
    setEditing(next);
  }

  // Validates and saves profile details followed by pending media changes.
  async function saveProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || !editing || saveRequest.current) return;
    const details = readProfileForm(event.currentTarget);
    if (details.skills.length > 20 || details.skills.some((skill) => skill.length > 60)) {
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
      const savedProfile = await saveTalentProfile(details, signal);
      if (signal.aborted) return;
      setProfile((current) => ({ ...savedProfile, resumeStatus: savedProfile.resumeStatus ?? current?.resumeStatus }));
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
        const message = signal.aborted ? "Upload canceled." : requestErrorMessage(error);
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

  // Validates a selected file or schedules its removal for the next save.
  function stageMedia(kind: ProfileMediaKind, file: File | null | undefined) {
    if (saveRequest.current) return;
    const label = mediaFormats[kind].label;
    if (file === null && !window.confirm(`Remove your ${label.toLowerCase()} when you save?`)) return;

    const validationError = file ? validateMedia(kind, file) : "";
    setSaveError(validationError);
    if (!validationError) setPendingMedia((current) => ({ ...current, [kind]: file }));
  }

  // Uploads or removes a file and updates the displayed profile state.
  async function saveMedia(kind: ProfileMediaKind, file: File | null, signal: AbortSignal) {
    signal.throwIfAborted();
    let avatarUrl: string | null = null;
    if (file) {
      setMediaAction({ kind, status: "uploading", percent: null });
      avatarUrl = await uploadTalentProfileMedia(kind, file, {
        signal,
        // Updates the upload progress or server confirmation state.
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
      setProfile((current) => current && current.resumeStatus !== undefined
        ? { ...current, resumeStatus: file ? "available" : "missing" }
        : current);
    }
    setPendingMedia((current) => ({ ...current, [kind]: undefined }));
    setMediaAction(null);
  }

  // Retries loading the signed-in user's profile.
  function retryProfile() {
    setLoadError("");
    setAttempt((value) => value + 1);
  }

  const resumeActions = <>
    <button type="button" className={styles.secondaryAction} onClick={() => setPreviewOpen(true)}>
      <Eye size={16} aria-hidden="true" /> Preview PDF
    </button>
    <a href={talentResumeUrl(userId)} download="resume.pdf" className={styles.secondaryAction}>
      <Download size={16} aria-hidden="true" /> Download PDF
    </a>
  </>;

  // Displays the profile editor, overview or loading and error states.
  function renderProfileBody() {
    if (loadError) {
      return (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-4 rounded-xl bg-error-tint p-4 text-on-error-tint">
          {loadError}
          <button type="button" className={formAction + " border border-error/40"} onClick={retryProfile}>Retry</button>
        </div>
      );
    }

    if (!profile) return <p role="status" className={`${styles.section} ${styles.muted}`}>Loading profile…</p>;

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
          <section aria-labelledby="profile-resume" className={styles.panel + " flex flex-wrap items-center justify-between gap-4 p-4 sm:p-5"}>
            <div className={styles.sectionHeading}>
              <span className={styles.sectionIcon}><FileText size={18} aria-hidden="true" /></span>
              <h2 id="profile-resume" className={styles.title}>Resume</h2>
            </div>
            <div className="flex flex-wrap gap-2">{resumeActions}</div>
          </section>
        )}
      </>
    );
  }

  return (
    <main className={styles.frame} tabIndex={-1}>
      <header className={styles.hero}>
        <div className={styles.sectionHeading}>
          <span className={styles.pageIcon}><UserRound size={20} aria-hidden="true" /></span>
          <h1 className="text-subhead sm:text-headline">{editing ? "Edit Profile" : "My Profile"}</h1>
        </div>
        {profile && (editing ? <div className="flex flex-wrap gap-2">
          <button type="button" className={styles.secondaryAction} onClick={() => setEditMode(false)} disabled={saving}>Cancel</button>
          <button type="submit" form="talent-profile-form" className={styles.primaryAction} disabled={saving}>{saving ? "Saving…" : "Save Changes"}</button>
        </div> : <button type="button" className={styles.primaryAction} onClick={() => setEditMode(true)}><Pencil size={16} aria-hidden="true" /> Edit Profile</button>)}
      </header>
      {saveError && <InlineNotice>{saveError}</InlineNotice>}
      {saveNotice && <InlineNotice tone="success">{saveNotice}</InlineNotice>}
      {mediaAction && <div className={`${styles.panel} fixed inset-x-4 bottom-4 z-20 mx-auto flex max-w-lg flex-wrap items-center gap-3 p-3`}>
        {mediaAction.status === "uploading" ? (
          <>
            <div className="min-w-0 flex-1">
              <p role="status" className="text-sm">Uploading {mediaFormats[mediaAction.kind].label.toLowerCase()}…</p>
              <div className="flex items-center gap-2">
                <progress aria-label="Upload progress" max={100} value={mediaAction.percent ?? undefined} className="h-2 w-full accent-primary" />
                {mediaAction.percent !== null && <span className="text-xs text-muted">{mediaAction.percent}%</span>}
              </div>
            </div>
            <button type="button" className={styles.secondaryAction} onClick={() => saveRequest.current?.abort()}>Cancel upload</button>
          </>
        ) : <p role="status" className="text-sm">{mediaAction.status === "confirming" ? "Transfer complete. Waiting for TalentFit to confirm…" : `Removing ${mediaFormats[mediaAction.kind].label.toLowerCase()}…`}</p>}
      </div>}
      {renderProfileBody()}
      {previewOpen && <ResumePreview userId={userId} onClose={() => setPreviewOpen(false)} />}
    </main>
  );
}
