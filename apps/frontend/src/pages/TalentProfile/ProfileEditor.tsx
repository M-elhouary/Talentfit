import { BriefcaseBusiness, FileText, Upload, UserRound } from "lucide-react";
import { useRef, type FormEvent, type KeyboardEvent, type ReactNode } from "react";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import { compactFormLabel, textLink } from "../../assets/components/ui";
import type { ProfileMediaKind, TalentProfileData } from "../../services/profileApi";
import { availabilityOptions } from "./availability";
import { careerPaths, mediaAccept, profileLinks, type PendingMedia, type ResumeStatus } from "./profileFields";
import { profileStyles as styles } from "./profileStyles";

const profileField = styles.field;

type Props = {
  profile: TalentProfileData;
  photo?: string | null;
  resume: ResumeStatus;
  pendingMedia: PendingMedia;
  saving: boolean;
  resumeActions: ReactNode;
  onSave: (event: FormEvent<HTMLFormElement>) => void;
  onMediaChange: (kind: ProfileMediaKind, file: File | null | undefined) => void;
};

// Displays a selected file or pending removal with an undo action.
function PendingFileChange({ file, label, onUndo }: { file: File | null; label: string; onUndo: () => void }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
      <span className="min-w-0 wrap-anywhere">{file ? `Selected: ${file.name}` : "Will be removed when you save."}</span>
      <button type="button" className={`${textLink} underline`} onClick={onUndo}>Undo {label} change</button>
    </div>
  );
}

// Displays a file picker and passes the chosen file to the parent.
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
        className={styles.secondaryAction}>
        <Upload size={16} aria-hidden="true" />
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

// Prevents Enter in a text input from submitting the profile form.
function preventEnterSubmit(event: KeyboardEvent<HTMLFormElement>) {
  if (event.key === "Enter" && !event.nativeEvent.isComposing && event.target instanceof HTMLInputElement) {
    event.preventDefault();
  }
}

// Displays the editable profile fields and media controls.
export default function ProfileEditor({ profile, photo, resume, pendingMedia, saving, resumeActions, onSave, onMediaChange }: Props) {
  return (
    <form id="talent-profile-form" onSubmit={onSave} onKeyDown={preventEnterSubmit} className={styles.overviewGrid}>
      <fieldset disabled={saving} className={styles.section} aria-labelledby="edit-personal-information">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><UserRound size={18} aria-hidden="true" /></span>
          <h2 id="edit-personal-information" className={styles.title}>Personal Information</h2>
        </div>
        <div className={styles.media + " flex flex-wrap items-center gap-4"}>
          <TalentAvatar name={`${profile.firstName} ${profile.lastName}`} avatarUrl={photo} size="large" />
          <div className="flex min-w-0 flex-1 basis-40 flex-col items-start gap-2">
            <p className="text-sm font-medium">Profile picture</p>
            <p id="avatar-hint" className="text-xs text-muted">JPEG, PNG or WebP up to 5 MB. Applied when you save.</p>
            <div className="flex flex-wrap gap-2">
              <ChooseFile label="Choose photo" accept={mediaAccept("avatar")} hintId="avatar-hint"
                onSelect={(file) => onMediaChange("avatar", file)} />
              {profile.avatarUrl && pendingMedia.avatar !== null && <button type="button" className={styles.secondaryAction} onClick={() => onMediaChange("avatar", null)}>Remove photo</button>}
            </div>
            {pendingMedia.avatar !== undefined && <PendingFileChange file={pendingMedia.avatar} label="photo" onUndo={() => onMediaChange("avatar", undefined)} />}
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className={compactFormLabel}>First name
            <input name="firstName" defaultValue={profile.firstName} className={profileField} maxLength={100} required />
          </label>
          <label className={compactFormLabel}>Last name
            <input name="lastName" defaultValue={profile.lastName} className={profileField} maxLength={100} required />
          </label>
          <label className={compactFormLabel}>Professional title
            <input name="title" maxLength={100} defaultValue={profile.title ?? ""} className={profileField} />
          </label>
          <label className={compactFormLabel}>Location
            <input name="location" maxLength={100} defaultValue={profile.location ?? ""} className={profileField} />
          </label>
          <div className={compactFormLabel}>
            <label htmlFor="profile-availability">Availability</label>
            <select id="profile-availability" name="availability" defaultValue={profile.availability ?? ""} className={profileField}>
              <option value="">Not specified</option>
              {Object.entries(availabilityOptions).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </div>
          <label className={compactFormLabel + " sm:col-span-2"}>Short biography
            <textarea name="bio" rows={3} maxLength={1500} defaultValue={profile.bio ?? ""} className={profileField + " resize-y"} />
          </label>
        </div>
      </fieldset>
      <fieldset disabled={saving} className={styles.section} aria-labelledby="edit-professional-information">
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><BriefcaseBusiness size={18} aria-hidden="true" /></span>
          <h2 id="edit-professional-information" className={styles.title}>Professional Information</h2>
        </div>
        <div className="flex flex-col gap-4">
          <label className={compactFormLabel}>Technical skills
            <input name="skills" className={profileField} defaultValue={profile.skills.join(", ")} placeholder="Separate skills with commas" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={compactFormLabel}>Experience
              <input name="experience" maxLength={100} defaultValue={profile.experience ?? ""} className={profileField} />
            </label>
            <label className={compactFormLabel}>Education
              <input name="education" maxLength={300} defaultValue={profile.education ?? ""} className={profileField} />
            </label>
            {profileLinks.map(([name, label]) => (
              <label key={name} className={`${compactFormLabel} ${name === "portfolio" ? "sm:col-span-2" : ""}`}>
                {label}
                <input type="url" name={name} maxLength={2048} defaultValue={profile[name] ?? ""} className={profileField} />
              </label>
            ))}
            <label className={compactFormLabel}>Career path
              <select name="careerPath" defaultValue={profile.careerPath ?? ""} className={profileField}><option value="">Choose a career path</option>{careerPaths.map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select>
            </label>
          </div>
          <div className={styles.media + " flex flex-col items-start gap-2"}>
            <p className="flex items-center gap-2 text-sm font-medium"><FileText size={16} aria-hidden="true" /> Resume</p>
            <p id="resume-hint" className="text-xs text-muted">PDF up to 5 MB. Applied when you save.</p>
            <ChooseFile label="Choose PDF" accept={mediaAccept("resume")} hintId="resume-hint" disabled={resume === "loading"}
              onSelect={(file) => onMediaChange("resume", file)} />
            {resume === "error" && <p role="status" className="text-xs text-muted">Could not check for an existing resume.</p>}
            {resume === "present" && pendingMedia.resume !== null && <div className="flex flex-wrap gap-2">
              {resumeActions}
              <button type="button" className={styles.secondaryAction} onClick={() => onMediaChange("resume", null)}>Remove resume</button>
            </div>}
            {pendingMedia.resume !== undefined && <PendingFileChange file={pendingMedia.resume} label="resume" onUndo={() => onMediaChange("resume", undefined)} />}
          </div>
        </div>
      </fieldset>
    </form>
  );
}
