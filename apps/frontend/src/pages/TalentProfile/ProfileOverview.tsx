import { ArrowUpRight, BriefcaseBusiness, MapPin } from "lucide-react";
import { TalentAvatar } from "../../assets/components/TalentAvatar";
import type { TalentProfileData } from "../../services/profileApi";
import { availabilityOptions, parseAvailability } from "./availability";
import { careerPaths, profileLinks } from "./profileFields";
import { profileStyles as styles } from "./profileStyles";

// Displays the saved profile information and avatar.
export default function ProfileOverview({ profile, photo }: { profile: TalentProfileData; photo?: string | null }) {
  const availability = parseAvailability(profile.availability);
  const careerPath = careerPaths.find(([value]) => value === profile.careerPath)?.[1] ?? profile.careerPath;
  const details = [["Career path", careerPath], ["Experience", profile.experience], ["Education", profile.education]]
    .filter(([, value]) => value);
  const links = profileLinks.filter(([name]) => /^https?:\/\//i.test(profile[name] ?? ""));

  return (
    <div className={styles.overviewGrid}>
      <section aria-labelledby="profile-name" className={styles.section}>
        <div className="flex items-start gap-4 sm:items-center">
          <TalentAvatar name={`${profile.firstName} ${profile.lastName}`} avatarUrl={photo} size="large" />
          <div className="min-w-0 space-y-1 wrap-anywhere">
            <h2 id="profile-name" className="text-subhead">{profile.firstName} {profile.lastName}</h2>
            {profile.title && <p className="text-sm font-medium text-ink">{profile.title}</p>}
            {profile.location && (
              <p className={styles.muted + " flex items-start gap-1.5"}>
                <MapPin size={15} className="mt-0.5 shrink-0" aria-hidden="true" />
                <span>{profile.location}</span>
              </p>
            )}
            {availability && <p className={styles.availability + " mt-2"}>{availabilityOptions[availability]}</p>}
          </div>
        </div>
        {profile.bio && (
          <div className="space-y-2 border-t border-line pt-5">
            <h3 className="text-sm font-semibold">About</h3>
            <p className={styles.muted + " max-w-prose whitespace-pre-wrap wrap-anywhere"}>{profile.bio}</p>
          </div>
        )}
      </section>

      <section aria-labelledby="professional-information" className={styles.section}>
        <div className={styles.sectionHeading}>
          <span className={styles.sectionIcon}><BriefcaseBusiness size={18} aria-hidden="true" /></span>
          <h2 id="professional-information" className={styles.title}>Professional Information</h2>
        </div>
        {details.length > 0 && (
          <dl className="divide-y divide-line">
            {details.map(([label, value]) => (
              <div key={label} className="grid grid-cols-[7rem_minmax(0,1fr)] items-start gap-3 py-2.5 first:pt-0 last:pb-0">
                <dt className="text-sm text-muted">{label}</dt>
                <dd className="min-w-0 text-sm font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
        )}
        {profile.skills.length > 0 && (
          <div>
            <h3 className="mb-2 text-sm font-medium">Technical skills</h3>
            <ul className="flex flex-wrap gap-2">
              {profile.skills.map((skill, index) => <li key={`${skill}-${index}`} className={styles.skill}>{skill}</li>)}
            </ul>
          </div>
        )}
        {links.length > 0 && (
          <ul aria-label="Profile links" className="flex flex-wrap gap-2 border-t border-line pt-4">
            {links.map(([name, label]) => (
              <li key={name}>
                <a className={styles.profileLink} href={profile[name] ?? undefined} target="_blank" rel="noopener noreferrer">
                  {label.replace(" URL", "")}<ArrowUpRight size={14} aria-hidden="true" />
                </a>
              </li>
            ))}
          </ul>
        )}
        {!details.length && !profile.skills.length && !links.length && <p className={styles.muted}>No professional information added yet.</p>}
      </section>
    </div>
  );
}
